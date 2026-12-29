#!/usr/bin/env python3
"""Static site generator for the KAIST EMC Lab website.

Reads data/*.json and writes the HTML pages into the repository root.
Run:  python tools/build.py      (from the repository root)
"""
import json, os, re, html, sys, datetime, collections

ROOT = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
D = os.path.join(ROOT, 'data')
def load(n): return json.load(open(os.path.join(D, n), encoding='utf-8'))
CFG = load('site.json'); PEOPLE = load('people.json'); PUBS = load('publications.json'); PROJ = load('projects.json')
NEWS = load('news.json'); GAL = load('gallery.json'); RES = load('research.json'); MISC = load('misc.json')
e = lambda s: html.escape(str(s or ''), quote=True)
YEAR = datetime.date.today().year

NAV = [('Research', '/research/'), ('People', '/people/'), ('Publications', '/publications/'), ('Projects', '/projects/'),
       ('News', '/news/'), ('Gallery', '/gallery/'), ('Contact', '/contact/')]

def page(path, title, body, desc='', scripts=''):
    cur = '/' + path.split('/')[0] + '/' if path else '/'
    nav = ''.join(f'<a href="{h}"{" aria-current=\"page\"" if h == cur else ""}>{t}</a>' for t, h in NAV)
    full = f'{title} | {CFG["name"]}' if title else CFG['name']
    out = f'''<!DOCTYPE html>
<html lang="en" data-dark="false">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(full)}</title>
<meta name="description" content="{e(desc or CFG['description'])}">
<meta property="og:title" content="{e(full)}">
<meta property="og:description" content="{e(desc or CFG['description'])}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="{e(CFG['name'])}">
<meta property="og:url" content="https://emc.kaist.ac.kr/{path + '/' if path else ''}">
<meta property="og:image" content="https://emc.kaist.ac.kr/assets/img/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://emc.kaist.ac.kr/assets/img/og-image.png">
<link rel="icon" type="image/svg+xml" href="/assets/img/favicon.svg">
<link rel="icon" type="image/png" sizes="512x512" href="/assets/img/favicon.png">
<link rel="apple-touch-icon" href="/assets/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,wght@0,400;0,600;0,700;1,400&family=Noto+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet">
<link href="/assets/css/base.css" rel="stylesheet">
<link href="/assets/css/emc.css" rel="stylesheet">
<script src="/assets/js/dark-mode.js"></script>
</head>
<body>
<header class="omni-header" data-dark="true">
  <div class="omni-brand">
    <a href="https://www.kaist.ac.kr" class="emc-kaist-logo" aria-label="KAIST"><img src="/assets/img/kaist-white.png" alt="KAIST" width="103" height="30"></a>
    <span class="omni-brand-divider" aria-hidden="true"></span>
    <a href="/" class="omni-home" aria-label="KAIST EMC Lab home">
      <img class="emc-logo-img" src="/assets/img/emc-logo-white.png" alt="EMC" width="1108" height="354">
      <span class="omni-lab-name">KAIST<br>Electromagnetic Compatibility LAB</span>
    </a>
  </div>
  <input class="nav-toggle" type="checkbox" aria-label="show/hide nav">
  <nav>{nav}</nav>
</header>
<main>
{body}
</main>
<footer class="omni-footer" data-dark="true">
  <div class="omni-wrap">
    <div class="omni-footer-cols">
      <div>
        <span class="omni-footer-title">KAIST EMC Lab</span>
        <span>{e(CFG['address_line1'])}<br>{e(CFG['address_line2'])}</span>
        <a class="omni-footer-accent" href="/contact/">Contact us</a>
      </div>
      <div>
        <span class="omni-footer-heading">Elsewhere</span>
        <a href="https://www.kaist.ac.kr">KAIST</a>
        <a href="https://mo.kaist.ac.kr">Cho Chun Shik Graduate School of Mobility</a>
      </div>
    </div>
    <div class="omni-footer-bottom">
      <span>&copy; {YEAR} KAIST EMC Lab</span>
      <span class="omni-footer-small">
        <span class="emc-credit">Design adapted from the <a href="https://github.com/oxford-omni-lab/oxford-omni-lab.github.io" target="_blank" rel="noopener">Oxford OMNI Lab website</a>, built with <a href="https://github.com/greenelab/lab-website-template" target="_blank" rel="noopener">Lab Website Template</a> by the Greene Lab.</span>
        <label class="emc-theme"><span>Dark mode</span><input type="checkbox" class="dark-toggle" aria-label="toggle dark mode" oninput="onDarkToggleChange(event)"></label>
      </span>
    </div>
  </div>
</footer>
<script src="/assets/js/site.js"></script>
{scripts}
</body>
</html>
'''
    dest = os.path.join(ROOT, path, 'index.html') if not path.endswith('.html') else os.path.join(ROOT, path)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    open(dest, 'w', encoding='utf-8').write(out)

