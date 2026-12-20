"""Import peer records. Only update copies created by GitHub Actions."""
import json
import os
import subprocess

here = os.environ['GITHUB_REPOSITORY']
peer = next(r for r in ('monemarcal/codequeen', 'tgoliveira11/codequeen') if r != here)

def api(repo, path, method='GET', **body):
    cmd = ['gh', 'api', f'repos/{repo}/{path}', '-X', method]
    if body:
        cmd += ['--input', '-']
    elif method == 'GET':
        cmd += ['--paginate', '--slurp']
    data = json.loads(subprocess.check_output(cmd, input=json.dumps(body), text=True))
    return [item for page in data for item in page] if method == 'GET' else data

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

labels = {l['name']: l for l in api(here, 'labels')}
for label in api(peer, 'labels'):
    if label['name'] not in labels:
        api(here, 'labels', 'POST', name=label['name'], color=label['color'],
            description=label['description'] or '')

milestones = {m['title']: m['number'] for m in api(here, 'milestones?state=all')}
for m in api(peer, 'milestones?state=all'):
    if m['title'] not in milestones:
        fields = {k:m[k] for k in ('title', 'state', 'description', 'due_on') if m[k] is not None}
        milestones[m['title']] = api(here, 'milestones', 'POST', **fields)['number']

issues = 'issues?state=all&per_page=100'
local = api(here, issues)
copies = index(local)
originals = {marker(r): r for r in local if not bot(r)}
comments = index(api(here, 'issues/comments?per_page=100'))
mapping = {}
for src in reversed(api(peer, issues)):
    number = src['number']
    if bot(src):
        if src['user']['login'] == 'github-actions[bot]':
            original = originals.get((src['body'] or '').split('\n')[0])
            if original:
                mapping[number] = original['number']
        continue
    pr = src.get('pull_request')
    prefix = ('[PR merged] ' if pr.get('merged_at') else '[PR] ') if pr else ''
    fields = dict(title=(prefix + src['title'])[:250], body=content(src))
    target = copies.get(marker(src))
    names = sorted(l['name'] for l in src['labels'])
    if not target:
        target = api(here, 'issues', 'POST', labels=names, **fields)
    mapping[number] = target['number']
    if sorted(l['name'] for l in target['labels']) != names:
        fields['labels'] = names
    goal = milestones.get((src.get('milestone') or {}).get('title'))
    if goal != (target.get('milestone') or {}).get('number'):
        fields['milestone'] = goal
    update('issues/' + str(target['number']), target, dict(state=src['state'], **fields))

for path in ('issues/comments', 'pulls/comments'):
    for c in api(peer, path + '?per_page=100'):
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
