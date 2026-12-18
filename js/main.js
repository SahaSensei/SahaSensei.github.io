/* Saha Sensei — scroll-told chronicle. GSAP + ScrollTrigger + Lenis, all art drawn in code. */
(() => {
'use strict';
const S = window.SITE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const G = !!(window.gsap && window.ScrollTrigger);
// Full motion is the default on every OS, even with system animations off. Visitors who
// want less can pick "calm" with the 動 button in the top bar; the choice is remembered.
let CALM = false, introDone = false;
try { CALM = localStorage.getItem('ss-motion') === 'calm'; } catch (e) { /* private mode */ }
document.documentElement.classList.toggle('calm', CALM);
const FINE = matchMedia('(hover:hover) and (pointer:fine)').matches;
const isMobile = () => innerWidth <= 900;
const T = (en, ja) => `<span class="l-en">${en}</span><span class="l-ja" lang="ja">${ja}</span>`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const html = document.documentElement;
if (G) gsap.registerPlugin(ScrollTrigger);

/* shared SVG defs */
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="rough" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="3" seed="7"/><feDisplacementMap in="SourceGraphic" scale="3.2"/></filter>
</defs></svg>`);

/* ============ helpers: words / chars ============ */
const words = s => s.split(' ').map(w => `<span class="w">${w} </span>`).join('');
const chars = s => [...s].map(c => `<span class="w">${c}</span>`).join('');
const rise = (s, ja) => ja
  ? [...s].map(c => c === ' ' ? ' ' : `<span class="w"><span>${c}</span></span>`).join('')
  : s.split(' ').map(w => `<span class="w"><span>${w}</span></span>`).join(' ');

/* ============ kamon (family crest) ============ */
function kamon() {
  const petal = 'M0 0C-5-3-7-10-3.6-14L0-11.5 3.6-14C7-10 5-3 0 0Z';
  const petals = [0, 72, 144, 216, 288].map(a => `<path d="${petal}" transform="rotate(${a})"/>`).join('');
  return `<svg viewBox="-50 -50 100 100" class="kamon" fill="none" stroke="currentColor" stroke-linecap="round" aria-hidden="true">
  <circle r="46" stroke-width="2.4"/><circle r="40" stroke-width=".8"/>
  <path d="M-27 27Q2 6 31-31" stroke-width="3"/>
  <path d="M-35 35L-25 25" stroke-width="5.5"/>
  <path d="M-29.5 20.5L-20.5 29.5" stroke-width="2.2"/>
  <path d="M-31-31L17 17" stroke-width="2.2"/>
  <path class="km-fill" d="M15 13Q27 19 33 33Q19 27 13 15Z" stroke-width="1"/>
  <circle r="15.5" fill="#0a0908" stroke-width="1.2"/>
  <g class="km-fill" stroke-width=".8">${petals}</g>
  <circle class="km-fill" r="2"/></svg>`;
}
$$('.kamon-slot').forEach(s => s.innerHTML = kamon());

/* ============ the ninja (illustration: FreePNGimg.com, credited in the footer) ============ */
const NINJA = 'assets/img/ninja.png';
const NW = 627, NH = 600;
// as an SVG <image>, centred on x=0 with its lower edge at y=0
const ninja = (h, cls = '') => { const w = h * NW / NH; return `<image href="${NINJA}" class="${cls}" x="${(-w / 2).toFixed(1)}" y="${-h}" width="${w.toFixed(1)}" height="${h}"/>`; };

/* ============ seeded noise + ridge builder ============ */
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function noise1(seed) { const r = rng(seed), v = Array.from({ length: 512 }, r); return x => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return v[i & 511] * (1 - s) + v[(i + 1) & 511] * s; }; }
function ridge(seed, base, amp, x0 = 0, x1 = 1600, bottom = 900, step = 8) {
  const a = noise1(seed), b = noise1(seed + 11), c = noise1(seed + 23);
  const yAt = x => base - amp * (.6 * a(x * .0034) + .28 * b(x * .012) + .12 * c(x * .045));
  const pts = [];
  for (let x = x0; x <= x1; x += step) pts.push(`${x} ${yAt(x).toFixed(1)}`);
  return { d: `M${x0} ${bottom}L${pts.join('L')}L${x1} ${bottom}Z`, yAt };
}

/* ============ golden cloud bands (suyari-gasumi) ============ */
function kumo(x, y, w, h, op = .26) {
  const r = h / 2;
  const rr = (X, Y, W) => `<rect x="${X}" y="${Y}" width="${W}" height="${h}" rx="${r}"/>`;
  const hl = (X, Y, W) => `<rect x="${X + W * .12}" y="${Y + 1.5}" width="${W * .76}" height="1.3" fill="url(#kh)"/>`;
  const b = [[x, y, w], [x + w * .18, y - h * .72, w * .52], [x + w * .42, y + h * .7, w * .5]];
  return `<g opacity="${Math.min(1, op * 2.2)}" fill="url(#kg)">${b.map(a => rr(...a)).join('')}${b.map(a => hl(...a)).join('')}</g>`;
}
const KDEF = `<linearGradient id="kg" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="#b8913f" stop-opacity="0"/><stop offset=".18" stop-color="#a98434" stop-opacity=".75"/><stop offset=".5" stop-color="#e7c97f" stop-opacity=".9"/><stop offset=".82" stop-color="#a98434" stop-opacity=".75"/><stop offset="1" stop-color="#b8913f" stop-opacity="0"/></linearGradient>
<linearGradient id="kh" x1="0" x2="1"><stop offset="0" stop-color="#fff6d6" stop-opacity="0"/><stop offset=".5" stop-color="#fff6d6" stop-opacity=".7"/><stop offset="1" stop-color="#fff6d6" stop-opacity="0"/></linearGradient>`;

/* ============ HERO SCENE ============ */
function buildScene() {
  const MX = 1060, MY = 330, MR = 170;
  const r = rng(42);
  // moon + stars + cranes
  let stars = '';
  for (let i = 0; i < 160; i++) {
    const x = r() * 1600, y = r() * 560, s = r() * 1.3 + .3;
    stars += `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${s.toFixed(2)}" fill="#f3e6c4" opacity="${(r() * .6 + .2).toFixed(2)}" class="${r() > .7 ? 'tw' : ''}" style="animation-delay:${(r() * 4).toFixed(1)}s"/>`;
  }
  const crane = (i) => `<g class="crane" style="animation-delay:${-i * 6 - 8}s"><g transform="translate(0,${i * 22}) scale(${1 - i * .15})">
    <path d="M-14 0Q0-2 14-1Q22-4 29-3M-14 0L-27 3" stroke="#050404" stroke-width="2.2" fill="none" stroke-linecap="round"/>
    <path stroke="#050404" stroke-width="2.6" fill="none" stroke-linecap="round" d="M-2-1Q-6-16-19-22"><animate attributeName="d" dur="${1.1 + i * .15}s" repeatCount="indefinite" values="M-2-1Q-6-16-19-22;M-2-1Q-6 6-17 14;M-2-1Q-6-16-19-22"/></path></g></g>`;
  $('#svgMoon').innerHTML = `<defs>
    <radialGradient id="mg" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#fff6d8"/><stop offset=".55" stop-color="#f1d590"/><stop offset="1" stop-color="#c3913f"/></radialGradient>
    <radialGradient id="mh"><stop offset="0" stop-color="rgba(236,200,120,.38)"/><stop offset=".4" stop-color="rgba(201,150,70,.12)"/><stop offset="1" stop-color="rgba(201,150,70,0)"/></radialGradient>
    <filter id="mtex"><feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="4" seed="5"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .33  0 0 0 0 .1  0 0 0 .7 -.05"/><feComposite in2="SourceGraphic" operator="in"/></filter>
    <filter id="soft"><feGaussianBlur stdDeviation="6"/></filter></defs>
    <g>${stars}</g>
    <circle cx="${MX}" cy="${MY}" r="460" fill="url(#mh)"/>
    <circle cx="${MX}" cy="${MY}" r="${MR}" fill="url(#mg)"/>
    <circle cx="${MX}" cy="${MY}" r="${MR}" fill="#fff" filter="url(#mtex)" opacity=".75"/>
    <ellipse cx="${MX - 30}" cy="${MY + 70}" rx="260" ry="9" fill="#0b0b10" opacity=".55" filter="url(#soft)"/>
    <ellipse cx="${MX + 40}" cy="${MY + 96}" rx="200" ry="6" fill="#0b0b10" opacity=".45" filter="url(#soft)"/>
    <g class="cranes" transform="translate(0,190)">${crane(0)}${crane(1)}${crane(2)}</g>`;

  // golden clouds
  $('#svgKumo').innerHTML = `<defs>${KDEF}</defs>
    <g class="kumo-a">${kumo(120, 150, 520, 30, .2)}${kumo(1180, 470, 560, 34, .28)}</g>
    <g class="kumo-b">${kumo(560, 255, 380, 24, .18)}${kumo(-60, 520, 460, 30, .22)}${kumo(1320, 120, 360, 22, .16)}</g>`;

  // far mountains
  const f1 = ridge(3, 610, 290), f2 = ridge(9, 660, 190);
  $('#svgFar').innerHTML = `<defs>
    <linearGradient id="m1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#232838"/><stop offset=".55" stop-color="#121520"/><stop offset="1" stop-color="#0b0c10"/></linearGradient>
    <linearGradient id="m2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#171a24"/><stop offset="1" stop-color="#0a0a0d"/></linearGradient>
    <linearGradient id="rim" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgba(201,162,75,0)"/><stop offset=".66" stop-color="rgba(236,200,120,.5)"/><stop offset="1" stop-color="rgba(201,162,75,0)"/></linearGradient></defs>
    <path d="${f1.d}" fill="url(#m1)" opacity=".9"/><path d="${f1.d}" fill="none" stroke="url(#rim)" stroke-width="1.2"/>
    <path d="${f2.d}" fill="url(#m2)"/>`;

  // castle on its hill
  const hill = ridge(21, 655, 95, 0, 900);
  const cx = 720, base = hill.yAt(cx) + 10;
  let cs = `<path d="M${cx - 120} ${base + 4}L${cx - 98} ${base - 52}H${cx + 98}L${cx + 120} ${base + 4}Z" fill="#08080b"/>`;
  for (let i = 0; i < 9; i++) cs += `<path d="M${cx - 116 + i * 26} ${base}h22" stroke="rgba(201,162,75,.10)" stroke-width="1"/>`;
  let y = base - 52;
  const tiers = [[190, 38, 26, 22], [150, 34, 24, 20], [112, 30, 22, 18], [78, 30, 26, 16]];
  const roofs = [], walls = [], wins = [];
  tiers.forEach(([w, wh, rh, o], i) => {
    walls.push(`<rect x="${cx - w / 2}" y="${y - wh}" width="${w}" height="${wh + 2}" fill="#0c0c10"/>`);
    const n = Math.max(2, Math.round(w / 30));
    for (let k = 0; k < n; k++) if ((k + i) % 2 === 0 || i === 3) wins.push(`<rect class="win" x="${cx - w / 2 + (k + .5) * w / n - 4}" y="${y - wh * .62}" width="8" height="${wh * .34}" style="animation-delay:${(k * .7 + i).toFixed(1)}s"/>`);
    const yr = y - wh, L = cx - w / 2 - o, R = cx + w / 2 + o, tw = w * (i === 3 ? .5 : .66), yt = yr - rh;
    if (i === 1 || i === 2) roofs.push(`<path d="M${cx - 26} ${yr - 2}L${cx} ${yt - 14}L${cx + 26} ${yr - 2}Z" fill="#060608" stroke="rgba(201,162,75,.3)" stroke-width="1"/>`);
    roofs.push(`<path d="M${L} ${yr - 8}Q${L + o} ${yr + 3} ${L + 2 * o} ${yr}L${cx - tw / 2} ${yt}H${cx + tw / 2}L${R - 2 * o} ${yr}Q${R - o} ${yr + 3} ${R} ${yr - 8}Z" fill="#060608" stroke="rgba(201,162,75,.32)" stroke-width="1"/>`);
    if (i === 3) roofs.push(`<path d="M${cx - tw / 2 - 2} ${yt}q-4-10 3-12M${cx + tw / 2 + 2} ${yt}q4-10-3-12" stroke="#c9a24b" stroke-width="2.4" fill="none"/>`);
    y = yt + 3;
  });
  // lanterns up the path
  let lan = '';
  for (let i = 0; i < 7; i++) { const lx = cx - 170 - i * 50, ly = hill.yAt(lx) + 18 + i * 6; lan += `<circle class="lant" cx="${lx}" cy="${ly}" r="2.4" style="animation-delay:${i * .4}s"/>`; }
  $('#svgCastle').innerHTML = `<defs><filter id="glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <path d="${hill.d}" fill="#0a0a0d"/>
    <g transform="translate(${cx} ${base}) scale(.8) translate(${-cx} ${-base})">${cs}${walls.join('')}<g filter="url(#glow)" fill="#ffc35e">${wins.join('')}</g>${roofs.join('')}</g>
    <g filter="url(#glow)" fill="#ffb54d">${lan}</g>`;

  // near cliff, pine, samurai
  const cliff = ridge(40, 735, 70, 720, 1600);
  const pine = pineTree(1470, cliff.yAt(1470));
  const sy = cliff.yAt(1060);
  $('#svgNear').innerHTML = `
    <path d="M640 900L720 ${cliff.yAt(720) + 60}L760 ${cliff.yAt(760)}L${cliff.d.slice(cliff.d.indexOf('L') + 1)}" fill="#030303"/>
    <path d="${ridge(77, 860, 80, 0, 900).d}" fill="#050506"/>
    ${pine}
    <ellipse cx="1060" cy="${sy + 6}" rx="150" ry="10" fill="#000" opacity=".7"/>
    <g transform="translate(1060 ${sy + 36})"><g class="ninja-hero">${ninja(500, 'ninja-img')}</g></g>`;
}

