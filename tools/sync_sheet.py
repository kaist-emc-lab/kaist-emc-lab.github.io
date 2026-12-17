#!/usr/bin/env python3
"""Copy what lives in the lab's Google Sheet into the repository.

Run daily by .github/workflows/sync-sheet.yml, followed by tools/build.py.

1. News / Gallery posts written through the write page (sheet tabs "News" and
   "Gallery") become ordinary entries in data/news.json and data/gallery.json,
   with their photos downloaded into files/posts/. tools/build.py then gives
   each one a normal page (/news/<id>/), which search engines and link
   previews can read. The sheet stays the source of truth for these posts:
   editing a row updates the page on the next run, deleting a row removes it.
2. data/publications.json and data/projects.json (the copies the site falls
   back to when the sheet cannot be reached) are refreshed from the sheet.

Nothing is changed when the sheet cannot be read or looks wrong, so a Google
outage cannot empty the site. Exit code 1 means at least one part was skipped.

Usage:  python tools/sync_sheet.py      (from the repository root; needs Pillow)
"""
import csv, io, json, os, re, shutil, sys, urllib.parse, urllib.request

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
SHEET_ID = '1d472GkLk1vL2sSGU6xKRTBHad03V7Ywn1Z2V1Ly2EWE'   # same as assets/js/sheet-config.js
POST_TABS = {'news': 'News', 'gallery': 'Gallery'}
POST_HEAD = ['ID', 'Date', 'Title', 'Body', 'Images']
PUB_TABS = {'international_journal': 'International Journal', 'domestic_journal': 'Domestic Journal',
            'international_conference': 'International Conference', 'domestic_conference': 'Domestic Conference', 'patent': 'Patent'}
PROJECT_TABS = {'ongoing': 'Ongoing Project', 'finished': 'Finished Project'}
# sheet header -> field, as in assets/js/publications.js and projects.js
PUB_FIELDS = {
    'no': 'no', '번호': 'no', 'year': 'year', '연도': 'year', 'authors': 'authors', 'author': 'authors', '저자': 'authors',
    'title': 'title', '제목': 'title', '논문명': 'title', 'journal': 'venue', 'conference': 'venue', 'venue': 'venue', '학술지': 'venue', '학회': 'venue',
    'volume': 'volume', 'vol': 'volume', 'issue': 'issue', 'no.': 'issue', 'pages': 'pages', 'page': 'pages', 'date': 'date', '날짜': 'date',
    'location': 'location', '장소': 'location', 'note': 'note', '비고': 'note', 'link': 'link', 'doi': 'link', 'url': 'link',
    'inventors': 'inventors', '발명자': 'inventors', 'country': 'country', '국가': 'country', 'application no': 'application_no', '출원번호': 'application_no',
    'registration no': 'registration_no', '등록번호': 'registration_no', '발명 명칭': 'title', 'assignee': 'assignee', '발명 기관': 'assignee',
    'filed': 'filed', '출원일자': 'filed', 'registered': 'registered', '등록일자': 'registered', 'status': 'status', '특허 상태': 'status',
    'patent firm': 'firm', '특허 사무소': 'firm',
}
# Both project layouts are read: "Title, Sponsor, Start, End" and
# "Organization, Acronym, Research area, Project name, Start, End" (the extra columns are not used).
PROJECT_FIELDS = {'title': 'title', 'project name': 'title', '과제명': 'title', 'sponsor': 'sponsor', 'organization': 'sponsor', '지원기관': 'sponsor', '기관': 'sponsor',
                  'start': 'start', '시작일': 'start', 'end': 'end', '종료일': 'end'}

MAX_SIDE, THUMB_SIDE, MAX_BYTES = 1600, 480, 25 * 1024 * 1024
ID_RE = re.compile(r'^[A-Za-z0-9_-]{1,40}$')
problems = []


def warn(msg):
    problems.append(msg)
    print('WARNING:', msg)


def fetch(url):
    req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (site sync)'})
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError('response too large')
    return data


