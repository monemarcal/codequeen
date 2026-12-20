"""Pull public release data, labels and milestones. Never overwrite conflicting edits."""
import hashlib
import json
import os
import subprocess as sp
import tempfile
import urllib.parse
import urllib.request
from pathlib import Path

here = os.environ['GITHUB_REPOSITORY']
primary = 'tgoliveira11/codequeen'
peer = next(r for r in [primary, 'monemarcal/codequeen'] if r != here)
conflicts = []

def api(repo, path='', method='GET', many=False, admin=False, **fields):
    cmd = ['gh', 'api', 'repos/' + repo + path, '-X', method]
    if many:
        cmd += ['--paginate', '--slurp']
    # GitHub normalizes milestone dates to midnight. Submit noon to avoid
    # rounding the date back a day under a negative UTC offset.
    if path.startswith('/milestones') and fields.get('due_on'):
        fields['due_on'] = fields['due_on'][:10] + 'T12:00:00Z'
    if fields:
        cmd += ['--input', '-']
    env = os.environ.copy()
    token = env.pop('CONFIG_TOKEN', '')
    if admin:
        env['GH_TOKEN'] = token
    data = json.loads(sp.check_output(cmd, input=json.dumps(fields), text=True, env=env))
    return [x for page in data for x in page] if many else data

def git(*args, data=None):
    return sp.check_output(['git', *args], input=data, text=True).strip()

def read_state(ref, remote='origin'):
    if not git('ls-remote', '--refs', remote, ref):
        return '', {}
    git('fetch', '--quiet', '--no-tags', remote, ref)
    return git('rev-parse', 'FETCH_HEAD'), json.loads(git('show', 'FETCH_HEAD:state.json'))

def save_state(ref, old, state):
    blob = git('hash-object', '-w', '--stdin', data=json.dumps(state, sort_keys=True))
    tree = git('mktree', data=f'100644 blob {blob}\tstate.json\n')
    commit = git('-c','user.name=CodeQueen Sync','-c','user.email=41898282+github-actions[bot]@users.noreply.github.com',
                 'commit-tree', tree, '-m', 'CodeQueen synchronization state')
    git('push', f'--force-with-lease={ref}:{old}', 'origin', f'{commit}:{ref}')

def delta(local, incoming, previous, name):
    changes = {}
    for k,v in incoming.items():
        if local[k] == v or (k in previous and previous[k] == v):
            continue
        if k in previous and local[k] == previous[k]:
            changes[k] = v
        else:
            conflicts.append(f'{name}.{k}')
    return changes

def digest(asset):
    return asset.get('digest') or ''

def upload(asset, dest_id):
    name = asset['name']
    with tempfile.TemporaryFile() as f:
        sp.run(['gh', 'api', f"repos/{peer}/releases/assets/{asset['id']}",
                '-H', 'Accept: application/octet-stream'], stdout=f, check=True)
        size = f.tell()
        f.seek(0)
        checksum = 'sha256:' + hashlib.file_digest(f, 'sha256').hexdigest()
        if size != asset['size'] or (digest(asset) and checksum != digest(asset)):
            raise ValueError('Source asset changed')
        f.seek(0)
        params = urllib.parse.urlencode(dict(name=name, label=asset.get('label') or ''))
        url = f'https://uploads.github.com/repos/{here}/releases/{dest_id}/assets?{params}'
        headers = {'Authorization':'Bearer ' + os.environ['GH_TOKEN'],
                   'Content-Type':'application/octet-stream', 'Content-Length':str(size)}
        with urllib.request.urlopen(urllib.request.Request(url, f, headers), timeout=180) as response:
            result = json.load(response)
        if result['size'] != size or digest(result) != checksum:
            raise ValueError('Destination asset digest mismatch')
        print('Asset verified', checksum)

def assets(src, dst):
    def listing(repo, release):
        path = f"/releases/{release['id']}/assets?per_page=100"
        return {a['name']:a for a in api(repo, path, many=True)}
    existing = listing(here,dst)
    for name, a in listing(peer,src).items():
        if a['state'] != 'uploaded':
            continue
        if name not in existing:
            upload(a, dst['id'])
        elif digest(a) != digest(existing[name]) or a['size'] != existing[name]['size']:
            conflicts.append('Different assets with the same name in release ' + str(src['id']))

