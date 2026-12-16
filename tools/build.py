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
    partners = ''.join(f'<a href="{e(p["link"])}" target="_blank" rel="noopener"><img src="{e(p["img"])}" alt="Partner logo" loading="lazy"></a>' for p in MISC['partners'] if p.get('img') and p.get('link'))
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
<link rel="icon" type="image/png" href="/assets/img/favicon.png">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Nunito+Sans:ital,wght@0,400;0,600;0,700;1,400&family=Raleway:wght@400;600;700&family=Noto+Sans+KR:wght@400;500;700&family=Roboto+Mono:wght@400;600&display=swap" rel="stylesheet">
<link href="/assets/css/base.css" rel="stylesheet">
<link href="/assets/css/emc.css" rel="stylesheet">
<script src="/assets/js/dark-mode.js"></script>
</head>
<body>
<header class="omni-header" data-dark="true">
  <div class="omni-brand">
    <a href="/" class="omni-home" aria-label="KAIST EMC Lab home">
      <img class="emc-logo-img" src="/assets/img/emc-logo-white.png" alt="EMC" width="1108" height="354">
      <span class="omni-lab-name">Electromagnetic<br>Compatibility Lab<br>KAIST</span>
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
        <span class="omni-footer-heading">Lab</span>
        <a href="/research/">Research</a>
        <a href="/publications/">Publications</a>
        <a href="/projects/">Projects</a>
        <a href="/gallery/">Gallery</a>
      </div>
      <div>
        <span class="omni-footer-heading">Elsewhere</span>
        <a href="https://www.kaist.ac.kr">KAIST</a>
        <a href="https://gt.kaist.ac.kr">Cho Chun Shik Graduate School of Mobility</a>
        <a href="https://github.com/kaist-emc-lab">GitHub</a>
      </div>
    </div>
    <div class="omni-footer-bottom">
      <span>&copy; {YEAR} KAIST EMC Lab</span>
      <span class="omni-footer-small">
        <input type="checkbox" class="dark-toggle" aria-label="toggle dark mode" oninput="onDarkToggleChange(event)">
      </span>
    </div>
  </div>
</footer>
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
    return sec(f'<div class="omni-intro"><span class="omni-kicker">{e(kicker)}</span><h1>{e(h1)}</h1>{"<p>"+e(p)+"</p>" if p else ""}{c}</div>', dark=True)

def button(link, text, style=''):
    return f'<div class="button-wrapper"><a class="button" href="{link}" data-style="{style}"><span>{e(text)}</span></a></div>'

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
        paras = ''.join(f'<p>{e(t)}</p>' for t in p['paragraphs'])
        links = ''.join(f'<p><a href="{e(l["href"])}" target="_blank" rel="noopener">{e(l["text"] or l["href"])}</a></p>' for l in p.get('links', []))
        imgs = ''.join(f'<a href="{e(im["img"])}" target="_blank" rel="noopener"><img src="{e(im["img"])}" alt="{e(p["title"])}" loading="lazy"></a>' for im in p['images'])
        prev = items[i+1] if i+1 < len(items) else None; nxt = items[i-1] if i > 0 else None
        navh = '<div class="post-nav"><span>' + (f'Previous post<br><a href="/{base}/{prev["id"]}/">{e(prev["title"])}</a>' if prev else '') + '</span><span>' + (f'Next post<br><a href="/{base}/{nxt["id"]}/">{e(nxt["title"])}</a>' if nxt else '') + '</span></div>'
        body = intro(f'{kicker} · {p["date"]}', p['title'], crumbs=f'<a href="/{base}/">{back}</a> / {e(p["date"])}')
        body += sec(f'<div class="emc-post">{paras}{links}{"<div class=\"emc-post-imgs\">"+imgs+"</div>" if imgs else ""}</div>', size='page')
        body += sec(navh, size='page')
        page(f'{base}/{p["id"]}', p['title'], body, desc=' '.join(p['paragraphs'])[:160])