def read_tab(tab):
    """Rows of one sheet tab (first row = header), or None when it cannot be read."""
    url = f'https://docs.google.com/spreadsheets/d/{SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet={urllib.parse.quote(tab)}'
    try:
        text = fetch(url).decode('utf-8')
    except Exception as ex:
        warn(f'{tab}: could not be read ({ex})')
        return None
    if text.lstrip().startswith('<'):
        warn(f'{tab}: the sheet is not shared publicly')
        return None
    return list(csv.reader(io.StringIO(text)))


def load(name):
    return json.load(open(os.path.join(ROOT, 'data', name), encoding='utf-8'))


def save(name, data):
    path = os.path.join(ROOT, 'data', name)
    new = json.dumps(data, ensure_ascii=False, indent=1) + '\n'
    old = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
    if json.loads(old or 'null') != data:
        open(path, 'w', encoding='utf-8').write(new)
        print('updated', name)


# ------------------------------------------------------------------ posts
def image_urls(value):
    if re.match(r'^https?://', value):
        return [value]
    fid = urllib.parse.quote(value, safe='')
    return [f'https://lh3.googleusercontent.com/d/{fid}=w{MAX_SIDE}', f'https://drive.google.com/uc?export=download&id={fid}']


def download_images(board, pid, values):
    """Photos of one post -> files/posts/<board>/<id>/NN.jpg. Returns (image paths, thumb path) or None."""
    from PIL import Image, ImageOps
    rel, trel = f'files/posts/{board}/{pid}', f'files/thumbs/posts/{board}/{pid}'
    tmp = os.path.join(ROOT, rel + '.tmp'); ttmp = os.path.join(ROOT, trel + '.tmp')
    for d in (tmp, ttmp):
        shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    try:
        for n, value in enumerate(values, 1):
            im, err = None, None
            for url in image_urls(value):
                try:
                    im = Image.open(io.BytesIO(fetch(url))); im.load(); break
                except Exception as ex:
                    im, err = None, ex
            if im is None:
                raise ValueError(f'photo {n} could not be downloaded ({err})')
            # Re-encode as plain JPEG: fixes rotation and drops metadata such as GPS location.
            im = ImageOps.exif_transpose(im).convert('RGB')
            im.thumbnail((MAX_SIDE, MAX_SIDE))
            im.save(os.path.join(tmp, f'{n:02d}.jpg'), 'JPEG', quality=88)
            if n == 1:
                im.thumbnail((THUMB_SIDE, THUMB_SIDE))
                im.save(os.path.join(ttmp, '01.jpg'), 'JPEG', quality=82)
    except Exception as ex:
        shutil.rmtree(tmp, ignore_errors=True); shutil.rmtree(ttmp, ignore_errors=True)
        warn(f'{board}/{pid}: {ex}; the post stays sheet-only until the next run')
        return None
    for src, dst in ((tmp, os.path.join(ROOT, rel)), (ttmp, os.path.join(ROOT, trel))):
        shutil.rmtree(dst, ignore_errors=True); os.replace(src, dst)
    return [f'/{rel}/{n:02d}.jpg' for n in range(1, len(values) + 1)], (f'/{trel}/01.jpg' if values else '')


def remove_post_files(board, pid):
    if not ID_RE.match(pid) or pid == 'post':
        return
    for rel in (f'files/posts/{board}/{pid}', f'files/thumbs/posts/{board}/{pid}', f'{board}/{pid}'):
        shutil.rmtree(os.path.join(ROOT, rel), ignore_errors=True)