def sync(kind, key, fields, saved, other):
    path = '/' + kind
    query = '?per_page=100' + ('&state=all' if kind=='milestones' else '')
    local = api(here,path+query,many=True)
    incoming = api(peer,path+query,many=True)
    by_name = {r[key]:r for r in local}
    by_id = {r['id']:r for r in local}
    def select(r):
        return {k:r.get(k) for k in fields}
    for src in incoming:
        if src.get('draft'):
            continue
        sid = str(src['id'])
        prev = saved.get(sid, {})
        reverse = next(((i,x) for i,x in other.items() if x['id']==src['id']), None)
        if not prev and reverse:
            prev = dict(id=int(reverse[0]), values=reverse[1]['values'])
        dst = by_id.get(prev['id']) if prev else by_name.get(src[key])
        if prev and not dst:
            # Deletion is not authorization to recreate or destroy the counterpart.
            continue
        if dst and dst.get('draft'):
            continue
        if kind == 'releases':
            ref = 'refs/tags/' + src[key]
            if src[key].startswith('codequeen-notify/'):
                continue
            tag = git('ls-remote','--refs','origin',ref)
            if not tag or tag != git('ls-remote','--refs','peer',ref):
                conflicts.append('Missing or divergent release tag ' + sid)
                continue
        values = select(src)
        if not dst:
            payload = {k:v for k,v in values.items() if v is not None}
            if kind=='releases':
                payload['make_latest'] = 'false'
            dst = api(here,path,'POST',**payload)
        else:
            ident = {'labels':urllib.parse.quote(dst[key],safe=''),
                     'milestones':dst.get('number'), 'releases':dst['id']}[kind]
            changes = delta(select(dst), values, prev.get('values',{}), kind+sid)
            if changes:
                dst = api(here,f'{path}/{ident}','PATCH',**changes)
        baseline = prev.get('values',{}).copy()
        baseline.update({k:v for k,v in values.items() if dst.get(k)==v})
        saved[sid] = dict(id=dst['id'],values=baseline)
        if kind=='releases':
            assets(src,dst)

def settings(state, other):
    props = ['description','homepage','topics','allow_merge_commit','allow_squash_merge',
             'allow_rebase_merge','delete_branch_on_merge','allow_update_branch']
    repo = api(here,admin=True)
    current = {k:repo[k] for k in props if k in repo}
    public = api(peer)
    remote = {k:public[k] if k in public else other.get('current',{}).get(k)
              for k in current if k in public or k in other.get('current',{})}
    baseline = state.get('baseline',{}).copy()
    for k in remote:
        if k not in baseline:
            baseline[k] = current[k] if here != primary else remote[k]
    changes = delta(current,remote,baseline,'settings')
    topics = changes.pop('topics',None)
    if changes:
        api(here,method='PATCH',admin=True,**changes)
    if topics is not None:
        api(here,'/topics','PUT',admin=True,names=topics)
    if changes or topics is not None:
        repo = api(here,admin=True)
        current = {k:repo[k] for k in current}
    baseline.update({k:v for k,v in remote.items() if current[k]==v})
    state.update(current=current,baseline=baseline)
    print('Settings checked', sorted(current))

def main():
    mode = os.environ.get('SYNC_MODE','catalog')
    if mode=='settings' and not os.environ.get('CONFIG_TOKEN'):
        print('::warning::CODEQUEEN_CONFIG_TOKEN not configured')
        return
    ref = 'refs/notes/codequeen-' + mode + '-v1'
    old,state = read_state(ref)
    _,other = read_state(ref,'peer')
    before = json.dumps(state,sort_keys=True)
    if mode=='settings':
        settings(state,other)
    else:
        for kind,key,fields in [
                ('labels','name',['name','color','description']),
                ('milestones','title',['title','description','state','due_on']),
                ('releases','tag_name',['tag_name','name','body','prerelease'])]:
            sync(kind,key,fields,state.setdefault(kind,{}),other.get(kind,{}))
    if before != json.dumps(state,sort_keys=True):
        save_state(ref,old,state)
    if conflicts:
        raise RuntimeError('Review conflicts: ' + repr(conflicts))

if __name__=='__main__':
    main()