def sec(inner, dark=False, tone='', size='1'):
    a = ' data-dark="true"' if dark else ''
    t = f' data-tone="{tone}"' if tone else ''
    return f'<section class="background"{a} data-size="{size}"{t}>\n{inner}\n</section>\n'

def intro(kicker, h1, p='', crumbs=''):
    c = f'<div class="omni-crumbs">{crumbs}</div>' if crumbs else ''
    return sec(f'<div class="omni-intro">{"<span class=\"omni-kicker\">"+e(kicker)+"</span>" if kicker else ""}<h1>{e(h1)}</h1>{"<p>"+e(p)+"</p>" if p else ""}{c}</div>', dark=True)

def button(link, text, style=''):
    return f'<div class="button-wrapper"><a class="button" href="{link}" data-style="{style}"><span>{e(text)}</span></a></div>'

def mail_btn(addr, cls='emc-copy'):
    a = e(addr).replace('@', '&#64;')
    return f'<button type="button" class="{cls}" data-copy="{a}" title="Click to copy">{a}</button>'

def mailify(text):
    """turn e-mail addresses inside a text into click-to-copy buttons"""
    return re.sub(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)+', lambda m: mail_btn(m.group(0), 'emc-copy emc-copy-inline'), e(text))

def year_layout(items, render, cutoff):
    """left year navigation + grouped content; years <= cutoff are merged into '<cutoff> and earlier'"""
    groups = collections.OrderedDict()
    for it in items:
        y = it['date'][:4]
        label = y if y.isdigit() and int(y) > cutoff else f'{cutoff} and earlier'
        groups.setdefault(label, []).append(it)
    nav = ''.join(f'<a href="#y-{l.split()[0]}">{l}</a>' for l in groups)
    content = ''.join(f'<h2 id="y-{l.split()[0]}" class="omni-year">{l}</h2>{render(g, l)}' for l, g in groups.items())
    return f'<div class="omni-pub-layout"><div class="omni-year-nav" role="navigation" aria-label="Jump to year"><span class="omni-label">Year</span>{nav}</div><div>{content}</div></div>'

def initials(name):
    parts = [p for p in re.split(r'\s+', name) if p]
    return (parts[0][0] + (parts[-1][0] if len(parts) > 1 else '')).upper() if parts else ''

# ---------------------------------------------------------------- news helpers
CATS = [('Awards', r'수상|award|장학금|표창|선임|fellow|prize|우수'), ('People', r'졸업|defense|디펜스|임용|입학|신입|환영|교수 임용|취임'),
        ('Papers', r'논문|게재|paper|accepted|publish'), ('Events', r'학회|참석|conference|symposium|워크샵|workshop|세미나|seminar|방문')]
def cat(title):
    for label, rx in CATS:
        if re.search(rx, title, re.I): return label
    return 'News'
MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
def md(d): return f'{MON[int(d[5:7])-1]} {int(d[8:10])}' if len(d) >= 10 else d
def my(d): return f'{MON[int(d[5:7])-1]} {d[:4]}' if len(d) >= 7 else d