function pineTree(x, y) {
  const r = rng(9);
  const pad = (cx, cy, w, h) => {
    const n = Math.max(4, Math.round(w / 15)), bw = w / n;
    let d = `M${cx - w / 2} ${cy}`;
    for (let i = 0; i < n; i++) { const x0 = cx - w / 2 + i * bw; const hh = h * (.75 + .25 * Math.sin(Math.PI * (i + .5) / n)) + r() * h * .2; d += `Q${(x0 + bw / 2).toFixed(1)} ${(cy - hh).toFixed(1)} ${(x0 + bw).toFixed(1)} ${(cy - h * .45 - r() * h * .2).toFixed(1)}`; }
    d += `L${cx + w / 2} ${cy}Q${cx} ${cy + h * .22} ${cx - w / 2} ${cy}Z`;
    return `<path d="${d}"/>`;
  };
  const pads = [[1290, 330, 190, 36], [1395, 410, 160, 34], [1205, 440, 140, 28], [1460, 290, 130, 30], [1345, 245, 120, 26], [1500, 380, 110, 26]];
  const tx = [[x, y], [x - 20, y - 120], [x - 60, y - 230], [x - 130, y - 320], [1290, 330]];
  const trunk = `M${x - 16} ${y + 4}C${x - 6} ${y - 120} ${x - 60} ${y - 200} ${x - 110} ${y - 290}C${x - 140} ${y - 330} ${x - 170} ${y - 340} 1290 330` +
    `L1300 338C${x - 150} ${y - 318} ${x - 122} ${y - 300} ${x - 92} ${y - 270}C${x - 40} ${y - 190} ${x + 14} ${y - 120} ${x + 18} ${y + 4}Z`;
  const br = [[x - 40, y - 200, 1395, 410], [x - 80, y - 250, 1205, 440], [x - 70, y - 250, 1460, 290], [x - 110, y - 290, 1345, 245], [x - 20, y - 130, 1500, 380]]
    .map(([a, b, c, d]) => `<path d="M${a} ${b}Q${(a + c) / 2} ${Math.min(b, d) - 20} ${c} ${d}" stroke="#030303" stroke-width="7" fill="none" stroke-linecap="round"/>`).join('');
  void tx;
  return `<g class="pine" fill="#030303"><path d="${trunk}"/>${br}${pads.map(p => pad(...p)).join('')}</g>`;
}

function buildFinale() {
  const f1 = ridge(55, 430, 150, 0, 1600, 520), f2 = ridge(61, 480, 90, 0, 1600, 520);
  const sy = f2.yAt(800);
  $('#svgFinale').innerHTML = `<defs>${KDEF}
    <linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a0908"/><stop offset=".55" stop-color="#2a120c"/><stop offset="1" stop-color="#6b2a12"/></linearGradient>
    <radialGradient id="sun" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#fff1c4"/><stop offset=".5" stop-color="#f0c66a"/><stop offset="1" stop-color="#c47a2a"/></radialGradient>
    <radialGradient id="sunh"><stop offset="0" stop-color="rgba(255,190,100,.5)"/><stop offset="1" stop-color="rgba(255,150,60,0)"/></radialGradient></defs>
    <rect width="1600" height="520" fill="url(#dawn)"/>
    <circle class="fin-halo" cx="800" cy="470" r="520" fill="url(#sunh)"/>
    <circle class="fin-sun" cx="800" cy="470" r="200" fill="url(#sun)"/>
    <g fill="#0a0908" opacity=".55"><rect x="560" y="360" width="480" height="5"/><rect x="600" y="392" width="400" height="7"/><rect x="580" y="428" width="440" height="9"/></g>
    ${kumo(160, 250, 420, 26, .25)}${kumo(1050, 300, 460, 28, .22)}
    <path d="${f1.d}" fill="#120c0a"/><path d="${f2.d}" fill="#050404"/>
    <g transform="translate(800 ${sy + 14})"><g class="fin-walker">${ninja(150, 'ninja-sil')}</g></g>`;
}

/* ============ RENDER CONTENT ============ */
function renderHeads() {
  $$('[data-head]').forEach(h => {
    const c = S.chapters[+h.closest('[data-ch]').dataset.ch];
    h.innerHTML = `<div class="ch-num" aria-hidden="true">${c.num}</div>
      <div class="ch-meta"><span class="ch-label">${T(c.en, c.ja)}</span>
      <h2 class="ch-title">${T(rise(c.ten), rise(c.tja, true))}</h2><i class="ch-line"></i>
      <span class="ch-seal" aria-hidden="true">${c.tja[0]}</span></div>`;
  });
}

function renderNarration() {
  $('#narr').innerHTML = S.narration.map((n, i) =>
    `<div class="narr-line${i === S.narration.length - 1 ? ' last' : ''}"><span class="l-en">${words(n.en)}</span><span class="l-ja" lang="ja">${chars(n.ja)}</span></div>`).join('');
  $$('[data-words] p').forEach(p => {
    const en = p.querySelector('.l-en'), ja = p.querySelector('.l-ja');
    en.innerHTML = words(en.textContent); ja.innerHTML = chars(ja.textContent);
  });
  $$('.hero-title [data-split]').forEach(el => el.innerHTML = [...el.textContent].map(c => c === ' ' ? ' ' : `<span class="ch">${c}</span>`).join(''));
  $$('.hero-title .ch').forEach((c, i) => c.style.backgroundPosition = `${i * 9}% 0`);
}