def sync_posts(board, tab):
    rows = read_tab(tab)
    if rows is None:
        return
    # When a tab is missing, Google answers with the first tab of the spreadsheet; the header tells.
    if not rows or [h.strip() for h in rows[0][:len(POST_HEAD)]] != POST_HEAD:
        warn(f'{tab}: unexpected header {rows[0][:6] if rows else rows}; posts left as they are')
        return
    entries = load(f'{board}.json')
    static_ids = {p['id'] for p in entries if p.get('source') != 'sheet'}
    baked = {p['id']: p for p in entries if p.get('source') == 'sheet'}
    result, seen = [], set()
    for r in rows[1:]:
        r = (r + [''] * 5)[:5]
        pid, date, title = r[0].strip(), re.sub(r'[./]', '-', r[1].strip()), r[2].strip()
        if not pid and not title:
            continue
        if not ID_RE.match(pid) or pid == 'post' or pid in static_ids or pid in seen:
            warn(f'{tab}: row with ID "{pid}" skipped (ID is empty, malformed or already used)'); continue
        if not title or not re.match(r'^\d{4}-\d{2}-\d{2}$', date):
            warn(f'{tab}: "{pid}" skipped (needs a title and a date like 2026-12-17)'); continue
        seen.add(pid)
        values = [v.strip() for v in re.split(r'[,\n]', r[4]) if v.strip()]
        old = baked.get(pid)
        if old and old.get('sheet_images') == values and all(os.path.exists(os.path.join(ROOT, i['img'].lstrip('/'))) for i in old['images']):
            images, thumb = [i['img'] for i in old['images']], old.get('thumb', '')
        else:
            got = download_images(board, pid, values)
            if got is None:
                if old: result.append(old)      # keep the previous version rather than drop the page
                continue
            images, thumb = got
        result.append({'id': pid, 'title': title, 'paragraphs': [s.strip() for s in r[3].splitlines() if s.strip()],
                       'images': [{'img': i} for i in images], 'links': [], 'date': date, 'thumb': thumb,
                       'source': 'sheet', 'sheet_images': values})
    for pid in baked:
        if pid not in seen and not any(p['id'] == pid for p in result):
            remove_post_files(board, pid); print(f'removed {board}/{pid} (deleted from the sheet)')
    merged = result + [p for p in entries if p.get('source') != 'sheet']
    merged.sort(key=lambda p: p['date'], reverse=True)   # stable: sheet posts first within a day
    save(f'{board}.json', merged)


# ------------------------------------------------------------------ publications / projects
def records(rows, fields, template):
    head = [fields.get(h.strip().lower()) for h in rows[0]]
    out = []
    for r in rows[1:]:
        o = {}
        for k, v in zip(head, r):
            if k and k not in o: o[k] = v.strip()
        if not o.get('title'):
            continue
        rec = {k: o.get(k, '') for k in template}
        for k in ('start', 'end'):   # project dates are stored as YYYY.MM.DD whatever was typed
            m = re.match(r'^(\d{4})\D+(\d{1,2})(?:\D+(\d{1,2}))?', str(rec.get(k, '')))
            if k in rec and m:
                rec[k] = '.'.join([m.group(1), m.group(2).zfill(2)] + ([m.group(3).zfill(2)] if m.group(3) else []))
        for k in ('no', 'year'):
            if isinstance(template.get(k), int) and re.match(r'^\d+(\.0+)?$', str(rec.get(k, ''))):
                rec[k] = int(float(rec[k]))
        out.append(rec)
    return out


def sync_table(name, tabs, fields):
    data = load(name)
    for key, tab in tabs.items():
        rows = read_tab(tab)
        if rows is None:
            continue
        old = data.get(key, [])
        if not rows or 'title' not in [fields.get(h.strip().lower()) for h in rows[0]] or not old:
            warn(f'{tab}: unexpected header; {name} left as it is'); continue
        new = records(rows, fields, old[0])
        # A sudden large drop is more likely a broken read than a real edit.
        if len(new) < max(1, len(old) // 2):
            warn(f'{tab}: only {len(new)} rows read (was {len(old)}); {name} left as it is'); continue
        data[key] = new
    save(name, data)


def main():
    for board, tab in POST_TABS.items():
        sync_posts(board, tab)
    sync_table('publications.json', PUB_TABS, PUB_FIELDS)
    sync_table('projects.json', PROJECT_TABS, PROJECT_FIELDS)
    print('done' + (f' with {len(problems)} warning(s)' if problems else ''))
    return 1 if problems else 0


if __name__ == '__main__':
    sys.exit(main())