# ---------------------------------------------------------------- home
def build_home():
    themes = [r for r in RES if r['slug'] != 'overview']
    cards = ''
    for r in themes:
        fig = next((f['img'] for s in r['sections'] for f in s['figures'] if f['img']), '')
        meta = CFG['themes'][r['slug']]
        cards += f'''<a class="omni-theme-card" href="/research/{r['slug']}/"><img src="{e(fig)}" alt="{e(r['title'])}" loading="lazy">
<span class="omni-theme-card-text"><span class="omni-theme-card-title">{e(r['title'])}</span><span class="omni-theme-card-desc">{e(meta['desc'])}</span><span class="omni-theme-card-methods">{e(meta['topics'])}</span></span></a>'''
    hero = f'''<div class="omni-hero"><div class="omni-hero-text">
<span class="omni-kicker">Cho Chun Shik Graduate School of Mobility · KAIST</span>
<h1>{e(CFG['headline'])}</h1><p>{e(CFG['subhead'])}</p>
<div class="omni-actions">{button('/research/', 'Explore our research')}{button('/publications/', 'Browse publications', 'bare')}</div></div>
<div class="emc-hero-img"><img src="{e(CFG['hero_image'])}" alt="KAIST EMC Lab"></div></div>'''
    body = sec(hero, dark=True)
    body += sec(f'''<div class="omni-section-head"><div><h2>Research themes</h2><p>Three connected areas, from electromagnetic compatibility of electronic systems to high-speed packaging and wireless power.</p></div><a class="omni-more" href="/research/">All research →</a></div>
<div class="omni-theme-cards emc-three">{cards}</div>''', dark=True)
    stats = [('international_journal', 'International journal papers'), ('international_conference', 'International conference papers'),
             ('domestic_journal', 'Domestic journal papers'), ('domestic_conference', 'Domestic conference papers'), ('patent', 'Patents')]
    sh = ''.join(f'<a class="emc-stat" href="/publications/#{k}"><b data-count="{k}">{len(PUBS[k])}</b><span>{t}</span></a>' for k, t in stats)
    latest = PUBS['international_journal'][:4]
    lp = ''.join(f'<li class="emc-pub"><span class="emc-pub-no">{e(r["year"])}</span><div><span class="emc-pub-title">{e(r["title"])}</span><div class="emc-pub-meta">{e(r["authors"])}{" · <em>"+e(r["venue"])+"</em>" if r["venue"] else ""}</div></div></li>' for r in latest)
    body += sec(f'''<div class="omni-section-head"><div><h2>Publications</h2><p>Research output of the lab since 2010.</p></div><a class="omni-more" href="/publications/">All publications →</a></div>
<div class="emc-stats">{sh}</div><ol class="emc-pub-list" id="home-pubs" style="margin-top:26px">{lp}</ol>''')
    nc = ''.join(f'<a class="omni-news-card" href="/news/{n["id"]}/"><span class="omni-news-meta"><span>{my(n["date"])}</span><span class="omni-pill">{cat(n["title"])}</span></span><span class="omni-news-title">{e(n["title"])}</span><span class="omni-news-more">Read more →</span></a>' for n in NEWS[:3])
    body += sec(f'<div class="omni-section-head"><h2>Latest news</h2><a class="omni-more" href="/news/">All news →</a></div><div class="omni-news-cards">{nc}</div>', tone='soft')
    body += sec(f'<div class="omni-join"><h3>Joining the lab</h3><p>{e(CFG["recruit_en"])} <a href="/contact/">How to reach us</a>.</p></div>', size='tight')
    if CFG.get('banner_on', True):
        chips = ''.join(f'<li>{e(d)}</li>' for d in CFG.get('recruit_depts', []))
        mail = e(CFG['recruit_email'])
        body = f'''<div class="emc-banner" id="emc-banner" role="dialog" aria-modal="true" aria-labelledby="emc-banner-title" hidden>
<div class="emc-banner-card">
<button type="button" class="emc-banner-x" data-close aria-label="닫기">×</button>
<div class="emc-banner-top">
<svg class="emc-banner-wave" viewBox="0 0 600 200" preserveAspectRatio="none" aria-hidden="true"><path d="M0 120 C60 20 110 20 160 110 S270 200 320 110 S430 20 480 110 S560 180 600 120"/><path d="M0 140 C70 60 120 60 170 130 S280 200 330 130 S440 60 490 130 S570 180 600 150"/><path d="M0 100 C50 0 100 0 150 90 S260 190 310 90 S420 0 470 90 S550 170 600 90"/></svg>
<img src="/assets/img/emc-logo-white.png" alt="EMC" class="emc-banner-logo">
<span class="emc-banner-badge"><i></i>상시 모집 · Now recruiting</span>
<h2 id="emc-banner-title">신입생 모집 안내</h2>
<p>KAIST EMC Lab에서 함께 연구할 석·박사과정 신입생을 찾습니다.</p>
</div>
<div class="emc-banner-body">
<p>{e(CFG['recruit_ko'])}</p>
<span class="emc-banner-label">지원 가능 학과</span><ul class="emc-banner-chips">{chips}</ul>
<a class="emc-banner-contact" href="mailto:{mail}">
<span class="emc-banner-ico" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 6.5h18v11H3z M3 7l9 6.5L21 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/></svg></span>
<span><small>{e(CFG['recruit_role'])}</small><b>{e(CFG['recruit_person'])}</b><em>{mail.replace('@', '&#64;')}</em></span>
<span class="emc-banner-go" aria-hidden="true">→</span></a>
</div>
<div class="emc-banner-foot"><button type="button" data-close="today">오늘 하루 보지 않기</button><button type="button" data-close>닫기</button></div>
</div></div>
''' + body
    page('', '', body, scripts='<script src="/assets/js/sheet-config.js"></script><script src="/assets/js/publications.js"></script><script src="/assets/js/banner.js"></script>')