function renderStats() {
  const nations = new Set(S.talks.map(t => t.c).filter(c => c !== '—')).size;
  const st = [
    [S.pubs.length, '巻', 'Scrolls written', '著作'],
    [S.talks.length, '講', 'Lectures given', '講演'],
    [nations, '国', 'Lands where she has spoken', '講演した国'],
    [3, '弟', 'Doctoral disciples', '博士課程の門下生']
  ];
  $('#stats').innerHTML = st.map(([n, k, en, ja]) => `<div class="stat"><i>${k}</i><b data-to="${n}">0</b><span>${T(en, ja)}</span></div>`).join('');
}

function renderEmaki() {
  const tr = $('#emakiTrack');
  tr.insertAdjacentHTML('beforeend', S.journey.map(j => {
    const tg = S.tags[j.tag];
    const yr = j.y.replace(/(–.*)/, '<small>$1</small>');
    return `<article class="station"><span class="st-wm" aria-hidden="true">${tg.k}</span><span class="st-seal">${tg.k}</span>
      <div class="st-year">${yr}</div>
      <div class="st-tag">${T(tg.en, tg.ja)}</div>
      <h3 class="st-t">${T(j.en.t, j.ja.t)}</h3>
      <p class="st-s">${T(j.en.s, j.ja.s)}</p>
      <p class="st-d">${T(j.en.d, j.ja.d)}</p></article>`;
  }).join(''));
  $('#emakiPath').insertAdjacentHTML('afterbegin', '<path id="emakiHillB"/><path id="emakiHillF"/>');
  $('#emakiPath').insertAdjacentHTML('beforeend', '<path id="emakiInk"/>');
  $('#walker').innerHTML = `<img src="${NINJA}" alt="">`;
}
function layoutEmakiPath() {
  const tr = $('#emakiTrack'), sv = $('#emakiPath');
  const W = tr.scrollWidth, H = tr.offsetHeight;
  if (!W || !H) return;
  sv.setAttribute('viewBox', `0 0 ${W} ${H}`);
  sv.style.width = W + 'px';
  const A = 9, P = 520, yAt = x => H - 52 + A * Math.sin((x / P) * Math.PI * 2);
  let d = `M0 ${yAt(0).toFixed(1)}`;
  for (let x = 20; x <= W; x += 20) d += `L${x} ${yAt(x).toFixed(1)}`;
  $('#emakiLine').setAttribute('d', d);
  // faint ink-wash mountains painted along the whole scroll
  $('#emakiHillB').setAttribute('d', ridge(17, H * .78, H * .42, 0, W, H, 14).d);
  $('#emakiHillF').setAttribute('d', ridge(29, H * .9, H * .3, 0, W, H, 14).d);
  const ink = $('#emakiInk');
  ink.setAttribute('d', d);
  const len = ink.getTotalLength();
  ink.style.cssText = `fill:none;stroke:#a3221a;stroke-width:3;stroke-linecap:round;stroke-dasharray:${len};stroke-dashoffset:${len};opacity:.85`;
  ink.dataset.len = len;
  $$('.station', tr).forEach(s => s.style.setProperty('--my', yAt(s.offsetLeft + 42).toFixed(1) + 'px'));
}

function renderByobu() {
  const arts = S.arts, out = [];
  for (let p = 0; p < 6; p++) {
    out.push(`<div class="panel">${arts.slice(p * 2, p * 2 + 2).map(a =>
      `<div class="art"><div class="art-k">${a.k}</div><h4>${T(a.en.t, a.ja.t)}</h4><p>${T(a.en.d, a.ja.d)}</p></div>`).join('')}</div>`);
  }
  $('#byobu').innerHTML = out.join('');
}

const PK = { upcoming: ['近', '#a3221a'], chapter: ['章', '#2c4a6b'], journal: ['誌', '#2f5a3a'], book: ['編', '#c9a24b'] };
function renderScrolls() {
  const groups = [
    ['all', 'All', 'すべて', () => true],
    ['upcoming', 'Forthcoming', '近刊', p => p.type === 'upcoming'],
    ['books', 'Books & chapters', '編著・分担執筆', p => p.type === 'chapter' || p.type === 'book'],
    ['journal', 'Journals', '学術論文', p => p.type === 'journal']
  ];
  $('#pubFilters').innerHTML = groups.map(([k, en, ja, f], i) =>
    `<button data-f="${k}" class="${i ? '' : 'on'}" data-cursor="Filter">${T(en, ja)}<em>${S.pubs.filter(f).length}</em></button>`).join('');
  $('#scrollList').innerHTML = S.pubs.map((p, i) => `<li class="sc-row" data-i="${i}" data-type="${p.type}" data-cursor="Unroll" tabindex="0" role="button">
     <span class="mini-scroll" style="--c:${PK[p.type][1]}"><i></i></span>
     <span class="sc-year ${p.y === 'Soon' ? 'soon' : ''}">${p.y === 'Soon' ? T('Soon', '近刊') : p.y}</span>
     <div class="sc-main"><h4>${T(esc(p.title), esc(p.ja))}</h4><span class="orig">${esc(p.title)}</span><p>${esc(p.venue)}</p></div>
     <span class="sc-pub"><b>${esc(p.pub)}</b>${T(S.pubTypes[p.type].en, S.pubTypes[p.type].ja)}</span></li>`).join('');
  $('#pubFilters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#pubFilters button').forEach(x => x.classList.toggle('on', x === b));
    const f = groups.find(g => g[0] === b.dataset.f)[3];
    const rows = $$('.sc-row');
    rows.forEach(r => r.classList.toggle('hide', !f(S.pubs[+r.dataset.i])));
    if (G) gsap.fromTo(rows.filter(r => !r.classList.contains('hide')), { opacity: 0, x: -24 }, { opacity: 1, x: 0, stagger: .035, duration: .6, ease: 'power3.out', clearProps: 'transform,opacity' });
    Snd.koto(); refreshSoon();
  });
  const open = r => openScroll(+r.dataset.i);
  $('#scrollList').addEventListener('click', e => { const r = e.target.closest('.sc-row'); if (r) open(r); });
  $('#scrollList').addEventListener('keydown', e => { const r = e.target.closest('.sc-row'); if (r && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(r); } });
}

function openScroll(i) {
  const p = S.pubs[i], m = $('#modal');
  $('#mkBody').innerHTML = `<div class="mk-k"><b>${PK[p.type][0]}</b>${T(S.pubTypes[p.type].en, S.pubTypes[p.type].ja)}${p.y === 'Soon' ? '' : ' · ' + p.y}</div>
    <h3>${T(esc(p.title), esc(p.ja))}</h3>
    <p class="mk-orig">${T('', esc(p.title))}</p>
    <p class="mk-venue">${esc(p.venue)}</p>
    <div class="mk-meta"><span>${esc(p.pub)}</span>${p.id ? `<span>${esc(p.id)}</span>` : ''}</div>`;
  m.classList.add('open'); m.setAttribute('aria-hidden', 'false');
  lenis && lenis.stop();
  Snd.whoosh();
  if (G) {
    gsap.timeline()
      .fromTo('#makimono', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .4, ease: 'power2.out' })
      .fromTo('.mk-paper', { clipPath: 'inset(0 50% 0 50%)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 1.1, ease: 'expo.inOut' }, .1)
      .fromTo('.mk-l', { x: () => $('#makimono').offsetWidth / 2 - 40 }, { x: 0, duration: 1.1, ease: 'expo.inOut' }, .1)
      .fromTo('.mk-r', { x: () => -($('#makimono').offsetWidth / 2 - 40) }, { x: 0, duration: 1.1, ease: 'expo.inOut' }, .1)
      .fromTo('#mkBody > *', { opacity: 0, y: 14 }, { opacity: 1, y: 0, stagger: .07, duration: .6 }, .7);
  } else $('.mk-paper').style.clipPath = 'none';
  setTimeout(() => $('.mk-x').focus(), 60);
}
function closeScroll() {
  const m = $('#modal'); if (!m.classList.contains('open')) return;
  const fin = () => { m.classList.remove('open'); m.setAttribute('aria-hidden', 'true'); lenis && lenis.start(); };
  if (G) gsap.timeline({ onComplete: fin })
    .to('.mk-paper', { clipPath: 'inset(0 50% 0 50%)', duration: .6, ease: 'expo.in' })
    .to('.mk-l', { x: () => $('#makimono').offsetWidth / 2 - 40, duration: .6, ease: 'expo.in' }, 0)
    .to('.mk-r', { x: () => -($('#makimono').offsetWidth / 2 - 40), duration: .6, ease: 'expo.in' }, 0)
    .to('#makimono', { opacity: 0, duration: .25 }, .45);
  else fin();
}
$('#modal').addEventListener('click', e => { if (e.target.closest('[data-close]')) closeScroll(); });

function renderSeals() {
  $('#seals').innerHTML = S.honours.map(h => `<article class="honour" data-tilt>
    <div class="hanko"><span>${h.seal}</span></div><span class="hon-y">${h.y}</span>
    <h3>${T(h.en.t, h.ja.t)}</h3><p>${T(h.en.d, h.ja.d)}</p></article>`).join('');
}

function renderPilgrim() {
  const seen = new Map();
  S.talks.forEach(t => { if (!seen.has(t.city)) seen.set(t.city, t.cj); });
  const list = [...seen].map(([en, ja]) => `<span>${en}</span><span class="jp">${ja}</span>`).join('');
  $('#cities').innerHTML = list + list;
  const kinds = [['all', 'All', 'すべて'], ['conf', 'Conferences', '学会発表'], ['invited', 'Invited lectures', '招待講演']];
  $('#talkFilters').innerHTML = kinds.map(([k, en, ja], i) =>
    `<button data-f="${k}" class="${i ? '' : 'on'}">${T(en, ja)}<em>${k === 'all' ? S.talks.length : S.talks.filter(t => t.k === k).length}</em></button>`).join('');
  $('#emaWall').innerHTML = S.talks.map(t => `<div class="ema" data-k="${t.k}" data-cursor="Ring"><div class="ema-b">
     <div class="ema-top"><span>${t.y}</span><span>${t.c}</span></div>
     <div class="ema-city">${T(t.city, t.cj)}${T('', `<small>${t.city}</small>`)}</div>
     <h4>${T(esc(t.t), esc(t.tj))}</h4><p>${esc(t.where)}</p>
     <span class="ema-kind">${t.k === 'conf' ? '学' : '招'}</span></div></div>`).join('');
  $('#talkFilters').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $$('#talkFilters button').forEach(x => x.classList.toggle('on', x === b));
    const vis = $$('.ema').filter(m => { const on = b.dataset.f === 'all' || m.dataset.k === b.dataset.f; m.classList.toggle('hide', !on); return on; });
    if (G) gsap.fromTo(vis, { y: -30, rotation: () => gsap.utils.random(-8, 8), opacity: 0 }, { y: 0, rotation: 0, opacity: 1, stagger: .025, duration: 1.2, ease: 'elastic.out(1,.45)', clearProps: 'opacity,transform' });
    Snd.koto(); refreshSoon();
  });
}
function swing() {
  let lastX = 0;
  addEventListener('mousemove', e => { lastX = e.movementX || 0; }, { passive: true });
  $$('.ema, .jiku').forEach(el => el.addEventListener('mouseenter', () => {
    Snd.koto();
    if (!G) return;
    const dir = Math.sign(lastX) || (Math.random() > .5 ? 1 : -1);
    gsap.fromTo(el, { rotation: dir * gsap.utils.random(5, 9) }, { rotation: 0, duration: 2.4, ease: 'elastic.out(1,.18)', overwrite: true });
  }));
}