def post_pages(items, base, kicker, back):
    for i, p in enumerate(items):
        # Posts copied from the sheet (tools/sync_sheet.py) get their web addresses linked, as on /news/post/.
        text = (lambda t: re.sub(r'(https?://[^\s<]+)', r'<a href="\1" target="_blank" rel="noopener">\1</a>', e(t))) if p.get('source') == 'sheet' else e
        paras = ''.join(f'<p>{text(t)}</p>' for t in p['paragraphs'])
        links = ''.join(f'<p><a href="{e(l["href"])}" target="_blank" rel="noopener">{e(l["text"] or l["href"])}</a></p>' for l in p.get('links', []))
        imgs = ''.join(f'<a href="{e(im["img"])}" target="_blank" rel="noopener"><img src="{e(im["img"])}" alt="{e(p["title"])}" loading="lazy"></a>' for im in p['images'])
        prev = items[i+1] if i+1 < len(items) else None; nxt = items[i-1] if i > 0 else None
        def navcard(q, cls, label):
            if not q:
                return '<span class="emc-pn-empty"></span>'
            return f'<a class="emc-pn {cls}" href="/{base}/{q["id"]}/"><span class="emc-pn-label">{label}</span><span class="emc-pn-title">{e(q["title"])}</span></a>'
        navh = f'<nav class="emc-postnav" aria-label="More posts">{navcard(prev, "prev", "Previous")}<a class="emc-pn-list" href="/{base}/">List</a>{navcard(nxt, "next", "Next")}</nav>'
        body = intro(f'{kicker} · {p["date"]}', p['title'], crumbs=f'<a href="/{base}/">{back}</a> / {e(p["date"])}')
        # Sheet posts carry what was copied at the last sync, so assets/js/posts.js can show an edit
        # made in the write page straight away instead of after the next nightly sync.
        live = scripts = ''
        if p.get('source') == 'sheet':
            baked = json.dumps({'title': p['title'], 'date': p['date'], 'lines': p['paragraphs'], 'images': p.get('sheet_images', [])}, ensure_ascii=False).replace('</', '<\\/')
            live = f' data-live="{base}:{e(p["id"])}"'
            scripts = f'<script type="application/json" id="emc-baked">{baked}</script>' + POST_JS
        body += sec(f'<div class="emc-post"{live}>{paras}{links}{"<div class=\"emc-post-imgs\">"+imgs+"</div>" if imgs else ""}</div>', size='page')
        body += sec(navh, size='page')
        page(f'{base}/{p["id"]}', p['title'], body, desc=' '.join(p['paragraphs'])[:160], scripts=scripts)

POST_JS = '<script src="/assets/js/sheet-config.js"></script><script src="/assets/js/posts.js"></script>'
WRITE = '<p class="emc-write-row"><a id="emc-write" class="emc-write" hidden target="_blank" rel="noopener">글쓰기 (관리자)</a></p>'
def dyn_post(base, name):
    """empty shell for posts written through the write page; filled in by assets/js/posts.js"""
    body = intro(name, 'Loading…', crumbs=f'<a href="/{base}/">{name}</a>')
    body += sec(f'<div class="emc-post" id="emc-dyn-post" data-board="{base}"></div>', size='page')
    body += sec('<nav class="emc-postnav" id="emc-dyn-nav" aria-label="More posts"></nav>', size='page')
    page(f'{base}/post', name, body, scripts=POST_JS)

