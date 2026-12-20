"""Pull public release data, labels and milestones. Never overwrite conflicting edits."""
import hashlib
import json
import os
import subprocess as sp
import tempfile
import urllib.parse
import urllib.request
import re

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
    raw = sp.check_output(cmd, input=json.dumps(fields), text=True, env=env)
    if method == 'DELETE':
        return
    data = json.loads(raw)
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

        return result

def listing(repo, release):
    path = f"/releases/{release['id']}/assets?per_page=100"
    return {a['name']:a for a in api(repo, path, many=True)}

def signature(a):
    return [a['id'], a['size'], digest(a), a.get('label') or '']

def verified(a):
    return a['state']=='uploaded' and re.fullmatch(r'sha256:[0-9a-f]{64}', digest(a))

def absent(repo, path):
    # API and rate-limit failures are never evidence of deletion.
    proc = sp.run(['gh','api','--silent','-i','repos/'+repo+path],
                  capture_output=True, text=True)
    return bool(re.match(r'HTTP/[^ ]+ (404|410)\b', proc.stdout))

def reverse_record(record, local_id):
    return dict(id=int(local_id), values=record['values'],
                source_number=record.get('local_number'),local_number=record.get('source_number'),
                assets={n:[b,a] for n,(a,b) in record.get('assets',{}).items()})

def assets(src, dst, previous):
    local, incoming = listing(here,dst), listing(peer,src)
    result = {}
    for name in set(local) | set(incoming):
        a,b = incoming.get(name),local.get(name)
        old = previous.get(name)
        if old:
            result[name] = old
            if not a:
                if (verified(b) and signature(b)==old[1]
                        and absent(peer, '/releases/assets/'+str(old[0][0]))
                        and name not in listing(peer,src)
                        and signature(api(here, '/releases/assets/'+str(b['id'])))==old[1]):
                    api(here, '/releases/assets/'+str(b['id']), 'DELETE')
                    print('Deleted mirrored asset', b['id'])
                    del result[name]
                else:
                    conflicts.append('Asset changed before deletion ' + str(b['id']))
                continue
            if not b:
                # The source for this deletion is here. Never upload it back.
                continue
        if not a or a['state']!='uploaded':
            continue
        if not b:
            b = upload(a,dst['id'])
        if verified(a) and verified(b) and digest(a)==digest(b) and a['size']==b['size']:
            result[name] = [signature(a),signature(b)]
        else:
            conflicts.append('Asset mismatch in release ' + str(src['id']))
    return result

def remove_missing(kind, key, fields, saved, other, local, incoming):
    # A peer can know about a pair before this repository's first follow-up run.
    known = {str(v['id']):reverse_record(v,i) for i,v in other.items()}
    known.update(saved)
    remote_ids = {str(x['id']) for x in incoming}
    for sid, record in known.items():
        if sid in remote_ids:
            continue
        dst = local.get(record['id'])
        if not dst:
            saved.pop(sid,None)
            continue
        old = record['values']
        if key not in old:
            continue
        # A hidden draft is absent from a public list. Require the source's
        # delete event or a checkpoint written by its own authenticated runner.
        notice = f"refs/tags/codequeen-notify/{kind[:-1]}-deleted-{sid}/"
        confirmed = os.getenv('GITHUB_REF','').startswith(notice)
        reverse = other.get(str(dst['id']),{})
        if kind=='releases' and not confirmed and not (reverse.get('missing') and str(reverse['id'])==sid):
            continue
        if any(x[key]==old[key] for x in incoming):
            conflicts.append('Replacement at source ' + kind + sid)
            continue
        if dst.get('draft') or dst.get('immutable') or old != {k:dst.get(k) for k in fields}:
            conflicts.append('Modified destination ' + kind + sid)
            continue
        if kind=='labels':
            ident = original = urllib.parse.quote(old[key],safe='')
        elif kind=='milestones':
            ident,original = dst['number'],record.get('source_number')
            if not original:
                continue
        else:
            ident,original = dst['id'],int(sid)
            current = listing(here,dst)
            tracked = record.get('assets',{})
            if any(not verified(a) or n not in tracked or signature(a)!=tracked[n][1]
                   for n,a in current.items()):
                conflicts.append('Release contains unverified assets ' + sid)
                continue
        path = f'/{kind}/{ident}'
        fresh = api(here,path)
        if (fresh['id']!=dst['id'] or fresh.get('draft') or fresh.get('immutable')
                or old != {k:fresh.get(k) for k in fields}
                or not absent(peer, f'/{kind}/{original}')):
            conflicts.append('Could not confirm deletion ' + kind + sid)
            continue
        api(here,path,'DELETE')
        print('Deleted mirrored',kind,dst['id'])
        saved.pop(sid,None)

def sync(kind, key, fields, saved, other):
    path = '/' + kind
    query = '?per_page=100' + ('&state=all' if kind=='milestones' else '')
    local = api(here,path+query,many=True)
    incoming = api(peer,path+query,many=True)
    by_name = {r[key]:r for r in local}
    by_id = {r['id']:r for r in local}
    # Compare the recorded pair before considering a same-name replacement.
    remove_missing(kind,key,fields,saved,other,by_id,incoming)
    def select(r):
        return {k:r.get(k) for k in fields}
    for src in incoming:
        if src.get('draft'):
            continue
        sid = str(src['id'])
        prev = saved.get(sid, {})
        reverse = next(((i,x) for i,x in other.items() if x['id']==src['id']), None)
        if reverse:
            inverse = reverse_record(reverse[1],reverse[0])
            if not prev:
                prev = inverse
            elif prev['id']==inverse['id']:
                prev = dict(prev,assets={**inverse['assets'],**prev.get('assets',{})})
                if not prev.get('source_number'):
                    prev['source_number'] = inverse.get('source_number')
        dst = by_id.get(prev['id']) if prev else by_name.get(src[key])
        if prev and not dst:
            # Confirm local absence with the owning repository's token.
            if not any(x[key]==src[key] for x in local):
                saved[sid] = dict(prev,missing=True)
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
        if not prev and any(v['id'] in by_id and by_id[v['id']][key]==src[key]
                           for i,v in saved.items() if i!=sid):
            conflicts.append('Name reused ' + kind + sid)
            continue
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
        if kind=='milestones':
            saved[sid].update(source_number=src['number'],local_number=dst['number'])
        if kind=='releases':
            saved[sid]['assets'] = assets(src,dst,prev.get('assets',{}))

def settings(state, other):
    props = ['description','homepage','topics','allow_merge_commit','allow_squash_merge',
             'allow_rebase_merge','delete_branch_on_merge','allow_update_branch',
             'merge_commit_title','merge_commit_message',
             'squash_merge_commit_title','squash_merge_commit_message']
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
