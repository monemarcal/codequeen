"""Import peer records. Only update copies created by GitHub Actions."""
import json
import os
import re
import subprocess
from urllib.parse import quote

here = os.environ['GITHUB_REPOSITORY']
peer = next(r for r in ('monemarcal/codequeen', 'tgoliveira11/codequeen') if r != here)

def api(repo, path, method='GET', **body):
    cmd = ['gh', 'api', f'repos/{repo}/{path}', '-X', method]
    if body:
        cmd += ['--input', '-']
    elif method == 'GET' and not path.startswith('git/ref/'):
        cmd += ['--paginate', '--slurp']
    raw = subprocess.check_output(cmd, input=json.dumps(body), text=True)
    if not raw.strip():
        return None
    data = json.loads(raw)
    return [item for page in data for item in page] if '--slurp' in cmd else data

def bot(item):
    return item['user']['login'].endswith('[bot]')

def marker(item):
    return '<!-- codequeen:' + item['html_url'] + ' -->'

def index(records):
    return {(r['body'] or '').split('\n')[0]: r for r in records
            if r['user']['login'] == 'github-actions[bot]'}

def content(item):
    return (marker(item) + '\n' + f"[@{item['user']['login']}]({item['html_url']})"
            + ' · ' + item['html_url'] + '\n\n' + (item['body'] or ''))[:65000]

def update(path, existing, fields):
    delta = {k:v for k,v in fields.items() if existing.get(k) != v}
    if delta:
        api(here, path, 'PATCH', **delta)

def draft_status(pr, desired):
    if pr.get('draft') == desired:
        return
    operation = 'convertPullRequestToDraft' if desired else 'markPullRequestReadyForReview'
    query = ('mutation($id:ID!){' + operation +
             '(input:{pullRequestId:$id}){pullRequest{isDraft}}}')
    result = json.loads(subprocess.check_output(
        ['gh','api','graphql','-f','query='+query,'-f','id='+pr['node_id']], text=True))
    if result['data'][operation]['pullRequest']['isDraft'] != desired:
        raise RuntimeError('PR draft status did not change')

def lock_status(src, dst):
    path = f"issues/{dst['number']}/lock"
    reason = src.get('active_lock_reason')
    if dst.get('locked') and not src.get('locked'):
        api(here,path,'DELETE')
    elif src.get('locked') and (not dst.get('locked') or reason!=dst.get('active_lock_reason')):
        api(here,path,'PUT',**({'lock_reason':reason} if reason else {}))

def links(pairs):
    # Only manage edges between two mirrored issues of the same origin.
    ids = {src['id']:dst['id'] for src,dst in pairs}
    managed = set(ids.values())
    remove,add = [],[]
    for src,dst in pairs:
        for suffix,summary,count in [('sub_issues','sub_issues_summary','total'),
                                      ('dependencies/blocked_by','issue_dependencies_summary','total_blocked_by')]:
            def related(repo,item):
                stats = item.get(summary) or {}
                if stats.get(count)==0:
                    return set()
                rows = api(repo,f"issues/{item['number']}/{suffix}?per_page=100")
                return {r['id'] for r in rows}
            wanted = {ids[i] for i in related(peer,src) if i in ids}
            current = related(here,dst) & managed
            path = f"issues/{dst['number']}/{suffix}"
            remove.extend((path,i) for i in current-wanted)
            add.extend((path,i) for i in wanted-current)
    for path,i in remove:
        if path.endswith('/sub_issues'):
            api(here,path[:-1],'DELETE',sub_issue_id=i)
        else:
            api(here,path+'/'+str(i),'DELETE')
    for path,i in add:
        key = 'sub_issue_id' if path.endswith('/sub_issues') else 'issue_id'
        api(here,path,'POST',**{key:i})

issue_pairs = []
locks = []
eligible = {u['login'] for u in api(here,'assignees?per_page=100')}
available_labels = {l['name'] for l in api(here, 'labels?per_page=100')}
milestones = {m['title']: m['number'] for m in api(here, 'milestones?state=all')}

issues = 'issues?state=all&per_page=100'
local = api(here, issues)
copies = index(local)
originals = {marker(r): r for r in local if not bot(r)}
comments = index(api(here, 'issues/comments?per_page=100'))
opened = {p['number']: p for p in api(peer, 'pulls?per_page=100')}
local_prs = {p['number']: p for p in api(here, 'pulls?per_page=100')}
mapping = {}
seen = set()

def aligned(branch):
    path = 'git/ref/heads/' + quote(branch['ref'], safe='/')
    return api(here, path)['object']['sha'] == branch['sha']

def native(source, fields):
    # Never substitute a local branch for an untrusted fork's head.
    head, base = source['head'], source['base']
    if (head['repo'] or {}).get('full_name') != peer:
        return None
    if not aligned(head) or not aligned(base):
        raise RuntimeError('Branches out of sync for ' + source['html_url'])
    return api(here, 'pulls', 'POST', head=head['ref'], base=base['ref'],
               draft=source['draft'], **fields)