# ---------------------------------------------------------------- home
def build_home():
    themes = [r for r in RES if r['slug'] != 'overview']
    cards = ''
    for r in themes:
        fig = CFG['themes'][r['slug']].get('cover') or next((f['img'] for s in r['sections'] for f in s['figures'] if f['img']), '')
        meta = CFG['themes'][r['slug']]
        cards += f'''<a class="omni-theme-card" href="/research/{r['slug']}/"><img src="{e(fig)}" alt="{e(r['title'])}" loading="lazy">
<span class="omni-theme-card-text"><span class="omni-theme-card-title">{e(r['title'])}</span><span class="omni-theme-card-desc">{e(meta['desc'])}</span><span class="omni-theme-card-methods">{e(meta['topics'])}</span></span></a>'''
    hero = f'''<div class="omni-hero emc-hero-full"><div class="omni-hero-text">
<span class="omni-kicker">Cho Chun Shik Graduate School of Mobility · KAIST</span>
<h1>{e(CFG['headline'])}</h1><p>{e(CFG['subhead'])}</p>
<div class="omni-actions">{button('/research/', 'Explore our research')}{button('/publications/', 'Browse publications', 'bare')}</div></div></div>'''
    body = f'''<section class="background emc-hero-bg" data-dark="true" data-size="1" style="--emc-hero:url('{e(CFG['hero_image'])}')">
{hero}
</section>
'''
    body += sec(f'''<div class="omni-section-head"><div><h2>Research themes</h2><p>Three connected areas, from electromagnetic compatibility of electronic systems to high-speed packaging and wireless power.</p></div><a class="omni-more" href="/research/">All research →</a></div>
<div class="omni-theme-cards emc-three">{cards}</div>''', dark=True)
    stats = [('international_journal', 'International journal papers'), ('international_conference', 'International conference papers'),
             ('domestic_journal', 'Domestic journal papers'), ('domestic_conference', 'Domestic conference papers'), ('patent', 'Registered patents')]
    sh = ''.join(f'<a class="emc-stat" href="/publications/#{k}"><b data-count="{k}">{len(PUBS[k])}</b><span>{t}</span></a>' for k, t in stats)
    latest = PUBS['international_journal'][:4]
    lp = ''.join(f'<li class="emc-pub"><span class="emc-pub-no">{e(r["year"])}</span><div><span class="emc-pub-title">{e(r["title"])}</span><div class="emc-pub-meta">{e(r["authors"])}</div>{"<div class=\"emc-pub-meta emc-pub-venue\"><em>"+e(r["venue"])+"</em></div>" if r["venue"] else ""}</div></li>' for r in latest)
    nc = ''.join(f'<a class="omni-news-card" href="/news/{n["id"]}/" data-date="{n["date"]}"><span class="omni-news-img">{"<img src=\"" + e(n["thumb"]) + "\" alt=\"\" loading=\"lazy\">" if n.get("thumb") else PLACEHOLDER}</span><span class="omni-news-meta"><span>{my(n["date"])}</span><span class="omni-pill">{cat(n["title"])}</span></span><span class="omni-news-title">{e(n["title"])}</span><span class="omni-news-more">Read more →</span></a>' for n in NEWS[:3])
    body += sec(f'<div class="omni-section-head"><h2>Latest news</h2><a class="omni-more" href="/news/">All news →</a></div><div class="omni-news-cards">{nc}</div>', tone='soft')
    body += sec(f'''<div class="omni-section-head"><div><h2>Publications</h2><p>Research output of the lab since 2010.</p></div><a class="omni-more" href="/publications/">All publications →</a></div>
<div class="emc-stats">{sh}</div><ol class="emc-pub-list" id="home-pubs" style="margin-top:26px">{lp}</ol>''')
    body += sec(f'<div class="omni-join"><h3>Joining the lab</h3><p>{e(CFG["recruit_en"])}<br><a href="/contact/" style="white-space:nowrap">How to reach us</a>.</p></div>', size='tight')
    if CFG.get('banner_on', True):
        depts = ' / '.join(e(d) for d in CFG.get('recruit_depts', []))
        body = f'''<div class="emc-banner" id="emc-banner" role="dialog" aria-modal="true" aria-labelledby="emc-banner-title" hidden>
<div class="emc-banner-card">
<button type="button" class="emc-banner-x" data-close aria-label="닫기">×</button>
<h2 id="emc-banner-title">&lt; 신입생 모집 안내 &gt;</h2>
<p>{e(CFG['recruit_ko'])}</p>
<p class="emc-banner-depts">({depts})</p>
<p class="emc-banner-who">{e(CFG['recruit_role'])}: {e(CFG['recruit_person'])} · {mail_btn(CFG['recruit_email'], 'emc-copy emc-copy-inline')}</p>
<div class="emc-banner-foot"><button type="button" data-close="today">오늘 하루 보지 않기</button><button type="button" data-close>닫기</button></div>
</div></div>
''' + body
    page('', '', body, scripts='<script src="/assets/js/sheet-config.js"></script><script src="/assets/js/publications.js"></script><script src="/assets/js/posts.js"></script><script src="/assets/js/banner.js"></script>')

# ---------------------------------------------------------------- research
def fig_rows(figs, alt):
    """wide figures get a full row; the others share rows of equal-height cells"""
    def fig(f, cls=''):
        cap = f'<figcaption>{e(f["caption"])}</figcaption>' if f['caption'] else ''
        return f'<figure class="{cls}"><span class="emc-fig-img"><img src="{e(f["img"])}" alt="{e(f["caption"] or alt)}" width="{f.get("w", "")}" height="{f.get("h", "")}" loading="lazy"></span>{cap}</figure>'
    out, row = '', []
    def flush():
        nonlocal out, row
        if row: out += f'<div class="emc-figs emc-figs-{min(len(row), 3)}">' + ''.join(fig(f) for f in row) + '</div>'
        row = []
    for f in figs:
        if f.get('w') and f.get('h') and f['w'] / f['h'] >= 2.2:
            flush(); out += '<div class="emc-figs emc-figs-1">' + fig(f, 'emc-fig-wide') + '</div>'
        else:
            row.append(f)
            if len(row) == 3: flush()
    flush()
    return out

