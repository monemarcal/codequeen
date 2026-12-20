"""Use a shared checkpoint to distinguish new refs from deletions."""
import json
import os
import subprocess as sp
import sys

def git(*args, data=None):
    return sp.check_output(['git', *args], input=data, text=True).strip()

def remote_refs(remote):
    rows = git('ls-remote', '--refs', remote, 'refs/heads/*', 'refs/tags/*')
    result = {name: sha for sha, name in map(str.split, rows.splitlines())
              if not name.startswith('refs/tags/codequeen-notify/')}
    if 'refs/heads/main' not in result:
        raise RuntimeError('Missing main on ' + remote)
    return result

def ensure_object(remote, ref, sha):
    # A branch may have been pushed after checkout or the initial peer fetch.
    if sp.run(['git', 'cat-file', '-e', sha], stderr=sp.DEVNULL).returncode == 0:
        return True
    if sp.run(['git', 'fetch', '--no-tags', remote, ref]).returncode:
        return False
    return git('rev-parse','FETCH_HEAD') == sha

def before(a, b):
    return sp.run(['git', 'merge-base', '--is-ancestor', a, b]).returncode == 0

def checkpoint():
    row = git('ls-remote', '--refs', registry, state_ref)
    if not row:
        return '', {}
    git('fetch', '--no-tags', registry, state_ref)
    return git('rev-parse', 'FETCH_HEAD'), json.loads(git('show', 'FETCH_HEAD:refs.json'))

def save(old, state):
    blob = git('hash-object', '-w', '--stdin', data=json.dumps(state, sort_keys=True))
    tree = git('mktree', data=f'100644 blob {blob}\trefs.json\n')
    commit = git('-c', 'user.name=CodeQueen Sync', '-c',
                 'user.email=41898282+github-actions[bot]@users.noreply.github.com',
                 'commit-tree', tree, '-m', 'Record synchronized references')
    return sp.run(['git', 'push', f'--force-with-lease={state_ref}:{old}',
                   registry, f'{commit}:{state_ref}']).returncode == 0

def reconcile():
    old, state = checkpoint()
    left, right = remote_refs('origin'), remote_refs('peer')
    errors = []
    for ref in sorted(left.keys() | right.keys()):
        a, b = left.get(ref), right.get(ref)
        if a == b:
            continue
        if (a and not ensure_object('origin',ref,a)) or (b and not ensure_object('peer',ref,b)):
            return False  # A concurrent change requires a fresh snapshot.
        if not a or not b:
            if ref in state:
                # Only a delete event on the side that removed it may delete the peer.
                if ref != deleted or a:
                    continue
                if ref == 'refs/heads/main' or b != state[ref]:
                    errors.append(ref)
                    continue
                if ref in remote_refs('origin'):
                    continue
                git('push', '--force-with-lease=' + ref + ':' + b, 'peer', ':' + ref)
                continue
            remote, sha = ('peer', a) if a else ('origin', b)
        elif ref.startswith('refs/heads/') and before(a, b):
            remote, sha = 'origin', b
        elif ref.startswith('refs/heads/') and before(b, a):
            remote, sha = 'peer', a
        else:
            errors.append(ref)
            continue
        if sp.run(['git', 'push', remote, f'{sha}:{ref}']).returncode:
            if remote_refs(remote).get(ref) != sha:
                errors.append(ref)
    left, right = remote_refs('origin'), remote_refs('peer')
    updated = {ref: sha for ref, sha in state.items() if ref in left or ref in right}
    updated.update({ref: a for ref, a in left.items() if right.get(ref) == a})
    if updated != state and not save(old, updated):
        return False
    if errors:
        raise RuntimeError('Divergent or protected references: ' + repr(errors))
    return True

state_ref = 'refs/notes/codequeen-sync-v1'
registry = 'origin' if os.environ['GITHUB_REPOSITORY_OWNER'] == 'tgoliveira11' else 'peer'
deleted = None
if os.environ['GITHUB_EVENT_NAME'] == 'delete':
    with open(os.environ['GITHUB_EVENT_PATH']) as f:
        event = json.load(f)
    deleted = {'branch':'refs/heads/', 'tag':'refs/tags/'}[event['ref_type']] + event['ref']
for attempt in range(3):
    if reconcile():
        break
else:
    sys.exit('Concurrent changes persisted, retry workflow')