for src in reversed(api(peer, issues)):
    seen.add(marker(src))
    number = src['number']
    if bot(src):
        if src['user']['login'] == 'github-actions[bot]':
            original = originals.get((src['body'] or '').split('\n')[0])
            if original:
                mapping[number] = original['number']
        continue
    pr = src.get('pull_request')
    target = copies.get(marker(src))
    names = sorted(l['name'] for l in src['labels'] if l['name'] in available_labels)
    fields = dict(title=src['title'], body=content(src))
    if pr and number in opened and not target:
        target = native(opened[number], fields)
    if pr and not target and number not in opened:
        # A completed PR cannot be recreated after its commits have landed.
        continue
    if pr and target and ('pull_request' in target or 'head' in target):
        mapping[number] = target['number']
        merged = target.get('pull_request', {}).get('merged_at')
        if not merged and src['state'] == 'open' and number in opened:
            source = opened[number]
            current = local_prs.get(target['number'], target)
            if current.get('state') == 'open':
                draft_status(current,source['draft'])
            if (current.get('base', {}).get('ref') != source['base']['ref']
                    and aligned(source['base'])):
                fields['base'] = source['base']['ref']
        if not merged and target['state'] != src['state']:
            fields['state'] = src['state']
        if not merged:
            update('pulls/' + str(target['number']), target, fields)
        fields = {}
    else:
        if pr:
            prefix = '[PR merged] ' if pr.get('merged_at') else '[PR] '
            fields['title'] = (prefix + src['title'])[:250]
        if not target:
            target = api(here, 'issues', 'POST', labels=names, **fields)
        mapping[number] = target['number']
        fields['state'] = src['state']
    if not pr:
        issue_pairs.append((src,target))
        if src.get('state_reason') in ('completed','not_planned','reopened') and src['state_reason']!=target.get('state_reason'):
            fields['state_reason'] = src['state_reason']
    locks.append((src,target))
    people = sorted(a['login'] for a in src.get('assignees',[]) if a['login'] in eligible)
    if people != sorted(a['login'] for a in target.get('assignees',[])):
        fields['assignees'] = people
    if sorted(l['name'] for l in target['labels']) != names:
        fields['labels'] = names
    goal = milestones.get((src.get('milestone') or {}).get('title'))
    if goal != (target.get('milestone') or {}).get('number'):
        fields['milestone'] = goal
    update('issues/' + str(target['number']), target, fields)

for path in ('issues/comments', 'pulls/comments'):
    for c in api(peer, path + '?per_page=100'):
        seen.add(marker(c))
        if bot(c):
            continue
        number = int((c.get('issue_url') or c['pull_request_url']).split('/')[-1])
        if number not in mapping:
            continue
        copy = comments.get(marker(c))
        if copy:
            update('issues/comments/' + str(copy['id']), copy, dict(body=content(c)))
        else:
            api(here, f'issues/{mapping[number]}/comments', 'POST', body=content(c))

# Only remove linked, bot-authored copies after a complete listing and a
# second lookup. Never delete a human record because its mirror disappeared.
def status(path, repo=peer):
    result = subprocess.run(['gh', 'api', '-i', '--silent', f'repos/{repo}/{path}'],
                            text=True, capture_output=True)
    first = result.stdout.splitlines()
    if not first or not first[0].startswith('HTTP/'):
        raise RuntimeError('Cannot verify ' + path)
    code = int(first[0].split()[1])
    if code not in (200, 404, 410):
        raise RuntimeError(f'Lookup {path} returned {code}')
    return code

link = re.escape('<!-- codequeen:https://github.com/' + peer)
for key, copy in copies.items():
    match = re.fullmatch(link + r'/issues/(\d+) -->', key)
    if not match or 'pull_request' in copy or key in seen:
        continue
    n = match[1]
    code = status('issues/' + n)
    signal = os.environ.get('GITHUB_REF', '').startswith(
        'refs/tags/codequeen-notify/issue-deleted-' + n + '/')
    if code == 410 or (code == 404 and signal):
        update('issues/' + str(copy['number']), copy, dict(
            title='[Excluída] Issue de origem removida',
            body=key + '\nIssue de origem excluída.', state='closed'))

for key, copy in comments.items():
    match = re.fullmatch(link + r'/(?:issues|pull)/(\d+)#(issuecomment-|discussion_r)(\d+) -->', key)
    if not match or key in seen:
        continue
    path = 'issues/comments/' if match[2] == 'issuecomment-' else 'pulls/comments/'
    if status(path + match[3]) in (404, 410):
        subprocess.run(['gh', 'api', '-X', 'DELETE',
                        f"repos/{here}/issues/comments/{copy['id']}"], check=True)


links(issue_pairs)
for src,dst in locks:
    lock_status(src,dst)

# Commit comments belong to a SHA, independently of any PR.
commit_copies = index(api(here,'comments?per_page=100'))
for c in api(peer,'comments?per_page=100'):
    if bot(c):
        continue
    key = marker(c)
    seen.add(key)
    target = commit_copies.get(key)
    if target:
        update('comments/'+str(target['id']),target,dict(body=content(c)))
        continue
    sha = c['commit_id']
    if not re.fullmatch(r'[0-9a-f]{40}',sha) or status('commits/'+sha,here)!=200:
        continue
    fields = dict(body=content(c))
    if c.get('path') and c.get('position'):
        fields.update(path=c['path'],position=c['position'])
    api(here,'commits/'+sha+'/comments','POST',**fields)
for key,copy in commit_copies.items():
    match = re.fullmatch(link+r'/commit/([0-9a-f]{40})#commitcomment-(\d+) -->',key)
    if not match or key in seen or copy['commit_id'] != match[1]:
        continue
    # The peer token cannot always GET a single deleted comment. Require
    # successful full listings at both repository and commit level instead.
    if status('commits/'+match[1]) != 200:
        continue
    remaining = api(peer,'commits/'+match[1]+'/comments?per_page=100')
    if not any(str(row['id']) == match[2] for row in remaining):
        api(here,'comments/'+str(copy['id']),'DELETE')