def build_research():
    themes = [r for r in RES if r['slug'] != 'overview']
    ov = next(r for r in RES if r['slug'] == 'overview')
    ovimg = next((f['img'] for s in ov['sections'] for f in s['figures']), '')
    rows = ''
    for i, r in enumerate(themes):
        fig = CFG['themes'][r['slug']].get('cover') or next((f['img'] for s in r['sections'] for f in s['figures'] if f['img']), '')
        meta = CFG['themes'][r['slug']]
        rows += f'''<div class="omni-row{' omni-flip' if i % 2 else ''}{' emc-row-wide' if meta.get('wide') else ''}"><div class="omni-media"><img src="{e(fig)}" alt="{e(r['title'])}" loading="lazy"></div>
<div><h3>{e(r['title'])}</h3><p>{e(meta['desc'])}</p><p class="omni-meta">Topics: {e(meta['topics'])}</p><p><a class="omni-more" href="/research/{r['slug']}/">Explore this theme →</a></p></div></div>'''
    body = intro('Research', 'Problems we work on', CFG['research_intro'])
    if ovimg:
        body += sec(f'<div class="omni-left"><h2 style="margin:0 0 20px">Overview of research field</h2></div><figure class="omni-group-photo"><img src="{e(ovimg)}" alt="Overview of the EMC Lab research field" style="background:#fff"></figure>')
    body += sec(f'<div class="omni-rows">{rows}</div>', size='page')
    lec = ''.join(f'<li><b>[{e(l["code"])}]</b> {e(l["title"])}</li>' for l in MISC['lectures'])
    cad = ''.join((f'<a href="{e(c["link"])}" target="_blank" rel="noopener">' if c['link'] else '<span>') + f'<img src="{e(c["img"])}" alt="CAD tool logo" loading="lazy">' + ('</a>' if c['link'] else '</span>') for c in MISC['cad'] if c['img'])
    body += sec(f'''<div class="omni-left"><h2 style="margin:0 0 24px">Lectures and tools</h2></div>
<div class="omni-card-grid"><div class="omni-soft-card"><span class="omni-label">Lectures</span><h4>Courses taught at KAIST</h4><ul style="margin:8px 0 0;padding-left:18px;text-align:left">{lec}</ul></div>
<div class="omni-soft-card"><span class="omni-label">CAD tools</span><h4>Simulation and measurement tools</h4><div class="emc-partners" style="margin-top:12px">{cad}</div></div></div>''', tone='soft')
    page('research', 'Research', body)
    for r in themes:
        meta = CFG['themes'][r['slug']]
        fig = CFG['themes'][r['slug']].get('cover') or next((f['img'] for s in r['sections'] for f in s['figures'] if f['img']), '')
        hero = f'''<div class="omni-theme-hero"><div class="omni-intro"><span class="omni-kicker">Research theme</span><h1>{e(r['title'])}</h1><p>{e(meta['desc'])}</p>
<div class="omni-crumbs"><a href="/research/">Research</a> / {e(r['title'])}</div></div><div class="omni-media"><img src="{e(fig)}" alt="{e(r['title'])}" style="width:100%;border-radius:12px;background:#fff;display:block"></div></div>'''
        topics = ''
        for s in r['sections']:
            figs = fig_rows([f for f in s['figures'] if f['img']], s['title'])
            topics += f'<div class="emc-topic"><h2>{e(s["title"])}</h2>{figs}{"".join("<p>"+e(t)+"</p>" for t in s["text"])}</div>'
        others = ''.join(f'<a class="omni-more" href="/research/{o["slug"]}/" style="margin-right:28px">{e(o["title"])} →</a>' for o in themes if o is not r)
        body = sec(hero, dark=True) + sec(f'<div style="text-align:left">{topics}</div>', size='page') + sec(f'<div class="omni-left"><h3 style="margin:0 0 12px">Other themes</h3>{others}</div>', tone='soft', size='tight')
        page(f'research/{r["slug"]}', r['title'], body, desc=meta['desc'])