function renderArsenal() {
  $('#katanas').innerHTML = S.langs.map(l => `<div class="katana">
    <div class="k-name"><i>${l.k}</i>${T(l.en.n, l.ja.n)}<small>${T(l.en.l, l.ja.l)}</small></div>
    <div class="blade-wrap"><span class="tsuka"></span><span class="tsuba"></span><span class="habaki"></span><span class="blade" style="--v:${l.v}"></span><span class="k-val">${l.v}</span></div></div>`).join('');
  $('#waza').innerHTML = S.skills.map(s => `<div><b><span>${s.k}</span></b><em>${T(s.en, s.ja)}</em></div>`).join('');
  $('#certs').innerHTML = S.certs.map(c => `<li>${esc(c)}</li>`).join('');
}

function renderWords() {
  $('#kakejiku').innerHTML = S.blog.map(b => `<a class="jiku" href="${b.u}" target="_blank" rel="noopener" data-cursor="Read">
    <div class="jiku-in"><div class="jiku-paper">
      <div class="jiku-img"><img src="${b.img}" alt="" loading="lazy"></div>
      <div class="jiku-date">${T(b.date, b.ja_date)}</div>
      <h4>${T(esc(b.en), esc(b.ja))}</h4>
      ${b.credit ? `<span class="credit">${T(b.credit.en, b.credit.ja)}</span>` : ''}
    </div></div></a>`).join('');
}

/* ============ SOUND (synthesized; off until chosen) ============ */
const Snd = (() => {
  let ctx, master, nb, wind, on = false, lastK = 0;
  const btn = $('#soundBtn');
  const scale = [293.66, 311.13, 392, 440, 466.16, 587.33, 622.25, 783.99, 880];
  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    ctx = new AC(); master = ctx.createGain(); master.gain.value = .6; master.connect(ctx.destination);
    nb = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const n = ctx.createBufferSource(); n.buffer = nb; n.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 420; f.Q.value = .7;
    const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.frequency.value = .06; lg.gain.value = 240;
    lfo.connect(lg).connect(f.frequency);
    wind = ctx.createGain(); wind.gain.value = 0;
    n.connect(f).connect(wind).connect(master); n.start(); lfo.start();
    return true;
  }
  const env = (g, t, peak, a, dec) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + dec); };
  function noise(t, type, f0, f1, q, peak, dur) {
    const s = ctx.createBufferSource(); s.buffer = nb;
    const f = ctx.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur * .8);
    const g = ctx.createGain(); env(g, t, peak, .01, dur);
    s.connect(f).connect(g).connect(master); s.start(t); s.stop(t + dur + .05);
  }
  function taiko(v = 1) {
    if (!on) return; const t = ctx.currentTime;
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(44, t + .5);
    env(g, t, .95 * v, .006, 1.3); o.connect(g).connect(master); o.start(t); o.stop(t + 1.4);
    noise(t, 'lowpass', 1200, 300, .7, .4 * v, .22);
  }
  function koto(i) {
    if (!on) return; const now = performance.now(); if (now - lastK < 80) return; lastK = now;
    const t = ctx.currentTime, f = scale[i ?? Math.floor(Math.random() * scale.length)];
    [[1, 'triangle', .16, 1.8], [2, 'sine', .05, .9], [3, 'sine', .025, .45]].forEach(([h, type, p, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
      o.frequency.setValueAtTime(f * h * 1.012, t); o.frequency.exponentialRampToValueAtTime(f * h, t + .07);
      env(g, t, p, .004, d); o.connect(g).connect(master); o.start(t); o.stop(t + d + .1);
    });
  }
  function shing() {
    if (!on) return; const t = ctx.currentTime;
    noise(t, 'bandpass', 2600, 9000, 9, .28, .45);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(2300, t); o.frequency.exponentialRampToValueAtTime(3900, t + .3);
    env(g, t, .04, .02, 1.1); o.connect(g).connect(master); o.start(t); o.stop(t + 1.2);
  }
  function whoosh() { if (!on) return; noise(ctx.currentTime, 'bandpass', 300, 1800, 1.2, .22, .6); }
  function arp() { if (!on) return; [0, 2, 4, 5, 7].forEach((n, k) => setTimeout(() => { lastK = 0; koto(n); }, k * 120)); }
  function set(v) {
    if (v && !init()) return;
    if (ctx && ctx.state === 'suspended') ctx.resume();
    on = v;
    if (wind) wind.gain.setTargetAtTime(v ? .045 : 0, ctx.currentTime, .9);
    btn.classList.toggle('on', v); btn.setAttribute('aria-pressed', String(v));
  }
  btn.addEventListener('click', () => { set(!on); if (on) koto(4); });
  return { set, taiko, koto, shing, whoosh, arp, get on() { return on; } };
})();

/* ============ LANGUAGE ============ */
const Lang = (() => {
  let cur = 'en';
  try { cur = localStorage.getItem('ss-lang') || ((navigator.language || '').startsWith('ja') ? 'ja' : 'en'); } catch (e) { /* private mode */ }
  function knob() {
    const box = $('.lang-toggle'), b = box && box.querySelector(`[data-setlang="${cur}"]`);
    if (!b) return;
    box.style.setProperty('--kx', (b.offsetLeft - 3) + 'px');
    box.style.setProperty('--kw', b.offsetWidth + 'px');
  }
  function apply(l) {
    cur = l;
    html.classList.toggle('ja', l === 'ja'); html.lang = l;
    $$('[data-setlang]').forEach(b => b.classList.toggle('on', b.dataset.setlang === l));
    document.title = l === 'ja' ? 'サハ先生 · アナニャ・サハ博士の物語' : 'Saha Sensei · The Chronicle of Dr. Ananya Saha';
    try { localStorage.setItem('ss-lang', l); } catch (e) { /* ignore */ }
    requestAnimationFrame(knob);
  }
  function anchor() {
    const secs = $$('#story section');
    let best = secs[0];
    for (const s of secs) if (s.getBoundingClientRect().top <= innerHeight * .35) best = s;
    const r = best.getBoundingClientRect();
    return { el: best, off: -r.top / Math.max(1, r.height) };
  }
  function to(l, ev) {
    if (l === cur) return;
    if (!G || !introDone) { apply(l); if (G && introDone) ScrollTrigger.refresh(); return; }
    const w = $('#langWipe');
    const x = ev ? ev.clientX : innerWidth / 2, y = ev ? ev.clientY : 60;
    w.style.setProperty('--x', x + 'px'); w.style.setProperty('--y', y + 'px');
    $('.lw-k', w).textContent = l === 'ja' ? '和' : '英';
    Snd.whoosh();
    const a = anchor();
    gsap.timeline()
      .fromTo(w, { clipPath: `circle(0% at ${x}px ${y}px)` }, { clipPath: `circle(150% at ${x}px ${y}px)`, duration: .7, ease: 'power3.in' })
      .add(() => {
        apply(l);
        ScrollTrigger.refresh();
        const r = a.el.getBoundingClientRect();
        const target = scrollY + r.top + a.off * r.height;
        lenis ? lenis.scrollTo(target, { immediate: true, force: true }) : scrollTo(0, target);
        Snd.taiko(.5);
      })
      .fromTo('.lw-k', { scale: .6, opacity: 0 }, { scale: 1, opacity: .85, duration: .35 }, .35)
      .to(w, { clipPath: `circle(0% at ${innerWidth - x}px ${innerHeight - y}px)`, duration: .8, ease: 'power3.inOut', delay: .1 });
  }
  document.addEventListener('click', e => { const b = e.target.closest('[data-setlang]'); if (b) to(b.dataset.setlang, e); });
  addEventListener('resize', knob);
  return { apply, to, knob, get cur() { return cur; } };
})();