# ---------------------------------------------------------------- research
def build_research():
    themes = [r for r in RES if r['slug'] != 'overview']
    ov = next(r for r in RES if r['slug'] == 'overview')
    ovimg = next((f['img'] for s in ov['sections'] for f in s['figures']), '')
    rows = ''
    for i, r in enumerate(themes):
        fig = next((f['img'] for s in r['sections'] for f in s['figures'] if f['img']), '')
        meta = CFG['themes'][r['slug']]
        rows += f'''<div class="omni-row{' omni-flip' if i % 2 else ''}"><div class="omni-media"><img src="{e(fig)}" alt="{e(r['title'])}" loading="lazy"></div>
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
        fig = next((f['img'] for s in r['sections'] for f in s['figures'] if f['img']), '')
        hero = f'''<div class="omni-theme-hero"><div class="omni-intro"><span class="omni-kicker">Research theme</span><h1>{e(r['title'])}</h1><p>{e(meta['desc'])}</p>
<div class="omni-crumbs"><a href="/research/">Research</a> / {e(r['title'])}</div></div><div class="omni-media"><img src="{e(fig)}" alt="{e(r['title'])}" style="width:100%;border-radius:12px;background:#fff;display:block"></div></div>'''
        topics = ''
        for s in r['sections']:
            figs = ''.join(f'<figure><img src="{e(f["img"])}" alt="{e(f["caption"] or s["title"])}" loading="lazy">{"<figcaption>"+e(f["caption"])+"</figcaption>" if f["caption"] else ""}</figure>' for f in s['figures'] if f['img'])
            topics += f'<div class="emc-topic"><h2>{e(s["title"])}</h2>{"<div class=\"emc-figs\">"+figs+"</div>" if figs else ""}{"".join("<p>"+e(t)+"</p>" for t in s["text"])}</div>'
        others = ''.join(f'<a class="omni-more" href="/research/{o["slug"]}/" style="margin-right:28px">{e(o["title"])} →</a>' for o in themes if o is not r)
        body = sec(hero, dark=True) + sec(f'<div style="text-align:left">{topics}</div>', size='page') + sec(f'<div class="omni-left"><h3 style="margin:0 0 12px">Other themes</h3>{others}</div>', tone='soft', size='tight')
        page(f'research/{r["slug"]}', r['title'], body, desc=meta['desc'])

# ---------------------------------------------------------------- people
def member_card(m, role):
    photo = f'<img src="{e(m["photo"])}" alt="Portrait of {e(m["name"])}" loading="lazy">' if m.get('photo') else f'<span class="omni-initials">{initials(m["name"])}</span>'
    mail = f'<span class="emc-member-mail">{e(m["email"]).replace("@", "&#64;")}</span>' if m.get('email') else ''
    area = f'<span class="emc-member-area">{"<br>".join(e(a) for a in m["research"])}</span>' if m.get('research') else ''
    return f'<div class="omni-member emc-member"><span class="omni-member-photo">{photo}</span><span class="omni-member-name">{e(m["name"])}</span><span class="omni-member-role">{e(role)}</span>{mail}{area}</div>'

def build_people():
    P = PEOPLE['professor']
    roles = ''.join(f'<li>{e(x)}</li>' for x in P['roles'])
    cols = ''.join(f'<div class="emc-card"><span class="omni-label">{e(s["title"])}</span><ul>{"".join("<li>"+e(i)+"</li>" for i in s["items"])}</ul></div>' for s in P['sections'])
    contact = ' · '.join(e(c).replace('@', '&#64;') for c in P['contact'])
    body = intro('People', 'The team', CFG['people_intro'])
    body += sec(f'''<div class="omni-left"><h2 style="margin:0 0 28px">Professor</h2></div>