# ---------------------------------------------------------------- people
def member_card(m, role, pending=False):
    photo = f'<img src="{e(m["photo"])}" alt="Portrait of {e(m["name"])}" loading="lazy">' if m.get('photo') else f'<span class="omni-initials">{initials(m["name"])}</span>'
    mail = mail_btn(m['email'], 'emc-copy emc-member-mail') if m.get('email') else ''
    research = m.get('research') or (['Currently being discussed'] if pending else [])
    # research interests: one bulleted line each
    area = '<span class="emc-member-area emc-bullets">' + ''.join(f'<span>{e(a)}</span>' for a in research) + '</span>' if research else ''
    # a note such as "Student Representative" goes on its own line so that it is never broken in the middle
    # (a Korean note is sized so that it fits the card on that one line)
    if m.get('degree') and m.get('note') and re.search('[가-힣]', m['note']): role_html = f'{e(m["degree"])}<span class="emc-role-note emc-role-ko">{e(m["note"])}</span>'
    elif m.get('degree') and m.get('note'): role_html = f'{e(m["degree"])}<span class="emc-role-note">{e(m["note"])}</span>'
    else: role_html = e(role)
    return f'<div class="omni-member emc-member"><span class="omni-member-photo">{photo}</span><span class="omni-member-name">{e(m["name"])}</span><span class="omni-member-role">{role_html}</span>{mail}{area}</div>'

def prof_block(v, photo, first=True):
    roles = ''.join(f'<li>{e(x)}</li>' for x in v.get('roles', []))
    cols = ''.join(f'<div class="emc-card"><span class="omni-label">{e(x["title"])}</span><ul>{"".join("<li>"+e(i)+"</li>" for i in x["items"])}</ul></div>' for x in v.get('sections', []))
    contact = ' · '.join(mailify(c) for c in v.get('contact', []))
    img = f'<img src="{e(photo)}" alt="Portrait of {e(v["name"])}">' if photo else ''
    return f'''<div class="emc-prof" style="margin-top:{'0' if first else '56px'}">{img}<div><h2>{e(v['name'])}</h2>{'<p class="omni-meta" style="margin:0">'+contact+'</p>' if contact else ''}<ul>{roles}</ul></div></div>
{'<div class="emc-cols">'+cols+'</div>' if cols else ''}'''

def build_people():
    head = lambda t: f'<div class="omni-left"><h2 style="margin:0 0 28px">{t}</h2></div>'
    groups = collections.OrderedDict()
    for m in PEOPLE['members']: groups.setdefault(m['group'], []).append(m)
    def cards(g):
        pending = g in ('Ph.D. Candidates', 'M.S. Candidates')
        return '<div class="omni-members emc-compact">' + ''.join(member_card(m, ' · '.join(x for x in [m.get('degree'), m.get('note')] if x) or g.rstrip('s'), pending) for m in groups.get(g, [])) + '</div>'
    al = ''
    secs = collections.OrderedDict()
    for a in PEOPLE['alumni']: secs.setdefault(a['section'], []).append(a)
    for s_, items in secs.items():
        rows = ''
        for a in items:
            av = f'<img src="{e(a["photo"])}" alt="" loading="lazy">' if a.get('photo') else f'<span class="omni-initials">{initials(a["name"])}</span>'
            rows += f'<div class="omni-person"><span class="omni-avatar">{av}</span><span><span class="omni-person-name">{e(a["name"])}</span><span class="omni-person-role">{e(a["degree"])}{" · "+e(a["year"]) if a["year"] else ""}</span><span class="omni-person-role">{e(a["position"])}</span></span></div>'
        al += f'<div class="omni-left"><h3 style="margin:{"0" if not al else "44px"} 0 20px">{e(s_)}</h3></div><div class="omni-alumni">{rows}</div>'
    vp = PEOPLE.get('visiting_professors') or []
    vhtml = ''.join(prof_block(v, v.get('photo'), i == 0) for i, v in enumerate(vp)) or '<p class="omni-meta">To be updated.</p>'
    tabs = [('professor', 'Professor', prof_block(PEOPLE['professor'], CFG['professor_photo'])),
            ('visiting-professor', 'Invited Professor', vhtml),
            ('phd', 'Ph.D. Candidates', cards('Ph.D. Candidates')),
            ('ms', 'M.S. Candidates', cards('M.S. Candidates')),
            ('researchers', 'Researchers', cards('Researchers')),
            ('staff', 'Staff', cards('Staff')),
            ('alumni', 'Alumni', al)]
    nav_order = ['professor', 'visiting-professor', 'phd', 'ms', 'alumni', 'researchers', 'staff']
    titles = {i: t for i, t, _ in tabs}
    motto = ''.join(f'<span><b>{w[0]}</b>{e(w[1:])}</span>' for w in ('Exceptional Minds.', 'Mutual Growth.', 'Collective Excellence.'))
    body = sec('<div class="omni-intro"><span class="omni-kicker">KAIST EMC Laboratory</span><h1>Team EMC</h1>'
               f'<div class="emc-motto">{motto}</div>'
               '<p>Meet the people who drive our research and shape our future.</p></div>', dark=True)
    nav = ''.join(f'<a href="#{i}">{titles[i]}</a>' for i in nav_order)
    body += f'<div class="emc-ptabs-wrap" id="emc-ptabs"><nav class="emc-ptabs" aria-label="People sections">{nav}</nav></div>\n'
    for k, (i, t, html_) in enumerate(tabs):
        body += f'<div id="{i}" class="emc-anchor"></div>' + sec(head(t) + html_, tone='soft' if k % 2 else '')
    page('people', 'People', body)

