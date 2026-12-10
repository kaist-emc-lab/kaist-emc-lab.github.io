const page = document.body.dataset.page;
const main = document.querySelector('#main');
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeUrl = value => { if (typeof value !== 'string' || !value.trim()) return ''; try { const u = new URL(value, location.href); return ['http:', 'https:'].includes(u.protocol) ? esc(u.href) : ''; } catch { return ''; } };
const arrow = '<span aria-hidden="true">↗</span>';
const intro = (label, title, text) => `<section class="page-hero"><div class="wrap"><div class="breadcrumb"><a href="index.html">HOME</a><span>/</span>${esc(label.toUpperCase())}</div><div class="page-heading"><p class="eyebrow blue">${esc(label)}</p><h1>${title}</h1><p>${text}</p></div></div></section>`;
const empty = text => `<div class="empty"><span class="empty-symbol">+</span><p>${text}</p></div>`;
const fields = [
 ['01','Electromagnetic<br>Compatibility','EMC','Understanding and managing electromagnetic interactions across electronic systems.'],
 ['02','Signal<br>Integrity','SI','Exploring signal behavior and reliability in high-speed interconnects.'],
 ['03','Power<br>Integrity','PI','Examining power delivery and noise in complex electronic systems.'],
 ['04','Advanced Semiconductor<br>Packaging','PACKAGING','Investigating electromagnetic challenges in advanced packaging.'],
 ['05','Wireless<br>Power Transfer','WPT','Exploring wireless energy transfer and its electromagnetic characteristics.']
];
const researchRows = () => fields.map(([n,title,tag,desc]) => `<a class="research-row" href="research.html#field-${n}"><span class="card-visual visual-${n}" aria-hidden="true"><i></i><b></b><em></em></span><span class="row-number">RESEARCH TOPIC / ${n}</span><h3>${title}</h3><p>${desc}</p><span class="row-arrow"><span>EXPLORE RESEARCH</span> ↗</span></a>`).join('');
const sectionHead = (label,title,link,href) => `<div class="section-head"><div><p class="eyebrow blue">${label}</p><h2>${title}</h2></div>${link ? `<a class="text-link" href="${href}">${link} ${arrow}</a>` : ''}</div>`;
const newsItem = item => `<article class="news-item"><div class="news-meta"><span>${esc(item.category || 'NEWS')}</span><time>${esc(item.date || '')}</time></div><h3>${esc(item.title)}</h3><p>${esc(item.summary || '')}</p>${safeUrl(item.url) ? `<a class="text-link" href="${safeUrl(item.url)}" target="_blank" rel="noopener noreferrer">Read more ${arrow}</a>` : ''}</article>`;
async function getData(name) { try { const response = await fetch(`data/${name}.json`); if (!response.ok) throw Error(response.status); const data = await response.json(); if (!Array.isArray(data)) throw Error('Invalid data'); return data; } catch (e) { console.error(`Could not load ${name}:`, e); return null; } }
const unavailable = () => empty('Content could not be loaded. Please check the data file and use a local web server.');
async function render() {
 if (page === 'index') {
  main.innerHTML = `<section class="hero"><div class="hero-art" aria-hidden="true"><div class="orbit orbit-one"></div><div class="orbit orbit-two"></div><div class="orbit orbit-three"></div><div class="core"></div><div class="art-cross cross-one">+</div><div class="art-cross cross-two">+</div><div class="art-label">FIELD / 01<br>EMC RESEARCH</div></div><div class="wrap hero-content"><p class="eyebrow hero-kicker"><span></span> KAIST ELECTROMAGNETIC COMPATIBILITY LABORATORY</p><h1>Engineering<br>the <em>invisible.</em></h1><p class="hero-copy">Exploring electromagnetic interactions for the next generation of electronic systems.</p><div class="hero-actions"><a class="button button-light" href="research.html">Explore our research <span>↗</span></a><a class="hero-link" href="about-placeholder" data-replace="professor.html">Meet the professor <span>→</span></a></div></div><div class="hero-bottom wrap"><span>KAIST EMC LABORATORY</span><span>SCROLL TO EXPLORE ↓</span><span>01 / 05</span></div></section><section class="intro-section wrap"><div><p class="eyebrow blue">ABOUT THE LAB <span class="line"></span> 01</p></div><div><h2>Making connections.<br><span>Advancing electronics.</span></h2><p class="lead">From electromagnetic compatibility to advanced packaging, we study the interactions that shape modern electronic systems.</p><a class="text-link" href="professor.html">Discover our lab ${arrow}</a></div></section><section class="research-section"><div class="wrap">${sectionHead('OUR RESEARCH / 02','A closer look at<br>what we study.','All research areas','research.html')}<div class="research-list">${researchRows()}</div></div></section><section class="updates wrap">${sectionHead('FROM THE LAB / 03','Latest updates.','View all news','news.html')}<div id="home-news" class="news-grid">${empty('News will appear here once it is added.')}</div></section><section class="selected wrap"><div class="selected-box"><div><p class="eyebrow">RESEARCH OUTPUT / 04</p><h2>Ideas into<br><em>impact.</em></h2></div><div><p>Explore the publications and projects that document our work.</p><div class="selected-links"><a href="publications.html">Selected publications ${arrow}</a><a href="projects.html">Research projects ${arrow}</a></div></div><span class="selected-decoration" aria-hidden="true">∿</span></div></section><section class="join wrap"><div><p class="eyebrow blue">WORK WITH US / 05</p><h2>Curious about<br>what comes next?</h2></div><div><p>Explore opportunities to connect with the KAIST EMC Lab.</p><a class="button button-dark" href="contact.html">Contact the lab <span>↗</span></a></div></section>`;
  document.querySelector('[data-replace]').href='professor.html';
  const data=await getData('news'); const box=document.querySelector('#home-news'); if (!data) box.innerHTML=unavailable(); else if (data.length) box.innerHTML=[...data].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).slice(0,3).map(newsItem).join('');
 } else if(page==='research') {
  main.innerHTML=intro('Research','Investigating the<br><em>space between.</em>','Our research spans electromagnetic phenomena across devices, interconnects, and systems.')+`<section class="wrap detail-list">${fields.map(([n,title,tag,desc])=>`<article class="detail-row" id="field-${n}"><div><span class="eyebrow blue">RESEARCH AREA / ${n}</span><h2>${title}</h2><span class="tag">${tag}</span></div><div><p>${desc}</p><p class="muted">Research details, images, and representative outcomes will be added after verification.</p></div><div class="field-art field-${n}" aria-hidden="true"><span>${n}</span><i></i></div></article>`).join('')}</section>`;
 } else if(page==='professor') {
  main.innerHTML=`<section class="wrap professor-layout"><div class="portrait-placeholder"><span>PROFILE / 01</span><div>SA</div><small>PHOTO TO BE ADDED</small></div><div class="professor-copy"><p class="eyebrow blue">PRINCIPAL INVESTIGATOR</p><h2>Prof. Seungyoung Ahn</h2><p class="lead"><strong>IEEE Fellow</strong><br>Cho Chun Shik Graduate School of Mobility, KAIST<br>T. <a href="tel:+82423501263">+82-42-350-1263</a><br>M. <a href="mailto:sahn@kaist.ac.kr">sahn@kaist.ac.kr</a> <button type="button" aria-label="Copy email address" title="Copy email address" style="display:inline-flex;align-items:center;vertical-align:middle;padding:4px;margin-left:4px;border:0;background:transparent;color:inherit;cursor:pointer" onclick="if(!navigator.clipboard){this.nextElementSibling.textContent='Copy unavailable';return} navigator.clipboard.writeText('sahn@kaist.ac.kr').then(()=>{this.style.backgroundColor='#dce8f7';setTimeout(()=>{this.style.backgroundColor='transparent'},400);this.nextElementSibling.setAttribute('aria-label','Email copied')}).catch(()=>{this.nextElementSibling.textContent='Copy failed'})"><svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="12" height="12" rx="2"></rect><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"></path></svg></button><span aria-live="polite" style="font-size:0.8em;margin-left:4px"></span></p><div class="info-block"><h3>Professional Activities</h3><p>• Fellow, IEEE (2027–)<br>• Member, ICNIRP Scientific Expert Group (2020–)<br>• Chair, IEEE EMC Society Daejeon–Seoul Joint Chapter (2019–)<br>• Distinguished Lecturer, IEEE EMC Society (2019–2020)<br>• Senior Member, IEEE (2016–2026)</p></div><div class="info-block"><h3>Editorial Activities</h3><p>• Associate Editor, IEEE Transactions on Components, Packaging and Manufacturing Technology (2019–)<br>• Associate Editor, IET Electronics Letters (2018–2021)<br>• Topic Editor / Guest Editor, Energies (2019–)</p></div><div class="info-block"><h3>Honors and Awards</h3><p>• Minister&#39;s Commendation, Ministry of Land, Infrastructure and Transport, Korea (2026)<br>• Technical Achievement Award, IEEE EMC Society (2024)<br>• Motahisa Kanda Award, IEEE EMC Society (2021)<br>• Certificate of Appreciation, IEEE EMC Society (2021)<br>• Young Scientist Award, KIEES (2015)<br>• Certificate of Appreciation, IEEE MTT-S (2014)</p></div><div class="info-block"><h3>Affiliation</h3><p>• Professor, Cho Chun Shik Graduate School of Mobility, KAIST<br>• Adjunct Professor, Department of Electrical Engineering, KAIST<br>• Adjunct Professor, Division of Future Vehicle, KAIST</p></div><div class="info-block"><h3>Education</h3><p>• Ph.D. in Electrical Engineering, KAIST (2005)<br>• M.S. in Electrical Engineering, KAIST (2000)<br>• B.S. in Electrical Engineering, KAIST (1998)</p></div><div class="info-block"><h3>Work Experience</h3><p>• Research Professor, KAIST (2009–2011)<br>• Senior Engineer, Samsung Electronics (2005–2009)<br>• Visiting Associate Research Fellow, SIMTech, Singapore (2001–2002)</p></div><div class="info-block"><h3>Research interests</h3><p>Electromagnetic compatibility, signal integrity, power integrity, advanced semiconductor packaging, and wireless power transfer.</p></div><div class="info-block"><h3>Selected publications</h3><p>Representative publications will be added after verification.</p><a class="text-link" href="publications.html">Explore publications ${arrow}</a></div></div></section>`;
 } else if(page==='members') {
  main.innerHTML=intro('Members','The people behind<br><em>the research.</em>','Meet the people of KAIST EMC Lab.')+`<section class="wrap content-section"><div id="members-list"></div></section>`;
  const list = document.querySelector('#members-list');
  const members = await getData('members');
  if (!members) {
    list.innerHTML = unavailable();
    return;
  }

  const groups = ['Visiting Professor', 'Researchers', 'Ph.D. Students', 'M.S. Students', 'Alumni', 'Staff'];
  const labels = {'Ph.D. Students': 'Ph.D. Candidates', 'M.S. Students': 'M.S. Candidates'};
  const selected = new URLSearchParams(location.search).get('group');
  const sections = groups.map(group => {
    const people = members.filter(member => member.group === group);
    if (selected && selected !== group) return '';

    const profile = member => {
      const photo = safeUrl(member.photo);
      const initials = member.name.trim().split(/\s+/).slice(0, 2).map(word => word[0]).join('');
      return `<article class="member-profile professor-copy">
        <div class="member-photo">
          <span aria-hidden="true">${esc(initials)}</span>
          ${photo ? `<img src="${photo}" alt="" loading="lazy">` : ''}
        </div>
        <div>
          <p class="eyebrow blue">${esc(member.degree || group)}</p>
          <h3>${esc(member.name)}</h3>
          ${member.email ? `<p class="lead"><a href="mailto:${esc(member.email)}">${esc(member.email)}</a></p>` : ''}
          ${member.research ? `<div class="info-block"><h4>${group === 'Alumni' ? 'Affiliation' : 'Research interests'}</h4><p>${esc(member.research)}</p></div>` : ''}
        </div>
      </article>`;
    };

    let content = people.map(profile).join('');
    if (group === 'Alumni' && people.length) {
      const categories = [
        ['Ph.D. Alumni', member => /^Ph\.D/i.test(member.degree || '')],
        ['M.S. Alumni', member => /^M\.?S\.?\s/i.test(member.degree || '')],
        ['Honorary Alumni', member => !/^(Ph\.D|M\.?S\.?\s)/i.test(member.degree || '')]
      ];
      content = categories.map(([label, matches]) => {
        const entries = people.filter(matches).sort((a, b) => {
          const year = member => Number((member.degree || '').match(/\b(?:19|20)\d{2}\b/)?.[0] || 0);
          return year(b) - year(a);
        });
        return entries.length ? `<div class="alumni-category"><h3>${label}</h3>${entries.map(profile).join('')}</div>` : '';
      }).join('');
    }

    return `<section class="content-group">
      <div class="group-title"><h2>${labels[group] || group}</h2></div>
      ${content || empty('Member profiles will be added after verification.')}
    </section>`;
  });

  list.addEventListener('error', event => {
    if (event.target instanceof HTMLImageElement) event.target.remove();
  }, { capture: true });
  list.innerHTML = sections.join('') || empty('No member profiles are available yet.');
 } else if(page==='publications') {
  main.innerHTML=intro('Publications','Research in<br><em>the record.</em>','Explore journal papers, conference papers, domestic publications, and patents.')+`<section class="wrap content-section"><div class="filters"><label>SEARCH<input id="search" type="search" placeholder="Search title, author, or venue"></label><label>YEAR<select id="year"><option value="">All years</option></select></label><label>TYPE<select id="type"><option value="">All types</option><option>International Journal Papers</option><option>International Conference Papers</option><option>Domestic Publications</option><option>Patents</option></select></label></div><p class="result-count" aria-live="polite"></p><div id="publication-list"></div></section>`;
  const data=await getData('publications'), el=document.querySelector('#publication-list'); if(!data){el.innerHTML=unavailable();return} const year=document.querySelector('#year'), type=document.querySelector('#type'), search=document.querySelector('#search'); [...new Set(data.map(x=>String(x.year||'')).filter(Boolean))].sort((a,b)=>b.localeCompare(a)).forEach(y=>year.add(new Option(y,y))); function update(){const q=search.value.toLowerCase().trim(); const list=data.filter(x=>(!year.value||String(x.year)===year.value)&&(!type.value||x.type===type.value)&&(!q||[x.title,x.authors,x.venue,x.doi].join(' ').toLowerCase().includes(q))).sort((a,b)=>Number(b.year||0)-Number(a.year||0)); document.querySelector('.result-count').textContent=`${list.length} ${list.length===1?'RESULT':'RESULTS'}`; el.innerHTML=list.length?list.map(x=>{let doi=String(x.doi||'').trim().replace(/^https?:\/\/(dx\.)?doi\.org\//i,''); let link=/^10\.\d{4,9}\/[\S]+$/i.test(doi)?`https://doi.org/${encodeURI(doi)}`:'';return `<article class="publication"><span class="pub-year">${esc(x.year || '—')}</span><div><p class="eyebrow blue">${esc(x.type || '')}</p><h3>${esc(x.title)}</h3><p>${esc(x.authors || '')}</p><p class="muted">${esc(x.venue || '')}</p>${link?`<a class="text-link" href="${esc(link)}" target="_blank" rel="noopener noreferrer">DOI: ${esc(doi)} ${arrow}</a>`:''}</div></article>`}).join(''):empty(data.length?'No publications match your filters.':'Publication records will be added after verification.');} [year,type,search].forEach(x=>x.addEventListener('input',update)); update();
 } else if(page==='projects') {
  main.innerHTML=intro('Projects','Research in<br><em>motion.</em>','Explore ongoing and completed research projects.')+`<section class="wrap content-section" id="projects-list"></section>`; const data=await getData('projects'),el=document.querySelector('#projects-list'); if(!data){el.innerHTML=unavailable();return} el.innerHTML=['Ongoing Projects','Completed Projects'].map(group=>{let list=data.filter(x=>x.status===group);return `<div class="content-group"><div class="group-title"><h2>${group}</h2><span>${String(list.length).padStart(2,'0')}</span></div>${list.length?list.map(x=>`<article class="project"><div><p class="eyebrow blue">${esc(x.period || '')}</p><h3>${esc(x.title)}</h3></div><div><p>${esc(x.description || '')}</p><p class="muted">${esc(x.institution || '')}</p></div></article>`).join(''):empty('Project information will be added after verification.')}</div>`}).join('');
 } else if(page==='news') {
  main.innerHTML=intro('News','Notes from<br><em>the lab.</em>','Research updates, publications, conferences, awards, and lab events.')+`<section class="wrap content-section"><div id="news-list" class="news-grid"></div></section>`; const data=await getData('news'),el=document.querySelector('#news-list'); el.innerHTML=!data?unavailable():data.length?[...data].sort((a,b)=>String(b.date||'').localeCompare(String(a.date||''))).map(newsItem).join(''):empty('News will appear here once it is added.');
 } else if(page==='contact') {
  main.innerHTML=intro('Contact','Let’s start a<br><em>conversation.</em>','Connect with KAIST EMC Lab and learn about opportunities to work together.')+`<section class="wrap contact-grid"><div><p class="eyebrow blue">GET IN TOUCH</p><h2>Find us at<br>KAIST.</h2><p class="lead">Electromagnetic Compatibility Laboratory<br>KAIST</p><div class="info-block"><h3>Lab location</h3><p>Building and room details will be added after verification.</p><a class="text-link" href="https://maps.google.com/?q=KAIST" target="_blank" rel="noopener noreferrer">View KAIST on Google Maps ${arrow}</a></div><div class="info-block"><h3>Contact details</h3><p>Phone number and email address will be added after verification.</p></div></div><div class="contact-panel"><p class="eyebrow">JOIN THE LAB</p><h2>Bring your<br>questions.</h2><p>Interested in electromagnetic research? Lab application information and a verified contact address will be added here.</p><div class="contact-graphic" aria-hidden="true"><span>↗</span></div></div></section>`;
 }
}
const toggle=document.querySelector('.menu-toggle'), nav=document.querySelector('#navigation'); toggle.addEventListener('click',()=>{const open=toggle.getAttribute('aria-expanded')==='true';toggle.setAttribute('aria-expanded',String(!open));nav.classList.toggle('open',!open)}); document.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle.setAttribute('aria-expanded','false');nav.classList.remove('open')}}); const current=document.querySelector(`#navigation a[href="${page==='index'?'index':page}.html"]`); if(current) current.setAttribute('aria-current','page');
render().then(() => {
  // Pointer effects are decorative and are never required for navigation.
  if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const hero = document.querySelector('.hero');
  if (hero) {
    hero.addEventListener('pointermove', event => {
      const rect = hero.getBoundingClientRect();
      hero.style.setProperty('--pointer-x', `${((event.clientX - rect.left) / rect.width * 100).toFixed(2)}%`);
      hero.style.setProperty('--pointer-y', `${((event.clientY - rect.top) / rect.height * 100).toFixed(2)}%`);
      hero.style.setProperty('--shift-x', `${((event.clientX - rect.left) / rect.width - .5) * 22}px`);
      hero.style.setProperty('--shift-y', `${((event.clientY - rect.top) / rect.height - .5) * 18}px`);
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.removeProperty('--pointer-x'); hero.style.removeProperty('--pointer-y');
      hero.style.removeProperty('--shift-x'); hero.style.removeProperty('--shift-y');
    });
  }
  document.querySelectorAll('.research-row').forEach(card => {
    card.addEventListener('pointermove', event => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--card-x', `${((event.clientX - rect.left) / rect.width * 100).toFixed(2)}%`);
      card.style.setProperty('--card-y', `${((event.clientY - rect.top) / rect.height * 100).toFixed(2)}%`);
    });
  });
});