<div class="emc-prof"><img src="{e(CFG['professor_photo'])}" alt="Portrait of {e(P['name'])}"><div><h2>{e(P['name'])}</h2><p class="omni-meta" style="margin:0">{contact}</p><ul>{roles}</ul></div></div>
<div class="emc-cols">{cols}</div>''')
    vp = PEOPLE.get('visiting_professors') or []
    if vp:
        blocks = ''
        for v in vp:
            vroles = ''.join(f'<li>{e(x)}</li>' for x in v.get('roles', []))
            vcols = ''.join(f'<div class="emc-card"><span class="omni-label">{e(x["title"])}</span><ul>{"".join("<li>"+e(i)+"</li>" for i in x["items"])}</ul></div>' for x in v.get('sections', []))
            vcontact = ' · '.join(e(c).replace('@', '&#64;') for c in v.get('contact', []))
            vphoto = f'<img src="{e(v["photo"])}" alt="Portrait of {e(v["name"])}">' if v.get('photo') else ''
            blocks += f'''<div class="emc-prof" style="margin-top:{'0' if not blocks else '56px'}">{vphoto}<div><h2>{e(v['name'])}</h2>{'<p class="omni-meta" style="margin:0">'+vcontact+'</p>' if vcontact else ''}<ul>{vroles}</ul></div></div>
{'<div class="emc-cols">'+vcols+'</div>' if vcols else ''}'''
        body += sec(f'<div class="omni-left"><h2 style="margin:0 0 28px">Visiting Professor</h2></div>{blocks}', tone='soft')
    else:
        body += sec('<div class="omni-left"><h2 style="margin:0 0 12px">Visiting Professor</h2><p class="omni-meta">To be updated.</p></div>', size='tight')
    groups = collections.OrderedDict()
    for m in PEOPLE['members']: groups.setdefault(m['group'], []).append(m)
    inner = ''
    for g, ms in groups.items():
        cards = ''.join(member_card(m, ' · '.join(x for x in [m.get('degree'), m.get('note')] if x) or g.rstrip('s')) for m in ms)
        inner += f'<div class="omni-left"><h2 style="margin:{"0" if not inner else "64px"} 0 28px">{e(g)}</h2></div><div class="omni-members emc-compact">{cards}</div>'
    body += sec(inner)
    al = ''
    secs = collections.OrderedDict()
    for a in PEOPLE['alumni']: secs.setdefault(a['section'], []).append(a)
    for s, items in secs.items():
        rows = ''
        for a in items:
            av = f'<img src="{e(a["photo"])}" alt="" loading="lazy">' if a.get('photo') else f'<span class="omni-initials">{initials(a["name"])}</span>'
            rows += f'<div class="omni-person"><span class="omni-avatar">{av}</span><span><span class="omni-person-name">{e(a["name"])}</span><span class="omni-person-role">{e(a["degree"])}{" · "+e(a["year"]) if a["year"] else ""}</span><span class="omni-person-role">{e(a["position"])}</span></span></div>'
        al += f'<div class="omni-left"><h3 style="margin:{"0" if not al else "44px"} 0 20px">{e(s)}</h3></div><div class="omni-alumni">{rows}</div>'
    body += sec(f'<div class="omni-left"><h2 style="margin:0 0 28px">Alumni</h2></div>{al}', tone='soft')
    page('people', 'People', body)

# ---------------------------------------------------------------- publications (rendered in the browser from Google Sheets)
def build_publications():
    body = intro('Publications', 'Journals, conferences and patents', 'Newest first. Pick a category, jump to a year or search by title, author or venue.')
    body += sec('''<div class="emc-tabs" role="tablist" id="pub-tabs"></div>