/* ============ FX canvas: gold dust, maple leaves, sparks, slashes, smoke ============ */
const FX = (() => {
  const c = $('#fx'), x = c.getContext('2d');
  let W = 0, H = 0, wind = 0, heroOn = true, storm = 0;
  const P = [];
  function size() { const d = Math.min(devicePixelRatio || 1, 2); W = innerWidth; H = innerHeight; c.width = W * d; c.height = H * d; x.setTransform(d, 0, 0, d, 0, 0); }
  size(); addEventListener('resize', size);
  const R = (a, b) => a + Math.random() * (b - a);
  const add = p => { if (P.length < 700) P.push(p); };
  const count = k => P.reduce((n, p) => n + (p.k === k), 0);
  function leaf(top = true) {
    add({ k: 'leaf', x: R(0, W), y: top ? R(-60, -10) : R(0, H), vx: R(-.3, .6), vy: R(.5, 1.3), r: R(5, 10), a: R(0, 6.28), va: R(-.04, .04), ph: R(0, 6.28), h: R(0, 22), l: 1, life: 1e9 });
  }
  function drawLeaf(p) {
    x.save(); x.translate(p.x, p.y); x.rotate(p.a); x.scale(1, Math.abs(Math.cos(p.ph * 1.3)) * .7 + .3);
    x.beginPath();
    for (let i = 0; i < 10; i++) { const ang = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? p.r * .42 : p.r; x.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); }
    x.closePath(); x.fillStyle = `hsla(${p.h},72%,${38 + p.h * .6}%,.85)`; x.fill();
    x.restore();
  }
  function frame() {
    requestAnimationFrame(frame);
    if (document.hidden) return;
    x.clearRect(0, 0, W, H);
    if (CALM) { P.length = 0; return; }
    wind += (((mouse.x / W) - .5) * .8 - wind) * .02;
    if (count('dust') < (heroOn ? 46 : 22)) add({ k: 'dust', x: R(0, W), y: H + 10, vx: R(-.2, .2), vy: R(-.7, -.2), r: R(.6, 1.8), life: R(300, 700), l: 1, ph: R(0, 6) });
    if (count('leaf') < (heroOn ? 10 : 4) + storm) leaf();
    if (storm > 0) storm = Math.max(0, storm - .2);
    for (let i = P.length - 1; i >= 0; i--) {
      const p = P[i];
      p.life--; if (p.life <= 0 || p.y > H + 80 || p.y < -120 || p.x < -120 || p.x > W + 120) { P.splice(i, 1); continue; }
      if (p.k === 'dust') {
        p.ph += .03; p.x += p.vx + Math.sin(p.ph) * .2 + wind * .5; p.y += p.vy;
        const a = Math.min(1, p.life / 120) * (.5 + Math.sin(p.ph * 2) * .3);
        x.globalCompositeOperation = 'lighter';
        x.fillStyle = `rgba(236,196,110,${(a * .14).toFixed(3)})`; x.beginPath(); x.arc(p.x, p.y, p.r * 4, 0, 7); x.fill();
        x.fillStyle = `rgba(255,232,170,${a.toFixed(3)})`; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 7); x.fill();
        x.globalCompositeOperation = 'source-over';
      } else if (p.k === 'leaf') {
        p.ph += .02; p.x += p.vx + Math.sin(p.ph) * .6 + wind * 2; p.y += p.vy; p.a += p.va; drawLeaf(p);
      } else if (p.k === 'spark') {
        p.vx *= .96; p.vy = p.vy * .96 + .12; p.x += p.vx; p.y += p.vy;
        const a = p.life / p.max;
        x.globalCompositeOperation = 'lighter';
        x.strokeStyle = `rgba(255,${200 + 40 * a | 0},140,${a.toFixed(3)})`; x.lineWidth = 1.4;
        x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 3, p.y - p.vy * 3); x.stroke();
        x.globalCompositeOperation = 'source-over';
      } else if (p.k === 'blot') {
        const t = 1 - p.life / p.max; p.x += p.vx * (1 - t); p.y += p.vy * (1 - t);
        x.fillStyle = `rgba(163,34,26,${(.75 * (1 - t)).toFixed(3)})`; x.beginPath(); x.arc(p.x, p.y, p.r * (0.5 + t * .6), 0, 7); x.fill();
      } else if (p.k === 'slash') {
        const t = 1 - p.life / p.max, grow = Math.min(1, t * 3.2), fade = t < .35 ? 1 : 1 - (t - .35) / .65;
        const x1 = p.x - Math.cos(p.a) * p.len / 2, y1 = p.y - Math.sin(p.a) * p.len / 2;
        const x2 = x1 + Math.cos(p.a) * p.len * grow, y2 = y1 + Math.sin(p.a) * p.len * grow;
        const g = x.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, 'rgba(255,240,200,0)'); g.addColorStop(.7, `rgba(255,236,190,${fade})`); g.addColorStop(1, `rgba(255,255,255,${fade})`);
        x.globalCompositeOperation = 'lighter'; x.strokeStyle = g; x.lineCap = 'round';
        x.lineWidth = 2.4 * fade; x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.stroke();
        x.lineWidth = 9 * fade; x.strokeStyle = `rgba(236,200,120,${.12 * fade})`; x.stroke();
        x.globalCompositeOperation = 'source-over';
      } else if (p.k === 'smoke') {
        const t = 1 - p.life / p.max; p.x += p.vx; p.y += p.vy - .3;
        x.fillStyle = `rgba(150,140,128,${(.35 * (1 - t)).toFixed(3)})`; x.beginPath(); x.arc(p.x, p.y, p.r * (1 + t * 2.2), 0, 7); x.fill();
      }
    }
  }
  requestAnimationFrame(frame);
  return {
    set hero(v) { heroOn = v; },
    trail(px, py) { add({ k: 'dust', x: px + R(-4, 4), y: py + R(-4, 4), vx: R(-.3, .3), vy: R(-.6, -.1), r: R(.5, 1.3), life: R(50, 90), l: 1, ph: R(0, 6) }); },
    click(px, py) {
      add({ k: 'slash', x: px, y: py, a: R(-.9, -.3) + (Math.random() > .5 ? Math.PI : 0), len: R(180, 300), life: 34, max: 34 });
      for (let i = 0; i < 18; i++) { const a = R(0, 6.28), s = R(2, 7); add({ k: 'spark', x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 1, life: 40, max: 40 }); }
      for (let i = 0; i < 6; i++) { const a = R(0, 6.28), s = R(.5, 3); add({ k: 'blot', x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: R(1.5, 5), life: 50, max: 50 }); }
    },
    puff(px, py) { for (let i = 0; i < 26; i++) { const a = R(0, 6.28), s = R(.3, 2.2); add({ k: 'smoke', x: px, y: py, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: R(6, 14), life: 70, max: 70 }); } },
    storm() { storm = 90; for (let i = 0; i < 70; i++) leaf(Math.random() > .5); },
    goldRain() { for (let i = 0; i < 220; i++) add({ k: 'dust', x: R(0, W), y: R(-H, 0), vx: R(-.3, .3), vy: R(1, 3), r: R(.8, 2.4), life: 600, l: 1, ph: R(0, 6) }); }
  };
})();

/* ============ CURSOR ============ */
const mouse = { x: innerWidth / 2, y: innerHeight / 2, nx: 0, ny: 0 };
const CL = { Open: '開く', Visit: '訪ねる', Copy: '写す', Unroll: '巻を開く', Index: '目次', Sound: '音', Top: '頂へ', 'Hidden shadows': '隠れた影', 'Anime ver.': 'アニメ版', Read: '読む', Ring: '鳴らす', Filter: '絞る', Find: '見つけた' };
(function cursor() {
  const cur = $('#cursor'), ring = $('.c-ring', cur), dot = $('.c-dot', cur), lab = $('#cLabel');
  let rx = mouse.x, ry = mouse.y, lx = 0, ly = 0;
  addEventListener('mousemove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY; cur.classList.add('live');
    mouse.nx = e.clientX / innerWidth * 2 - 1; mouse.ny = e.clientY / innerHeight * 2 - 1;
    if (FINE && Math.hypot(e.clientX - lx, e.clientY - ly) > 16) { FX.trail(e.clientX, e.clientY); lx = e.clientX; ly = e.clientY; }
  }, { passive: true });
  const HOT = 'a,button,.sc-row,.ema,.panel,.honour,.jiku,[data-cursor]';
  document.addEventListener('mouseover', e => {
    const t = e.target.closest(HOT);
    cur.classList.toggle('hot', !!t);
    const l = t && t.dataset.cursor;
    lab.classList.toggle('on', !!l);
    if (l) lab.textContent = Lang.cur === 'ja' ? (CL[l] || l) : l;
  });
  addEventListener('mousedown', () => cur.classList.add('down'));
  addEventListener('mouseup', () => cur.classList.remove('down'));
  (function loop() {
    rx += (mouse.x - rx) * .18; ry += (mouse.y - ry) * .18;
    dot.style.transform = `translate(${mouse.x}px,${mouse.y}px) rotate(45deg)`;
    ring.style.transform = `translate(${rx}px,${ry}px)`;
    lab.style.transform = `translate(${rx}px,${ry}px)`;
    requestAnimationFrame(loop);
  })();
})();