# ---------------------------------------------------------------- publications (rendered in the browser from Google Sheets)
def build_publications():
    body = intro('Publications', 'Journals, conferences and registered patents', 'Newest first. Pick a category, jump to a year or search by title, author or venue.')
    body += sec('''<div class="emc-tabs" role="tablist" id="pub-tabs"></div>
<div class="omni-pub-toolbar"><div class="search-box omni-search"><input type="text" class="search-input" id="pub-search" placeholder="Search title, author or venue" aria-label="Search publications"></div></div>
<div class="omni-pub-layout"><div class="omni-year-nav" role="navigation" aria-label="Jump to year" id="pub-years"><span class="omni-label">Year</span></div><div id="pub-list"><p class="emc-empty">Loading publications…</p></div></div>
<noscript><p>Publications are listed in <a href="/data/publications.json">data/publications.json</a>.</p></noscript>''')
    page('publications', 'Publications', body, scripts='<script src="/assets/js/sheet-config.js"></script><script src="/assets/js/publications.js"></script>')

# ---------------------------------------------------------------- projects
def build_projects():
    def lst(items, i): return f'<ol class="emc-proj" id="{i}">' + ''.join(f'<li><span><b>{e(p["title"])}</b><br><span class="sp">{e(p["sponsor"])}</span></span><span class="pd">{e(p["start"])} ~ {e(p["end"])}</span></li>' for p in items) + '</ol>'
    # On-going list: projects whose start date is still in the future are held back
    # (same rule as assets/js/projects.js); the daily rebuild lets them appear on their start date.
    today = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(hours=9)).strftime('%Y.%m.%d')
    ongoing = [p for p in PROJ['ongoing'] if not re.match(r'^\d{4}\.\d{2}\.\d{2}$', p['start']) or p['start'] <= today]
    body = intro('Projects', 'Funded research projects', 'On-going and finished projects with industry and government partners.')
    body += sec(f'<div class="omni-left"><h2 style="margin:0 0 16px">On-going projects <small class="emc-count" id="proj-ongoing-n">{len(ongoing)}</small></h2></div>{lst(ongoing, "proj-ongoing")}')
    body += sec(f'<details class="emc-fold"><summary><h2>Finished projects <small class="emc-count" id="proj-finished-n">{len(PROJ["finished"])}</small></h2><span class="emc-fold-hint" aria-hidden="true"></span></summary>{lst(PROJ["finished"], "proj-finished")}</details>', tone='soft')
    def partner(p):
        inner = f'<img src="{e(p["img"])}" alt="{e(p.get("name") or "Partner logo")}" loading="lazy">' if p.get('img') else f'<b class="emc-partner-name">{e(p["name"])}</b>'
        return (f'<a href="{e(p["link"])}" target="_blank" rel="noopener" title="{e(p.get("name", ""))}">' if p.get('link') else '<span>') + inner + ('</a>' if p.get('link') else '</span>')
    pl = ''.join(partner(p) for p in MISC['partners'] if p.get('img') or p.get('name'))
    body += sec(f'<div class="omni-left"><h2 style="margin:0 0 20px">Research alliance</h2></div><div class="emc-partners">{pl}</div>')
    page('projects', 'Projects', body, scripts='<script src="/assets/js/sheet-config.js"></script><script src="/assets/js/projects.js"></script>')

# ---------------------------------------------------------------- news
PLACEHOLDER = '<span class="emc-ph"><img src="/assets/img/emc-logo.png" alt=""></span>'