<div class="omni-pub-toolbar"><div class="search-box omni-search"><input type="text" class="search-input" id="pub-search" placeholder="Search title, author or venue" aria-label="Search publications"></div></div>
<p class="emc-src" id="pub-source"></p>
<div class="omni-pub-layout"><div class="omni-year-nav" role="navigation" aria-label="Jump to year" id="pub-years"><span class="omni-label">Year</span></div><div id="pub-list"><p class="emc-empty">Loading publications…</p></div></div>
<noscript><p>Publications are listed in <a href="/data/publications.json">data/publications.json</a>.</p></noscript>''')
    page('publications', 'Publications', body, scripts='<script src="/assets/js/sheet-config.js"></script><script src="/assets/js/publications.js"></script>')

# ---------------------------------------------------------------- projects
def build_projects():
    def lst(items): return '<ol class="emc-proj">' + ''.join(f'<li><span><b>{e(p["title"])}</b><br><span class="sp">{e(p["sponsor"])}</span></span><span class="pd">{e(p["period"])}</span></li>' for p in items) + '</ol>'
    body = intro('Projects', 'Funded research projects', f'{len(PROJ["ongoing"])} on-going and {len(PROJ["finished"])} finished projects with industry and government partners.')
    body += sec(f'<div class="omni-left"><h2 style="margin:0 0 16px">On-going projects</h2></div>{lst(PROJ["ongoing"])}')
    body += sec(f'<div class="omni-left"><h2 style="margin:0 0 16px">Finished projects</h2></div>{lst(PROJ["finished"])}', tone='soft')
    pl = ''.join((f'<a href="{e(p["link"])}" target="_blank" rel="noopener">' if p['link'] else '<span>') + f'<img src="{e(p["img"])}" alt="Partner logo" loading="lazy">' + ('</a>' if p['link'] else '</span>') for p in MISC['partners'] if p['img'])
    body += sec(f'<div class="omni-left"><h2 style="margin:0 0 20px">Research alliance</h2></div><div class="emc-partners">{pl}</div>')
    page('projects', 'Projects', body)

# ---------------------------------------------------------------- news
def build_news():
    body = intro('News', 'News & notice', 'Awards, papers, people and lab life, newest first.')
    years = collections.OrderedDict()
    for n in NEWS: years.setdefault(n['date'][:4], []).append(n)
    inner = ''; recent = 3; ys = list(years)
    for i, (y, items) in enumerate(years.items()):
        if i == recent: inner += f'<details class="omni-earlier"><summary>Show earlier news ({ys[-1]}–{ys[recent]}) ↓</summary>'
        lis = ''
        for n in items:
            th = f'<img src="{e(n["thumb"])}" alt="" loading="lazy">' if n.get('thumb') else ''
            lis += f'<li><span class="omni-news-date">{md(n["date"])}</span><a class="omni-news-thumb" href="/news/{n["id"]}/" tabindex="-1" aria-hidden="true">{th}</a><span class="omni-news-text"><span class="omni-pill">{cat(n["title"])}</span><a class="omni-news-title" href="/news/{n["id"]}/">{e(n["title"])}</a></span></li>'
        inner += f'<h2 class="omni-year">{y}</h2><ol class="omni-news-list">{lis}</ol>'
    if len(ys) > recent: inner += '</details>'
    body += sec(inner)
    page('news', 'News', body)
    post_pages(NEWS, 'news', 'News', 'News')

def build_gallery():
    body = intro('Gallery', 'Lab life in pictures', 'Conferences, defenses, workshops and lab events since 2014.')
    years = collections.OrderedDict()
    for g in GAL: years.setdefault(g['date'][:4], []).append(g)
    inner = ''; recent = 2; ys = list(years)
    for i, (y, items) in enumerate(years.items()):
        cards = ''.join(f'<a href="/gallery/{g["id"]}/"><span class="th">{"<img src=\""+e(g["thumb"])+"\" alt=\"\" loading=\"lazy\">" if g.get("thumb") else ""}</span><span class="dt">{e(g["date"])} · {len(g["images"])} photos</span><span class="tt">{e(g["title"])}</span></a>' for g in items)
        blk = f'<div class="emc-gal">{cards}</div>'
        if i < recent: inner += f'<h2 class="omni-year">{y}</h2>{blk}'
        else: inner += f'<details class="omni-earlier" style="margin-top:28px"><summary>{y} ({len(items)}) ↓</summary>{blk}</details>'
    body += sec(inner)
    page('gallery', 'Gallery', body)
    post_pages(GAL, 'gallery', 'Gallery', 'Gallery')

def build_contact():
    body = intro('Contact', 'Get in touch', 'We are at the Cho Chun Shik Graduate School of Mobility, KAIST Munji Campus, Daejeon.')
    body += sec(f'''<div class="omni-contact"><div class="omni-contact-cards">