document.addEventListener('click', e => {
  if (!introDone) return;
  if (e.target.closest('.modal,.menu,[data-setlang]')) return;
  FX.click(e.clientX, e.clientY);
  Snd.shing();
});
document.addEventListener('mouseover', e => {
  const t = e.target.closest('.sc-row,.waza div,.honour,.links a,.rail a,.menu-list a,.filters button');
  if (t && !t.contains(e.relatedTarget)) Snd.koto();
});

/* ============ TOAST ============ */
let toastT;
function toast(k, msg, ms = 3600) {
  const t = $('#toast'); t.innerHTML = `<b>${k}</b><span>${msg}</span>`;
  t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

/* ============ SHADOW CATS ============ */
const CAT = `<svg viewBox="-30 -28 60 34" aria-hidden="true"><path d="M-22 6Q-25-9-17-15L-20-27-9-19Q0-22 9-19L20-27 17-15Q25-9 22 6Z" fill="#050404" stroke="rgba(201,162,75,.5)" stroke-width=".7"/><path d="M-21.5-15H21.5V-11H-21.5Z" fill="#a3221a"/><path d="M20-14Q27-18 31-11M20-12Q26-12 28-5" stroke="#a3221a" stroke-width="2" fill="none" stroke-linecap="round"/><g class="eye"><ellipse cx="-8" cy="-5" rx="3.8" ry="2.7" fill="#f2c94c"/><ellipse cx="-8" cy="-5" rx=".9" ry="2.4" fill="#000"/></g><g class="eye"><ellipse cx="8" cy="-5" rx="3.8" ry="2.7" fill="#f2c94c"/><ellipse cx="8" cy="-5" rx=".9" ry="2.4" fill="#000"/></g></svg>`;
(function shadows() {
  let found = [];
  try { found = JSON.parse(localStorage.getItem('ss-shadows') || '[]'); } catch (e) { found = []; }
  const num = $('#shadowNum');
  const upd = () => { num.textContent = found.length; };
  $$('.shadow-cat').forEach((b, i) => {
    b.innerHTML = CAT; b.dataset.cursor = 'Find';
    b.style.setProperty('--dl', (i * 1.3).toFixed(1) + 's');
    if (found.includes(b.dataset.n)) b.classList.add('found');
    b.addEventListener('click', e => {
      e.stopPropagation();
      if (b.classList.contains('found')) return;
      found.push(b.dataset.n); b.classList.add('found');
      try { localStorage.setItem('ss-shadows', JSON.stringify(found)); } catch (err) { /* ignore */ }
      const r = b.getBoundingClientRect(); FX.puff(r.left + r.width / 2, r.top + r.height / 2);
      upd(); const sc = $('#shadowCount'); sc.classList.remove('bump'); void sc.offsetWidth; sc.classList.add('bump');
      const line = S.shadowLines[found.length - 1];
      toast('影', T(line.en, line.ja), 4200);
      Snd.arp();
      if (found.length === 7) { FX.goldRain(); Snd.taiko(1); }
    });
  });
  $('#shadowCount').addEventListener('click', () => toast('影', T(
    `Seven shadow cats hide in this chronicle. Found: ${found.length}/7. Watch the corners.`,
    `この物語には七匹の影の猫が潜んでいる。発見:${found.length}/7。隅に目を凝らせ。`), 4600));
  upd();
})();

/* ============ copy email ============ */
$('#mailTxt').textContent = S.email;
$('#copyMail').addEventListener('click', async e => {
  e.stopPropagation();
  let ok = false;
  try { await navigator.clipboard.writeText(S.email); ok = true; } catch (err) { ok = false; }
  const r = e.currentTarget.getBoundingClientRect(); FX.click(r.left + 40, r.top + r.height / 2); Snd.taiko(.6);
  toast('文', ok ? T(`Copied ${S.email}. The letter awaits your brush.`, `${S.email} をコピーしました。筆をお執りください。`)
    : T(`Write to ${S.email}`, `${S.email} までお便りを`), 4200);
});

/* ============ RAIL + MENU + JUMPS ============ */
function buildNav() {
  $('#rail').innerHTML = '<i class="rail-fill"></i>' + S.chapters.map(c =>
    `<a href="#${c.id}" data-jump="${c.id}" aria-label="${c.ten}">${c.num}<span>${T(c.ten, c.tja)}</span></a>`).join('');
  $('#menuList').innerHTML = S.chapters.map(c =>
    `<li><a href="#${c.id}" data-jump="${c.id}" data-k="${c.num}"><span class="mn">${c.num}</span><span class="mt">${T(c.ten, c.tja)}</span><span class="ml">${T(c.en, c.ja)}</span></a></li>`).join('');
  $$('#menuList a').forEach(a => a.addEventListener('mouseenter', () => {
    const big = $('#menuBig'); big.textContent = a.dataset.k;
    if (G) gsap.fromTo(big, { opacity: 0, scale: .92 }, { opacity: 1, scale: 1, duration: .6, ease: 'power3.out' });
  }));
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-jump]'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    const id = a.dataset.jump;
    if ($('#menu').classList.contains('open')) toggleMenu(false);
    jump(id);
  });
  $('#menuBtn').addEventListener('click', e => { e.stopPropagation(); toggleMenu(); });
}
function toggleMenu(force) {
  const m = $('#menu'), open = force ?? !m.classList.contains('open');
  m.classList.toggle('open', open); m.setAttribute('aria-hidden', String(!open));
  $('#menuBtn').setAttribute('aria-expanded', String(open));
  if (open) {
    lenis && lenis.stop(); Snd.whoosh();
    $$('#menuList a').forEach((a, i) => a.style.transitionDelay = (.25 + i * .05) + 's');
  } else {
    lenis && lenis.start();
    $$('#menuList a').forEach(a => a.style.transitionDelay = '0s');
  }
}
function jump(id) {
  const el = document.getElementById(id); if (!el) return;
  const go = () => {
    // the hero is pinned: its section top is 0; others use their real document offset
    const y = id === 'prologue' ? 0 : el.getBoundingClientRect().top + scrollY;
    lenis ? lenis.scrollTo(y, { immediate: true, force: true }) : scrollTo(0, y);
    if (G) ScrollTrigger.update();
  };
  if (!G || CALM) { go(); return; }
  const fz = $('#fusuma');
  gsap.timeline()
    .set(fz, { visibility: 'visible' })
    .to('.fz-l', { xPercent: 0, duration: .65, ease: 'power3.inOut' })
    .to('.fz-r', { xPercent: 0, duration: .65, ease: 'power3.inOut' }, '<')
    .add(() => { Snd.taiko(.8); go(); })
    .to('.fz-l', { xPercent: -101, duration: .9, ease: 'power3.inOut', delay: .25 })
    .to('.fz-r', { xPercent: 101, duration: .9, ease: 'power3.inOut' }, '<')
    .set(fz, { visibility: 'hidden' });
}