def build_news():
    body = intro('News', 'News & notice', 'Awards, papers, people and lab life, newest first.')
    def render(items, label):
        lis = ''
        for n in items:
            th = f'<img src="{e(n["thumb"])}" alt="" loading="lazy">' if n.get('thumb') else PLACEHOLDER
            d = md(n['date']) if label.isdigit() else f'{md(n["date"])}, {n["date"][:4]}'
            lis += f'<li data-date="{n["date"]}"><span class="omni-news-date">{d}</span><a class="omni-news-thumb" href="/news/{n["id"]}/" tabindex="-1" aria-hidden="true">{th}</a><span class="omni-news-text"><span class="omni-pill">{cat(n["title"])}</span><a class="omni-news-title" href="/news/{n["id"]}/">{e(n["title"])}</a></span></li>'
        return f'<ol class="omni-news-list">{lis}</ol>'
    body += sec(f'<div data-posts="news">{year_layout(NEWS, render, 2021)}</div>' + WRITE)
    page('news', 'News', body, scripts=POST_JS)
    dyn_post('news', 'News')
    post_pages(NEWS, 'news', 'News', 'News')

def build_gallery():
    body = intro('Gallery', 'Lab life in pictures', 'Conferences, defenses, workshops and lab events since 2014.')
    def render(items, label):
        cards = ''.join(f'<a href="/gallery/{g["id"]}/" data-date="{g["date"]}"><span class="th">{"<img src=\""+e(g["thumb"])+"\" alt=\"\" loading=\"lazy\">" if g.get("thumb") else PLACEHOLDER}</span><span class="dt">{e(g["date"])} · {len(g["images"])} photos</span><span class="tt">{e(g["title"])}</span></a>' for g in items)
        return f'<div class="emc-gal">{cards}</div>'
    body += sec(WRITE.replace('emc-write-row', 'emc-write-row emc-write-top') + f'<div data-posts="gallery">{year_layout(GAL, render, 2021)}</div>')
    page('gallery', 'Gallery', body, scripts=POST_JS)
    dyn_post('gallery', 'Gallery')
    post_pages(GAL, 'gallery', 'Gallery', 'Gallery')

def build_contact():
    P = PEOPLE['professor']
    depts = ' / '.join(e(d) for d in CFG.get('recruit_depts', []))
    rows = [
        ('Address', f'<strong>KAIST EMC Lab</strong><br>{e(CFG["address_line1"])}<br>{e(CFG["address_line2"])}<br><a class="omni-link" href="https://www.google.com/maps/search/?api=1&query=%ED%95%9C%EA%B5%AD%EA%B3%BC%ED%95%99%EA%B8%B0%EC%88%A0%EC%9B%90+%ED%95%99%EB%B6%80%EB%8F%99&query_place_id=ChIJtQDVXuZJZTURyUUvE-svt6Q" target="_blank" rel="noopener">Open in Google Maps ↗</a>'),
        ('Professor', f'<strong>{e(P["name"])}</strong><br>' + '<br>'.join(mailify(c) for c in P['contact'])),
        ('Prospective students<br>신입생 모집', f'{e(CFG["recruit_ko"])}<br><span class="emc-dim">({depts})</span><br><strong>{e(CFG["recruit_role"])}: {e(CFG["recruit_person"])}</strong> · {mail_btn(CFG["recruit_email"], "emc-copy emc-copy-inline")}'),
    ]
    dl = ''.join(f'<div class="emc-contact-row"><dt>{k}</dt><dd>{v}</dd></div>' for k, v in rows)
    body = intro('Contact', 'Get in touch', 'We are at the Cho Chun Shik Graduate School of Mobility, KAIST Munji Campus, Daejeon.')
    body += sec(f'''<div class="emc-contact"><dl class="emc-contact-list">{dl}</dl>
<div class="emc-map"><iframe title="Map: KAIST Munji Campus, Faculty Wing (한국과학기술원 학부동)" src="https://maps.google.com/maps?q=%ED%95%9C%EA%B5%AD%EA%B3%BC%ED%95%99%EA%B8%B0%EC%88%A0%EC%9B%90+%ED%95%99%EB%B6%80%EB%8F%99&t=m&z=17&ie=UTF8&iwloc=&output=embed" loading="lazy" referrerpolicy="no-referrer-when-downgrade" allowfullscreen></iframe></div></div>''', size='page')
    page('contact', 'Contact', body)

if __name__ == '__main__':
    build_home(); build_research(); build_people(); build_publications(); build_projects(); build_news(); build_gallery(); build_contact()
    page('404.html', 'Page not found', intro('404', 'Page not found', 'The page you are looking for does not exist.') + sec(button('/', 'Back to home')))
    print('built')
