"""Reconcile without rewriting any remote history."""
import os
import subprocess as sp
import sys

def git(*args):
    return sp.check_output(['git', *args], text=True).strip()

def refs(prefix):
    rows = git('for-each-ref', '--format=%(refname) %(objectname)', prefix)
    return {ref[len(prefix):]: sha for ref, sha in map(str.split, rows.splitlines())
            if ref != 'refs/remotes/origin/HEAD'}

def before(a, b):
    return sp.run(['git', 'merge-base', '--is-ancestor', a, b]).returncode == 0

failed = False
for kind, left, right in [('heads', 'refs/remotes/origin/', 'refs/remotes/peer/'),
                          ('tags', 'refs/tags/', 'refs/peer-tags/')]:
    local, peer = refs(left), refs(right)
    for name in sorted(local.keys() | peer.keys()):
        if kind == 'tags' and name.startswith('codequeen-notify/'):
            continue
        a, b = local.get(name), peer.get(name)
        dest = f'refs/{kind}/{name}'
        if a == b:
            continue
        if not a or (kind == 'heads' and b and before(a, b)):
            remote, sha = 'origin', b
        elif not b or (kind == 'heads' and before(b, a)):
            if not os.getenv('PUSH_PEER'):
                continue
            remote, sha = 'peer', a
        else:
            print('Conflict:', dest)
            failed = True
            continue
        if sp.run(['git', 'push', remote, f'{sha}:{dest}']).returncode:
            # Both peers may have pushed the same ref concurrently.
            actual = git('ls-remote', '--refs', remote, dest)
            if actual != f'{sha}\t{dest}':
                failed = True
            else:
                print('Already synchronized:', dest)
sys.exit(int(failed))