/* ============ LENIS ============ */
let lenis = null;
function smooth(on) {
  if (!(G && window.Lenis && FINE)) return;
  if (on && !lenis) {
    lenis = new Lenis({ lerp: .085, smoothWheel: true, wheelMultiplier: .9 });
    lenis.on('scroll', ScrollTrigger.update);
    if (!introDone) lenis.stop();
  } else if (!on && lenis) { lenis.destroy(); lenis = null; }
}
if (G && window.Lenis && FINE) { gsap.ticker.add(t => lenis && lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
smooth(!CALM);
if (G) gsap.globalTimeline.timeScale(CALM ? 2.5 : 1);

/* ============ MOTION SWITCH (full ↔ calm) ============ */
(function motionSwitch() {
  const b = $('#motionBtn'); if (!b) return;
  const show = () => { b.classList.toggle('off', CALM); b.setAttribute('aria-pressed', String(!CALM)); };
  show();
  b.addEventListener('click', () => {
    CALM = !CALM;
    try { localStorage.setItem('ss-motion', CALM ? 'calm' : 'full'); } catch (e) { /* ignore */ }
    document.documentElement.classList.toggle('calm', CALM);
    show(); smooth(!CALM);
    if (G) { gsap.globalTimeline.timeScale(CALM ? 2.5 : 1); ScrollTrigger.refresh(); }
    toast('動', CALM ? T('Calm motion: gentler animations, no drifting particles.', '静の型：動きを穏やかに。') : T('Full motion: the chronicle in all its movement.', '動の型：物語を存分に。'));
  });
})();
let rsT; const refreshSoon = () => { if (!G) return; clearTimeout(rsT); rsT = setTimeout(() => ScrollTrigger.refresh(), 120); };

/* ============ SCROLL STORY ============ */
function story() {
  if (!G) return;
  const L = id => $(id).parentElement;
  const lines = $$('.narr-line');

  // ---- Prologue: pinned narration + camera push into the moon
  const tl = gsap.timeline({ scrollTrigger: { trigger: '#prologue', start: 'top top', end: () => '+=' + (isMobile() ? 260 : 340) + '%', pin: true, scrub: 1, anticipatePin: 1,
    onLeave: () => FX.hero = false, onEnterBack: () => FX.hero = true } });
  tl.to('#heroCopy', { y: -90, opacity: 0, filter: 'blur(10px)', duration: 1, ease: 'power2.in' }, 0)
    .to('#scrollCue', { opacity: 0, duration: .3 }, 0)
    .to(L('#svgMoon'), { yPercent: -7, duration: 10, ease: 'none' }, 0)
    .to(L('#svgKumo'), { xPercent: -4, duration: 10, ease: 'none' }, 0)
    .to(L('#svgFar'), { scale: 1.05, duration: 10, ease: 'none' }, 0)
    .to(L('#svgCastle'), { scale: 1.1, xPercent: 2, duration: 10, ease: 'none' }, 0)
    .to(L('#svgNear'), { scale: 1.22, yPercent: 4, duration: 10, ease: 'none' }, 0);
  lines.forEach((ln, i) => {
    const s = .9 + i * 2.1, last = i === lines.length - 1;
    tl.fromTo(ln, { opacity: 0, y: 30 }, { opacity: 1, y: 0, duration: .35 }, s);
    $$('.l-en .w', ln).length && tl.to($$('.l-en .w', ln), { opacity: 1, stagger: .07, duration: .3 }, s + .05);
    $$('.l-ja .w', ln).length && tl.to($$('.l-ja .w', ln), { opacity: 1, stagger: .04, duration: .3 }, s + .05);
    if (!last) tl.to(ln, { opacity: 0, y: -30, filter: 'blur(6px)', duration: .45 }, s + 1.65);
  });
  tl.to('#scene', { scale: 1.9, duration: 2.2, ease: 'power2.in' }, 8.1)
    .to('#heroShade', { opacity: 1, duration: 1.2 }, 9)
    .to(lines[lines.length - 1], { opacity: 0, scale: .96, duration: .6 }, 9.5);

  // One-shot reveals use IntersectionObserver. It is reliable on iOS Safari, where
  // scroll-position maths can drift with the collapsing toolbar.
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    io.unobserve(e.target); const f = e.target.__rv; e.target.__rv = null; if (f) f();
  }), { rootMargin: '0px 0px -10% 0px' });
  const onSee = (el, fn) => { if (!el) return; el.__rv = fn; io.observe(el); };
  let q = 0, qT;
  const lag = () => { clearTimeout(qT); qT = setTimeout(() => { q = 0; }, 150); return Math.min(q++, 8) * .07; };
  const seeFrom = (el, vars, trigger = el) => { const t = gsap.from(el, { ...vars, paused: true }); onSee(trigger, () => gsap.delayedCall(lag(), () => t.play())); };
  const seeTl = (trigger, build, cb) => { const tl = build(gsap.timeline({ paused: true })); onSee(trigger, () => { cb && cb(); tl.play(); }); };

  // ---- Chapter heads
  $$('.ch-head').forEach(h => seeTl(h, tl => tl
    .add(() => $('.ch-num', h).classList.add('in'))
    .from($$('.ch-label', h), { opacity: 0, x: -20, duration: .8 }, .1)
    .from($$('.ch-title .w>span', h), { yPercent: 115, duration: 1.1, stagger: .06, ease: 'expo.out' }, .15)
    .from($('.ch-line', h), { scaleX: 0, duration: 1.4, ease: 'expo.inOut' }, .3)
    .from($('.ch-seal', h), { scale: 2.6, rotation: -30, opacity: 0, duration: .5, ease: 'power4.in' }, .7)
    .to(h, { x: 3, duration: .05, repeat: 3, yoyo: true }, 1.2), () => Snd.taiko(.55)));

  // ---- Chapter I: lede, stats, emaki
  seeFrom($('#path .lede'), { opacity: 0, y: 40, duration: 1.2, clearProps: 'opacity,transform' });
  onSee($('#stats'), () => {
    $$('#stats b').forEach(b => { const o = { v: 0 }; gsap.to(o, { v: +b.dataset.to, duration: 2.2, ease: 'power3.out', onUpdate: () => b.textContent = Math.round(o.v) }); });
    gsap.from('.stat', { opacity: 0, y: 30, stagger: .12, duration: 1, clearProps: 'opacity,transform' });
  });

  const mm = gsap.matchMedia();
  mm.add('(min-width: 901px)', () => {
    const track = $('#emakiTrack');
    layoutEmakiPath();
    const dist = () => track.scrollWidth - innerWidth;
    const ink = $('#emakiInk');
    const ht = gsap.timeline({ scrollTrigger: { trigger: '#emaki', start: 'top top', end: () => '+=' + dist(), pin: '.emaki-view', scrub: 1, invalidateOnRefresh: true,
      onRefresh: layoutEmakiPath } });
    ht.to(track, { x: () => -dist(), ease: 'none', duration: 1 }, 0)
      .fromTo(ink, { strokeDashoffset: () => +ink.dataset.len }, { strokeDashoffset: 0, ease: 'none', duration: 1 }, 0)
      .fromTo('#walker', { x: () => innerWidth * .08 }, { x: () => innerWidth * .92 - 60, ease: 'none', duration: 1 }, 0);
    gsap.to('#walker img', { y: -4, duration: .35, repeat: -1, yoyo: true, ease: 'sine.inOut' });
    $$('.station').forEach(st => {
      gsap.from(st.children, { opacity: 0, y: 26, stagger: .06, duration: .8, ease: 'power3.out',
        scrollTrigger: { trigger: st, containerAnimation: ht, start: 'left 82%', toggleActions: 'play none none reverse' } });
    });
    // ---- Chapter II: folding screen unfolds
    const panels = $$('.panel');
    gsap.fromTo(panels, { rotationY: i => (i % 2 ? -78 : 78), z: -120, opacity: .35 },
      { rotationY: i => (i % 2 ? -9 : 9), z: 0, opacity: 1, ease: 'power2.out', stagger: .04,
        scrollTrigger: { trigger: '.byobu-stage', start: 'top 85%', end: 'top 20%', scrub: 1 } });
    return () => gsap.set(panels, { clearProps: 'all' });
  });
  mm.add('(max-width: 900px)', () => {
    $$('.station').forEach(st => seeFrom(st, { opacity: 0, y: 40, duration: .9, clearProps: 'opacity,transform' }));
    $$('.panel').forEach(p => seeFrom(p, { opacity: 0, rotationX: -30, y: 40, duration: 1, clearProps: 'opacity,transform' }));
  });
  $$('.art-k').forEach(k => seeFrom(k, { scale: .6, opacity: 0, duration: 1, ease: 'back.out(2)', clearProps: 'opacity,transform' }));

  // ---- Interludes: words light up. Scrubbed with a mouse; a timed reveal on touch screens.
  $$('[data-words]').forEach(sec => {
    ['.l-en .w', '.l-ja .w'].forEach(sel => {
      const w = $$(sel, sec);
      if (!w.length) return;
      if (FINE) gsap.to(w, { opacity: 1, stagger: .1, ease: 'none', scrollTrigger: { trigger: sec, start: 'top 70%', end: 'center 45%', scrub: 1 } });
      else onSee($('p', sec), () => gsap.to(w, { opacity: 1, stagger: .08, duration: .6, ease: 'power1.out' }));
    });
    gsap.fromTo($('p', sec), { scale: .94 }, { scale: 1.04, ease: 'none', scrollTrigger: { trigger: sec, start: 'top bottom', end: 'bottom top', scrub: true } });
  });

  gsap.fromTo('.int-bg img', { yPercent: -4, scale: 1.1 }, { yPercent: 4, scale: 1, ease: 'none', scrollTrigger: { trigger: '.int-scene', start: 'top bottom', end: 'bottom top', scrub: true } });
  gsap.fromTo('.int-bg', { clipPath: 'inset(12% 0 12% 0)' }, { clipPath: 'inset(0% 0 0% 0)', ease: 'none', scrollTrigger: { trigger: '.int-scene', start: 'top bottom', end: 'top 20%', scrub: true } });

  // ---- Chapter III: scrolls
  $$('.sc-row').forEach(r => seeFrom(r, { opacity: 0, x: -40, duration: .9, ease: 'power3.out', clearProps: 'opacity,transform' }));

  // ---- Chapter IV: seals stamp down
  $$('.honour').forEach(h => seeTl(h, tl => tl
    .from(h, { opacity: 0, y: 50, duration: .9, ease: 'power3.out', clearProps: 'opacity,transform' })
    .from($('.hanko', h), { scale: 2.8, rotation: -28, opacity: 0, duration: .42, ease: 'power4.in',
      onComplete: () => { h.classList.add('stamped'); Snd.taiko(.35); gsap.fromTo(h, { x: -4 }, { x: 0, duration: .4, ease: 'elastic.out(1,.3)' }); } }, '-=.4')));

  // ---- Chapter V: ema drop onto their hooks
  $$('.ema').forEach(m => seeFrom(m, { y: -60, rotation: () => gsap.utils.random(-14, 14), opacity: 0, duration: 1.6, ease: 'elastic.out(1,.4)', clearProps: 'opacity,transform' }));
  gsap.to('#cities', { xPercent: -8, ease: 'none', scrollTrigger: { trigger: '.cities', start: 'top bottom', end: 'bottom top', scrub: true } });

  // ---- Chapter VI: blades are drawn
  $$('.katana').forEach((k, i) => seeTl(k, tl => tl
    .from($('.k-name', k), { opacity: 0, x: -30, duration: .8 }, 0)
    .from($('.blade', k), { scaleX: 0, duration: 1.3, ease: 'expo.out' }, .1 + (FINE ? i * .18 : 0))
    .from($('.k-val', k), { opacity: 0, x: -10, duration: .6 }, '-=.6'), () => setTimeout(() => Snd.shing(), FINE ? i * 180 : 0)));
  $$('.waza div, .certs li').forEach(el => seeFrom(el, { opacity: 0, y: 24, duration: .8, clearProps: 'opacity,transform' }));

  // ---- Chapter VII: hanging scrolls unroll
  $$('.jiku').forEach(j => seeFrom($('.jiku-in', j), { clipPath: 'inset(0 0 100% 0)', duration: 1.6, ease: 'expo.inOut', clearProps: 'clipPath' }, j));

  // ---- Epilogue
  seeFrom($('.epi-en'), { scale: 1.4, opacity: 0, filter: 'blur(20px)', duration: 2, ease: 'expo.out', clearProps: 'all' });
  $$('.epi-copy > *').forEach(el => seeFrom(el, { opacity: 0, y: 30, duration: 1, clearProps: 'opacity,transform' }));
  gsap.fromTo('.fin-sun, .fin-halo', { attr: { cy: 640 } }, { attr: { cy: 470 }, ease: 'none', scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: 1 } });
  gsap.fromTo('.fin-walker', { x: -620 }, { x: 0, ease: 'none', scrollTrigger: { trigger: '.finale', start: 'top bottom', end: 'bottom bottom', scrub: 1 } });
  onSee($('.fin-seal'), () => gsap.fromTo('.fin-seal', { scale: 3, rotation: -40, opacity: 0 }, { scale: 1, rotation: -5, opacity: 1, duration: .45, delay: .4, ease: 'power4.in', onComplete: () => Snd.taiko(.9) }));

  // ---- tilt on honour cards
  if (FINE) $$('[data-tilt]').forEach(c => {
    c.addEventListener('mousemove', e => { const r = c.getBoundingClientRect(); const px = (e.clientX - r.left) / r.width - .5, py = (e.clientY - r.top) / r.height - .5;
      gsap.to(c, { rotationY: px * 10, rotationX: -py * 10, transformPerspective: 900, duration: .5, ease: 'power2.out' }); });
    c.addEventListener('mouseleave', () => gsap.to(c, { rotationY: 0, rotationX: 0, duration: 1, ease: 'elastic.out(1,.4)' }));
  });

  // ---- rail + nav state
  $$('#story section[data-ch]').forEach(sec => {
    ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => {
      if (!s.isActive) return;
      const id = sec.id;
      $$('#rail a').forEach(a => a.classList.toggle('on', a.dataset.jump === id));
    } });
  });
  let lastY = 0;
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => {
    const y = s.scroll();
    $('#rail').style.setProperty('--rp', s.progress.toFixed(4));
    $('#rail').classList.toggle('on', y > innerHeight * .6);
    const nav = $('#nav');
    nav.classList.toggle('solid', y > 80);
    nav.classList.toggle('hide', y > innerHeight * 1.2 && y > lastY + 2 && !$('#menu').classList.contains('open'));
    if (y < lastY - 2) nav.classList.remove('hide');
    lastY = y;
  } });

  addEventListener('load', refreshSoon);
  if (document.fonts) document.fonts.ready.then(refreshSoon);
}