<div class="omni-aside-card"><span class="omni-label">Address</span><address class="omni-address">KAIST EMC Lab<br>{e(CFG['address_line1'])}<br>{e(CFG['address_line2'])}</address></div>
<div class="omni-aside-card"><span class="omni-label">Professor</span><p>{e(PEOPLE['professor']['name'])}<br>{'<br>'.join(e(c).replace('@','&#64;') for c in PEOPLE['professor']['contact'])}</p></div>
<div class="omni-aside-card"><span class="omni-label">Prospective students · 신입생 모집 안내</span><p>{e(CFG['recruit_ko'])}</p><p>{e(CFG['recruit_contact']).replace('@','&#64;')}</p></div>
</div><div class="omni-contact-map"><h3>Getting here</h3><p>{e(CFG['address_line1'])}, {e(CFG['address_line2'])}</p>
<a class="omni-link" href="https://www.google.com/maps/search/?api=1&query=KAIST+Munji+Campus" target="_blank" rel="noopener">Open in Maps ↗</a></div></div>''', size='page')
    page('contact', 'Contact', body)

if __name__ == '__main__':
    build_home(); build_research(); build_people(); build_publications(); build_projects(); build_news(); build_gallery(); build_contact()
    page('404.html', 'Page not found', intro('404', 'Page not found', 'The page you are looking for does not exist.') + sec(button('/', 'Back to home')))
    print('built')