/* ============ mouse parallax on the hero layers ============ */
(function parallax() {
  const ly = $$('.ly[data-d]');
  let cx = 0, cy = 0;
  (function loop() {
    const tx = CALM ? 0 : mouse.nx, ty = CALM ? 0 : mouse.ny;
    cx += (tx - cx) * .05; cy += (ty - cy) * .05;
    ly.forEach(l => { const d = +l.dataset.d * 620; l.style.translate = `${(-cx * d).toFixed(1)}px ${(-cy * d * .5).toFixed(1)}px`; });
    requestAnimationFrame(loop);
  })();
})();

/* ============ KONAMI → maple storm ============ */
(function konami() {
  const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let i = 0;
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeScroll(); if ($('#menu').classList.contains('open')) toggleMenu(false); }
    i = (e.key === code[i] || e.key.toLowerCase() === code[i]) ? i + 1 : (e.key === code[0] ? 1 : 0);
    if (i === code.length) { i = 0; FX.storm(); Snd.arp(); toast('紅', T('A storm of maple leaves. The way of the hidden code is yours.', '紅葉の嵐。隠された技を会得した。')); }
  });
})();

/* ============ INTRO CEREMONY ============ */
function intro(done) {
  const finish = () => { introDone = true; $('#intro').remove(); document.body.classList.remove('locked'); lenis && lenis.start(); done(); };
  document.body.classList.add('locked');
  lenis && lenis.stop();
  if (!G) { $('#gate').style.cssText = 'opacity:1;visibility:visible'; $('.intro-name').style.clipPath = 'none'; }
  let seen = false; try { seen = !!sessionStorage.getItem('ss-seen'); sessionStorage.setItem('ss-seen', '1'); } catch (e) { /* ignore */ }
  const k = seen ? .4 : 1;
  const enter = sound => {
    if (enter.done) return; enter.done = true;
    Snd.set(sound);
    if (!G) { finish(); return; }
    Snd.taiko(1);
    setTimeout(() => Snd.shing(), 260);
    gsap.timeline({ onComplete: finish })
      .to('#introStage', { opacity: 0, scale: .96, filter: 'blur(8px)', duration: .6, ease: 'power2.in' })
      .to('#incense', { opacity: 0, duration: .3 }, 0)
      .to('.door-l', { xPercent: -100, duration: 1.7, ease: 'expo.inOut' }, .35)
      .to('.door-r', { xPercent: 100, duration: 1.7, ease: 'expo.inOut' }, .35)
      .add(() => heroIn(), .6);
  };
  $('#enterSound').addEventListener('click', e => { e.stopPropagation(); enter(true); });
  $('#enterSilent').addEventListener('click', e => { e.stopPropagation(); enter(false); });
  addEventListener('keydown', function kd(e) { if (e.key === 'Enter' && gateOpen && !enter.done) { removeEventListener('keydown', kd); enter(false); } });
  let gateOpen = !G;
  if (!G) return;

  const km = $('.intro-kamon svg');
  const parts = $$('circle, path', km);
  parts.forEach(p => { let len = 300; try { len = p.getTotalLength(); } catch (e) { /* ignore */ } p.style.strokeDasharray = len; p.style.strokeDashoffset = len; });
  gsap.set($$('.km-fill', km), { fillOpacity: 0 });
  const inc = $('#incense'), num = $('#incNum'), prog = { p: 0 };
  gsap.set(['.door-l', '.door-r'], { xPercent: 0 });
  gsap.set('#introBlade', { scaleX: 0, transformOrigin: 'left center' });
  gsap.set('.fz-l', { xPercent: -101 }); gsap.set('.fz-r', { xPercent: 101 });
  gsap.to(prog, { p: 1, duration: 3.4 * k, ease: 'power1.inOut', onUpdate: () => { inc.style.setProperty('--p', prog.p); num.textContent = Math.round(prog.p * 100); } });
  gsap.timeline({ delay: .2 })
    .to(parts, { strokeDashoffset: 0, duration: 1.6 * k, stagger: .07 * k, ease: 'power2.inOut' })
    .to($$('.km-fill', km), { fillOpacity: 1, duration: .8 * k }, '-=.6')
    .fromTo('#introKicker', { opacity: 0, letterSpacing: '1.4em' }, { opacity: 1, letterSpacing: '.6em', duration: 1.4 * k, ease: 'expo.out' }, '-=.9')
    .to('#introBlade', { scaleX: 1, duration: .9 * k, ease: 'expo.inOut' }, '-=.6')
    .to('.intro-name', { clipPath: 'inset(0 0% 0 0)', duration: .9 * k, ease: 'expo.inOut' }, '<')
    .fromTo('.glint', { x: 0, opacity: 0 }, { x: () => $('#introBlade').offsetWidth - 140, opacity: 1, duration: .7 * k, ease: 'power2.inOut' }, '-=.3')
    .to('.glint', { opacity: 0, duration: .3 })
    .to('#incense', { opacity: 0, duration: .5 }, '-=.2')
    .fromTo('#gate', { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .9, ease: 'expo.out', onComplete: () => { gateOpen = true; $('#enterSound').focus({ preventScroll: true }); } }, '-=.2');
}

function heroIn() {
  if (!G) return;
  gsap.from('#scene', { scale: 1.3, duration: 3.4, ease: 'expo.out' });
  gsap.from('.hero-title .ch', { yPercent: 120, opacity: 0, rotation: 10, stagger: .07, duration: 1.6, ease: 'expo.out', delay: .5 });
  gsap.from(['.hero-kicker', '.hero-sub', '.hero-vert', '#scrollCue'], { opacity: 0, y: 24, stagger: .14, duration: 1.3, delay: 1.1, ease: 'power3.out' });
}

/* ============ BOOT ============ */
Lang.apply(Lang.cur);
buildScene();
buildFinale();
renderHeads();
renderNarration();
renderStats();
renderEmaki();
renderByobu();
renderScrolls();
renderSeals();
renderPilgrim();
renderArsenal();
renderWords();
swing();
buildNav();
$('#yr').textContent = new Date().getFullYear();
if (innerWidth < 700) $$('.ly-svg').forEach(s => s.setAttribute('viewBox', '660 0 800 900'));
story();
intro(() => { Lang.knob(); refreshSoon(); });
})();
