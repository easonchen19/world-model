/* Interactive resume engine. Content lives in data.js; nothing here is specific to one person. */
(() => {
  'use strict';
  const R = window.RESUME;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const NS = 'http://www.w3.org/2000/svg';
  const XLINK = 'http://www.w3.org/1999/xlink';
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const MOBILE = matchMedia('(max-width: 980px)');
  const SANS = getComputedStyle(document.documentElement).getPropertyValue('--sans') || 'system-ui, sans-serif';
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  let uidN = 0; const uid = p => `${p}${++uidN}`;

  /* ── time ───────────────────────────────────────────── */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const ym = s => { const [y, m] = s.split('-').map(Number); return y * 12 + m - 1; };
  const NOW = new Date().getFullYear() * 12 + new Date().getMonth();
  const startM = r => ym(r.start);
  const endM = r => (r.end ? ym(r.end) : NOW);
  const months = r => endM(r) - startM(r) + 1;
  const fmt = s => (s ? `${MON[ym(s) % 12]}, ${Math.floor(ym(s) / 12)}` : 'Present');
  const fmtM = m => `${MON[m % 12]} ${Math.floor(m / 12)}`;
  const span = n => [Math.floor(n / 12) && `${Math.floor(n / 12)} yr${n >= 24 ? 's' : ''}`, n % 12 && `${n % 12} mo`].filter(Boolean).join(' ') || '< 1 mo';

  /* ── index the content ──────────────────────────────── */
  const KIND = {};
  Object.keys(R.skills).forEach(id => (KIND[id] = 'skill'));
  Object.keys(R.metrics).forEach(id => (KIND[id] = 'metric'));
  Object.keys(R.concepts).forEach(id => (KIND[id] = 'concept'));
  const CLS = { skill: 'stack', metric: 'impact', concept: 'project' };
  const ROLE = Object.fromEntries(R.roles.map(r => [r.id, r]));
  const TOKEN = /\{([^}|]+)(?:\|([^}]+))?\}/g;
  const tokId = (text, id) => (id || text).trim().toLowerCase();

  const places = {};       // keyword id -> [{ role, bi }]
  const bulletKeys = {};   // `${role}:${bi}` -> [ids]
  const roleSkills = {}, roleMetrics = {}, roleConcepts = {};
  R.roles.forEach(r => {
    roleSkills[r.id] = new Set(); roleMetrics[r.id] = []; roleConcepts[r.id] = [];
    r.bullets.forEach((b, bi) => {
      const keys = (bulletKeys[`${r.id}:${bi}`] = []);
      for (const m of b.matchAll(TOKEN)) {
        const id = tokId(m[1], m[2]);
        if (!KIND[id]) { console.warn(`[resume] "${id}" is not defined in data.js`); continue; }
        keys.push(id);
        (places[id] ||= []).push({ role: r.id, bi });
        if (KIND[id] === 'skill') roleSkills[r.id].add(id);
        if (KIND[id] === 'metric' && !roleMetrics[r.id].includes(id)) roleMetrics[r.id].push(id);
        if (KIND[id] === 'concept' && !roleConcepts[r.id].includes(id)) roleConcepts[r.id].push(id);
      }
    });
  });
  const skillRoles = id => R.roles.filter(r => roleSkills[r.id].has(id)).map(r => r.id);
  const homeRole = id => (places[id] ? ROLE[places[id][0].role] : null);
  const groupOf = id => R.groups.find(g => g.id === R.skills[id].group);
  const pairedWith = id => {
    const n = {};
    skillRoles(id).forEach(r => roleSkills[r].forEach(s => { if (s !== id) n[s] = (n[s] || 0) + 1; }));
    return Object.keys(n).sort((a, b) => n[b] - n[a] || R.skills[a].label.localeCompare(R.skills[b].label));
  };
  const labelOf = (kind, id) => kind === 'skill' ? R.skills[id].label : kind === 'metric' ? `${R.metrics[id].value} ${R.metrics[id].label}` : kind === 'concept' ? R.concepts[id].label : ROLE[id].company;

  /* ── bullets ────────────────────────────────────────── */
  const CLIPS = R.clips || {};   // Stage 2: view id -> video clip (media/clips.js, generated)
  const rich = b => esc(b).replace(TOKEN, (_, t, i) => {
    const id = tokId(t, i);
    return KIND[id] ? `<span class="k k-${CLS[KIND[id]]}${CLIPS[`${KIND[id]}:${id}`] ? ' has-clip' : ''}" data-v="${KIND[id]}:${id}" data-k="${id}" tabindex="0" role="button">${t}</span>` : t;
  });
  const plain = (b, focus) => esc(b).replace(TOKEN, (_, t, i) => (tokId(t, i) === focus ? `<mark>${t}</mark>` : t));

  /* ── paper ──────────────────────────────────────────── */
  const paper = $('#paper');
  function renderPaper() {
    const p = R.person;
    const contact = [
      p.email && `<a href="mailto:${esc(p.email)}">${esc(p.email)}</a>`,
      p.linkedin && `<a href="${esc(p.linkedin)}" target="_blank" rel="noopener">LinkedIn</a>`,
      p.location && esc(p.location),
    ].filter(Boolean).join('<span class="sep">◇</span>');
    const roles = R.roles.map(r => `
      <section class="role" data-role="${r.id}" id="role-${r.id}">
        <div class="role-head${CLIPS[`role:${r.id}`] ? ' has-clip' : ''}" data-v="role:${r.id}" tabindex="0" role="button">
          <div class="row"><span class="co">${esc(r.company)}</span><span>${fmt(r.start)} – ${fmt(r.end)}</span></div>
          <div class="row it"><span>${esc(r.title)}</span><span>${esc(r.location)}</span></div>
        </div>
        <ul>${r.bullets.map((b, bi) => `<li id="b-${r.id}-${bi}">${rich(b)}</li>`).join('')}</ul>
      </section>`).join('');
    const edu = R.education.map(e => `
      <div class="edu">
        <div class="row"><b>${esc(e.school)} ${esc(e.note || '')}</b><i>${esc(e.dateLabel)}</i></div>
        ${e.detail || e.honor ? `<div class="row"><span>${esc(e.detail || '')}</span><i>${esc(e.honor || '')}</i></div>` : ''}
      </div>`).join('');
    paper.innerHTML = `
      <header class="p-head"><h1>${esc(p.name)}</h1><div class="contact">${contact}</div></header>
      <h2 class="sec">Experience</h2>${roles}
      <h2 class="sec">Education</h2>${edu}`;

    if (!RM) {
      $$('.k', paper).forEach((el, i) => el.style.setProperty('--d', `${Math.min(i * 24, 1700)}ms`));
      paper.classList.add('intro');
      setTimeout(() => paper.classList.remove('intro'), 2600);
    }
  }

  function renderLegend() {
    const ids = kind => Object.keys(KIND).filter(k => KIND[k] === kind && places[k]).join(',');
    $('#legend').innerHTML = `
      <span class="lg lg-impact" data-lk="${ids('metric')}"><span class="lg-label">Impact</span></span>
      <span class="lg lg-stack" data-lk="${ids('skill')}"><span class="lg-label">Stack</span></span>
      <span class="lg lg-project" data-lk="${ids('concept')}"><span class="lg-label">Project</span></span>
      <span class="hint">Hover to preview${Object.keys(CLIPS).length ? ' · <span class="has-clip-key" aria-hidden="true"></span> has video' : ''} · click to pin · Esc to reset</span>`;
  }

  /* ── svg helpers ────────────────────────────────────── */
  function el(tag, attrs, parent) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) n.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(n);
    return n;
  }
  function txt(parent, x, y, s, cls, anchor, size) {
    const t = el('text', { x, y, class: cls, 'text-anchor': anchor || 'start', 'font-size': size }, parent);
    t.textContent = s;
    return t;
  }
  const svgRoot = (host, W, H, cls) => el('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, class: `chart ${cls || ''}`, role: 'img' }, host);
  const measure = document.createElement('canvas').getContext('2d');
  const tw = (s, size, weight = 500) => { measure.font = `${weight} ${size}px ${SANS}`; return measure.measureText(s).width; };
  const widthOf = host => Math.max(260, Math.floor(host.clientWidth || 420));
  function packet(parent, pathId, dur, begin) {
    const c = el('circle', { r: 2.6, class: 'packet', opacity: 0 }, parent);
    const am = el('animateMotion', { dur: `${dur}s`, begin: `${begin}s`, repeatCount: 'indefinite' }, c);
    const mp = el('mpath', {}, am);
    mp.setAttributeNS(XLINK, 'xlink:href', `#${pathId}`);
    mp.setAttribute('href', `#${pathId}`);
    el('animate', { attributeName: 'opacity', values: '0;1;1;0', keyTimes: '0;.15;.8;1', dur: `${dur}s`, begin: `${begin}s`, repeatCount: 'indefinite' }, c);
    return c;
  }

  /* ── charts ─────────────────────────────────────────── */
  function gantt(host, opts = {}) {
    const W = widthOf(host), labelW = 86, padR = 12, rowH = 24, top = 4;
    const rows = R.roles, H = top + (rows.length + 1) * rowH + 24;
    const lo = Math.min(...R.roles.map(startM), ...R.education.map(e => ym(e.date))) - 4, hi = NOW + 3;
    const x = m => labelW + ((m - lo) / (hi - lo)) * (W - labelW - padR);
    const s = svgRoot(host, W, H);
    const years = [];
    for (let y = Math.ceil(lo / 12); y * 12 <= NOW; y++) years.push(y);
    const short = (x(24) - x(0)) / 2 < 34;
    years.forEach(y => {
      el('line', { x1: x(y * 12), x2: x(y * 12), y1: top, y2: H - 20, class: 'grid' }, s);
      txt(s, x(y * 12), H - 6, short ? `’${String(y).slice(2)}` : String(y), 'tick', 'middle');
    });
    el('line', { x1: x(NOW + 1), x2: x(NOW + 1), y1: top, y2: H - 20, class: 'now' }, s);
    rows.forEach((r, i) => {
      const y = top + i * rowH, faded = opts.highlight && !opts.highlight.has(r.id);
      const g = el('g', {
        class: `bar${faded ? ' faded' : ''}`, 'data-v': `role:${r.id}`, tabindex: 0, role: 'button',
        'data-tip': `<b>${esc(r.company)}</b><br><span class="m">${esc(r.title)}<br>${fmt(r.start)} – ${fmt(r.end)} · ${span(months(r))}</span>`,
      }, s);
      el('rect', { x: 0, y, width: W, height: rowH, class: 'hit' }, g);
      txt(g, labelW - 10, y + rowH / 2 + 4, r.short, 'rowlabel', 'end');
      el('rect', { x: x(startM(r)), y: y + 6, width: Math.max(4, x(endM(r) + 1) - x(startM(r))), height: rowH - 12, rx: 3, class: 'bar-fill grow', style: `animation-delay:${i * 70}ms` }, g);
    });
    const ey = top + rows.length * rowH;
    txt(s, labelW - 10, ey + rowH / 2 + 4, 'Education', 'rowlabel', 'end');
    R.education.forEach(e => {
      const cx = x(ym(e.date)), cy = ey + rowH / 2, d = 5;
      const g = el('g', { 'data-tip': `<b>${esc(e.school)}</b> ${esc(e.note || '')}<br><span class="m">${esc(e.dateLabel)}${e.detail ? ' · ' + esc(e.detail) : ''}</span>` }, s);
      el('rect', { x: cx - 9, y: cy - 9, width: 18, height: 18, class: 'hit' }, g);
      el('path', { d: `M${cx},${cy - d}L${cx + d},${cy}L${cx},${cy + d}L${cx - d},${cy}Z`, class: 'edu-mark' }, g);
    });
  }

  const RAMP = ['#1757ac', '#2370cd', '#338ced', '#6aabf1', '#9dc8f7']; // one hue, low → high, stepped for the dark surface
  function heatmap(host) {
    const W = widthOf(host), labelW = 104, headH = 22, ch = 26;
    const cols = [...R.roles].sort((a, b) => startM(a) - startM(b));
    const cw = (W - labelW) / cols.length, H = headH + R.groups.length * ch;
    const s = svgRoot(host, W, H, 'heat');
    let max = 1;
    cols.forEach((r, j) => txt(s, labelW + j * cw + cw / 2, 13, r.abbr || r.short, 'collabel', 'middle'));
    R.groups.forEach((g, i) => {
      const y = headH + i * ch;
      txt(s, 0, y + ch / 2 + 4, g.label, 'rowlabel');
      cols.forEach((r, j) => {
        const list = [...roleSkills[r.id]].filter(id => R.skills[id].group === g.id);
        const n = list.length; max = Math.max(max, n);
        const c = el('g', {
          class: `cell${n ? '' : ' zero'}`, 'data-v': `role:${r.id}`, 'data-lk': list.join(','), 'data-lr': r.id,
          'data-tip': `<b>${esc(r.short)} · ${esc(g.label)}</b><br><span class="m">${n ? list.map(id => esc(R.skills[id].label)).join(', ') : 'None named'}</span>`,
        }, s);
        const fill = n ? RAMP[Math.min(n, RAMP.length) - 1] : null;
        el('rect', { x: labelW + j * cw + 1.5, y: y + 1.5, width: cw - 3, height: ch - 3, rx: 4, fill }, c);
        if (n) txt(c, labelW + j * cw + cw / 2, y + ch / 2 + 4, String(n), 'cnum', 'middle').setAttribute('fill', n >= 4 ? '#0b0d12' : '#fff');
      });
    });
    const scale = document.createElement('div');
    scale.className = 'scale';
    scale.innerHTML = `<span>Technologies named:</span>${RAMP.slice(0, max).map((c, i) => `<i style="background:${c}" title="${i + 1}"></i>`).join('')}<span>1 → ${max}</span>`;
    host.appendChild(scale);
  }

  function flow(host, spec) {
    const W = widthOf(host), labelW = 68, rowH = 64, nodeH = 30, top = 4;
    const st = spec.stages, H = top + (st.length - 1) * rowH + nodeH + 6;
    const s = svgRoot(host, W, H, 'flow');
    const gE = el('g', {}, s), gP = el('g', {}, s), gN = el('g', {}, s);
    const pos = st.map((stage, i) => {
      const n = stage.nodes.length, gap = 8, avail = W - labelW;
      const w = Math.min(180, (avail - gap * (n - 1)) / n);
      const x0 = labelW + (avail - (n * w + gap * (n - 1))) / 2, y = top + i * rowH;
      txt(gN, 0, y + nodeH / 2 + 3.5, stage.label.toUpperCase(), 'slabel');
      return stage.nodes.map((raw, j) => { const [label, sk] = raw.split('|'); return { x: x0 + j * (w + gap), y, w, label, sk }; });
    });
    for (let i = 0; i < pos.length - 1; i++) for (const a of pos[i]) for (const b of pos[i + 1]) {
      const ax = a.x + a.w / 2, ay = a.y + nodeH, bx = b.x + b.w / 2, by = b.y, id = uid('fp');
      el('path', { id, d: `M${ax},${ay} C${ax},${ay + 22} ${bx},${by - 22} ${bx},${by}`, class: 'edge' }, gE);
      if (!RM) packet(gP, id, 1.9, -(Math.random() * 1.9).toFixed(2));
    }
    pos.flat().forEach(nd => {
      const link = nd.sk && R.skills[nd.sk];
      const g = el('g', { class: `node${link ? ' link' : ''}` }, gN);
      if (link) { g.setAttribute('data-v', `skill:${nd.sk}`); g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); }
      el('rect', { x: nd.x, y: nd.y, width: nd.w, height: nodeH, rx: 7 }, g);
      const room = nd.w - (link ? 34 : 14);
      let fs = 11.5, label = nd.label;
      while (fs > 9.5 && tw(label, fs) > room) fs -= 0.5;
      if (tw(label, fs) > room) { while (label.length > 3 && tw(label + '…', fs) > room) label = label.slice(0, -1); label += '…'; }
      const cx = nd.x + nd.w / 2 + (link ? 8 : 0), ix = cx - tw(label, fs) / 2 - 12, cy = nd.y + nodeH / 2;
      if (link && link.logo) { el('circle', { cx: ix, cy, r: 8, fill: '#fff' }, g); svgImage(g, link.logo, ix - 5.5, cy - 5.5, 11); }
      else if (link) el('circle', { cx: ix, cy, r: 3, class: 'ndot' }, g);
      txt(g, cx, nd.y + nodeH / 2 + fs * 0.36, label, 'nlabel', 'middle', fs);
      if (label !== nd.label) g.setAttribute('data-tip', esc(nd.label));
    });
  }

  function fanout(host, spec) {
    const W = widthOf(host), H = 196, sx = W / 2, sw = 118, sh = 30, sy = 4, n = spec.clients;
    const s = svgRoot(host, W, H, 'flow');
    const gE = el('g', {}, s), gP = el('g', {}, s), gN = el('g', {}, s);
    const clients = Array.from({ length: n }, (_, i) => {
      const t = i / (n - 1), x = 22 + t * (W - 44), y = 150 + Math.sin(t * Math.PI) * 26, id = uid('fo');
      const path = el('path', { id, d: `M${sx},${sy + sh} C${sx},${sy + sh + 60} ${x},${y - 70} ${x},${y - 11}`, class: 'edge' }, gE);
      const pk = RM ? null : packet(gP, id, 1.6, -((i * 0.21) % 1.6).toFixed(2));
      const g = el('g', { class: 'client' }, gN);
      el('circle', { cx: x, cy: y, r: 9 }, g);
      el('circle', { cx: x, cy: y, r: 3, class: 'core' }, g);
      return { parts: [path, pk, g].filter(Boolean), on: true };
    });
    const src = el('g', { class: 'node' }, gN);
    el('rect', { x: sx - sw / 2, y: sy, width: sw, height: sh, rx: 7 }, src);
    txt(src, sx, sy + sh / 2 + 4, spec.source, 'nlabel', 'middle', 11.5);
    const props = document.createElement('div');
    props.className = 'chips';
    props.style.marginTop = '8px';
    props.innerHTML = spec.properties.map(p => `<span class="chip c-project" style="cursor:default">${esc(p)}</span>`).join('');
    host.appendChild(props);
    if (RM) return null;
    const timer = setInterval(() => {
      const on = clients.filter(c => c.on), off = clients.filter(c => !c.on);
      const pick = a => a[Math.floor(Math.random() * a.length)];
      const c = off.length && (on.length <= n - 3 || Math.random() < 0.5) ? pick(off) : pick(on);
      c.on = !c.on;
      c.parts.forEach(p => p.classList.toggle('off', !c.on));
    }, 1300);
    return () => clearInterval(timer);
  }

  function dots(host, { n }) {
    const W = widthOf(host);
    const cell = n <= 10 ? 28 : n <= 40 ? 18 : n <= 100 ? 14 : n <= 500 ? 9.5 : 7.2;
    const r = cell * (n <= 40 ? 0.3 : 0.34);
    const cols = Math.min(n, Math.floor(W / cell)), rows = Math.ceil(n / cols);
    const s = svgRoot(host, cols * cell, rows * cell);
    for (let i = 0; i < n; i++) {
      el('circle', { cx: (i % cols) * cell + cell / 2, cy: Math.floor(i / cols) * cell + cell / 2, r, class: 'dot', style: `--d:${Math.round((i / n) * 900)}ms` }, s);
    }
  }

  function reduction(host, { pct }) {
    const W = widthOf(host), labW = 54, valW = 46, bw = W - labW - valW, bh = 22, H = 92;
    const after = 100 - pct, s = svgRoot(host, W, H);
    [{ l: 'Before', v: 100, y: 6, c: 'before' }, { l: 'After', v: after, y: 50, c: 'after' }].forEach((b, i) => {
      txt(s, 0, b.y + bh / 2 + 4, b.l, 'rowlabel');
      el('rect', { x: labW, y: b.y, width: (bw * b.v) / 100, height: bh, rx: 4, class: `${b.c} grow`, style: `animation-delay:${i * 180}ms` }, s);
      txt(s, labW + (bw * b.v) / 100 + 8, b.y + bh / 2 + 4, b.v === 100 ? '100' : b.v.toFixed(2), 'vlabel');
    });
    const gx = labW + (bw * after) / 100 + 52;
    if (labW + bw - gx > 70) {
      el('rect', { x: gx, y: 50, width: labW + bw - gx, height: bh, rx: 4, class: 'gapbox' }, s);
      txt(s, gx + (labW + bw - gx) / 2, 50 + bh / 2 + 4, `−${pct}%`, 'gapl', 'middle');
    }
  }

  /* ── logos ──────────────────────────────────────────── */
  const mono = label => {
    if (label.length <= 4) return label;
    const caps = label.replace(/[^A-Z]/g, '');
    if (caps.length >= 2) return caps.slice(0, 3);
    const w = label.split(/\s+/);
    return (w.length > 1 ? w.map(x => x[0]).join('') : label.slice(0, 2)).toUpperCase().slice(0, 3);
  };
  const skillIcon = (id, cls = '') => {
    const s = R.skills[id];
    return `<span class="ico ${cls}">${s.logo ? `<img src="${esc(s.logo)}" alt="" loading="lazy">` : `<b>${esc(mono(s.label))}</b>`}</span>`;
  };
  const coLogo = (r, cls = 'co-logo') => {
    const square = r.logoShape === 'square';
    return `<span class="${cls}${square ? ' square' : ''}">${r.logo ? `<img src="${esc(r.logo)}" alt="${esc(r.company)} logo" loading="lazy">` : `<b>${esc(r.short)}</b>`}</span>`;
  };
  const svgImage = (parent, href, x, y, size) => {
    const im = el('image', { x, y, width: size, height: size, preserveAspectRatio: 'xMidYMid meet' }, parent);
    im.setAttribute('href', href);
    im.setAttributeNS(XLINK, 'xlink:href', href);
    return im;
  };

  /* ── dashboards, drawn in the style of the real tool ── */
  const TOOL = { grafana: 'Grafana', airflow: 'Airflow', sisense: 'Sisense', streamlit: 'Streamlit' };
  const GF = { green: '#73BF69', blue: '#5794F2', purple: '#B877D9', orange: '#FF9830', red: '#F2495C' };  // Grafana classic palette
  const AF_OP = { PythonOperator: ['#ffefeb', '#000'], SparkSubmitOperator: ['#FF9933', '#000'], DatabricksSubmitRunOperator: ['#1CB1C2', '#fff'] };  // operators' ui_color / ui_fgcolor
  const target = x => (x.metric ? `metric:${x.metric}` : x.concept ? `concept:${x.concept}` : x.skill ? `skill:${x.skill}` : '');
  const clickable = x => (target(x) ? ` data-v="${target(x)}" role="button" tabindex="0"` : '');

  function grafanaHTML(d) {
    const panel = p => {
      if (p.type === 'step') {
        return `<div class="gf-panel gf-wide"${clickable(p)}><div class="gf-ph">${esc(p.title)}</div><div class="gf-ts" data-from="${p.from}" data-to="${p.to}"></div><div class="gf-leg"><i></i>Staleness ratio</div></div>`;
      }
      const v = p.display || R.metrics[p.metric].value;
      return `<div class="gf-panel"${clickable(p)}><div class="gf-ph">${esc(p.title)}</div><div class="gf-sv" style="color:${GF[p.color] || GF.green}" data-count="${esc(v)}">${esc(v)}</div><div class="gf-sub">${esc(p.sub || '')}</div></div>`;
    };
    return `<div class="gf">
      <div class="gf-top"><img class="gf-logo" src="logos/grafana.svg" alt="Grafana"><span class="gf-crumb">Dashboards › ${esc(d.folder || 'General')} › <b>${esc(d.title)}</b></span><span class="gf-time">Before → after</span></div>
      <div class="gf-grid">${d.panels.map(panel).join('')}</div></div>`;
  }

  function stepChart(host) {
    const from = +host.dataset.from, to = +host.dataset.to;
    const W = widthOf(host), H = 112, l = 28, r = 6, t = 6, b = 18;
    const s = svgRoot(host, W, H, 'gf-chart');
    const y = v => t + (1 - v / 100) * (H - t - b), x0 = l, x1 = W - r, xm = x0 + (x1 - x0) * 0.5;
    [0, 50, 100].forEach(v => { el('line', { x1: x0, x2: x1, y1: y(v), y2: y(v), class: 'gf-grid-l' }, s); txt(s, x0 - 6, y(v) + 3.5, String(v), 'gf-ax', 'end'); });
    txt(s, (x0 + xm) / 2, H - 4, 'before redesign', 'gf-ax', 'middle');
    txt(s, (xm + x1) / 2, H - 4, 'after redesign', 'gf-ax', 'middle');
    const gid = uid('gfg'), defs = el('defs', {}, s), lg = el('linearGradient', { id: gid, x1: 0, x2: 0, y1: 0, y2: 1 }, defs);
    el('stop', { offset: '0%', 'stop-color': GF.green, 'stop-opacity': 0.35 }, lg);
    el('stop', { offset: '100%', 'stop-color': GF.green, 'stop-opacity': 0 }, lg);
    const line = `M${x0},${y(from)} H${xm} V${y(to)} H${x1}`;
    el('path', { d: `${line} V${y(0)} H${x0} Z`, fill: `url(#${gid})` }, s);
    el('path', { d: line, class: 'gf-line' }, s);
  }

  function airflowHTML(d) {
    const ops = [...new Set(d.levels.flat().map(tk => tk.op))];
    return `<div class="af">
      <div class="af-nav"><img src="logos/airflow.svg" alt="Airflow"><b>Airflow</b><span>DAGs</span><span>Datasets</span><span>Browse</span><span>Admin</span></div>
      <div class="af-head"><span class="af-tgl" title="Active"></span><span class="af-dag"><small>DAG:</small> ${esc(d.dag)}</span>${(d.tags || []).map(tg => `<span class="af-tag">${esc(tg)}</span>`).join('')}</div>
      <div class="af-tabs"><span>Grid</span><span class="on">Graph</span><span>Calendar</span><span>Code</span></div>
      <div class="af-legend">${ops.map(o => `<span style="background:${AF_OP[o][0]};color:${AF_OP[o][1]}">${esc(o)}</span>`).join('')}</div>
      <div class="af-graph"></div>
      ${d.outcomes ? `<div class="af-out">${d.outcomes.map(m => `<button class="af-o" data-v="metric:${m}"><b>${esc(R.metrics[m].value)}</b> ${esc(R.metrics[m].label)}</button>`).join('')}</div>` : ''}
    </div>`;
  }

  function dagGraph(host, d) {
    const W = widthOf(host), nodeH = 36, rowH = 58, pad = 8, top = 6;
    const H = top + (d.levels.length - 1) * rowH + nodeH + 8;
    const s = svgRoot(host, W, H, 'af-svg');
    const aid = uid('afa'), mk = el('marker', { id: aid, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 6, markerHeight: 6, orient: 'auto-start-reverse' }, el('defs', {}, s));
    el('path', { d: 'M0,0 L10,5 L0,10 z', fill: '#8b8b8b' }, mk);
    const gE = el('g', {}, s), gN = el('g', {}, s);
    const pos = d.levels.map((lvl, i) => {
      const n = lvl.length, gap = 10, w = Math.min(178, (W - pad * 2 - gap * (n - 1)) / n);
      const x0 = (W - (n * w + gap * (n - 1))) / 2;
      return lvl.map((tk, j) => ({ ...tk, x: x0 + j * (w + gap), y: top + i * rowH, w }));
    });
    for (let i = 0; i < pos.length - 1; i++) for (const a of pos[i]) for (const b of pos[i + 1]) {
      const ax = a.x + a.w / 2, ay = a.y + nodeH, bx = b.x + b.w / 2, by = b.y - 2;
      el('path', { d: `M${ax},${ay} C${ax},${ay + 14} ${bx},${by - 14} ${bx},${by}`, class: 'af-edge', 'marker-end': `url(#${aid})` }, gE);
    }
    pos.flat().forEach(tk => {
      const [fill, fg] = AF_OP[tk.op] || ['#fff', '#000'];
      const link = tk.skill && R.skills[tk.skill];
      const g = el('g', { class: `af-node${link ? ' link' : ''}` }, gN);
      if (link) { g.setAttribute('data-v', `skill:${tk.skill}`); g.setAttribute('tabindex', 0); g.setAttribute('role', 'button'); }
      el('rect', { x: tk.x, y: tk.y, width: tk.w, height: nodeH, rx: 5, fill }, g);
      const room = tk.w - (link && link.logo ? 30 : 14);
      let fs = 11.5;
      while (fs > 9 && tw(tk.id, fs, 600) > room) fs -= 0.5;
      txt(g, tk.x + 8, tk.y + 15, tk.id, 'af-id', 'start', fs).setAttribute('fill', fg);
      txt(g, tk.x + 8, tk.y + 28, tk.op, 'af-op', 'start').setAttribute('fill', fg);
      if (link && link.logo) {
        el('circle', { cx: tk.x + tk.w - 14, cy: tk.y + nodeH / 2, r: 9, fill: '#fff' }, g);
        svgImage(g, link.logo, tk.x + tk.w - 20, tk.y + nodeH / 2 - 6, 12);
      }
    });
  }

  function sisenseHTML(d) {
    const widget = x => {
      const m = x.metric && R.metrics[x.metric], v = x.value || m.value;
      return `<div class="ss-w"${clickable(x)}><div class="ss-wt">${esc(x.title)}</div><div class="ss-v" data-count="${esc(v)}">${esc(v)}</div><div class="ss-s">${esc(x.sub || '')}</div></div>`;
    };
    return `<div class="ss"><div class="ss-top"><img src="logos/sisense.svg" alt="Sisense" class="ss-logo"><span class="ss-sep"></span><span class="ss-title">${esc(d.title)}</span></div><div class="ss-grid">${d.widgets.map(widget).join('')}</div></div>`;
  }

  function streamlitHTML(d) {
    const metric = x => {
      const m = x.metric && R.metrics[x.metric];
      return `<div class="st-m"${clickable(x)}><div class="st-ml">${esc(x.label)}</div><div class="st-mv"${m ? ` data-count="${esc(m.value)}"` : ''}>${esc(m ? m.value : x.value)}</div>${x.sub ? `<div class="st-md">${esc(x.sub)}</div>` : ''}</div>`;
    };
    return `<div class="st">
      <div class="st-top"><span class="st-side" aria-hidden="true">»</span><span class="st-file">${esc(d.file || 'app.py')}</span><span class="st-deploy">Deploy</span><span class="st-menu" aria-hidden="true">⋮</span></div>
      <div class="st-body">
        <div class="st-h1">${esc(d.title)}</div>
        <div class="st-cap">${esc(d.caption || '')}</div>
        <div class="st-cols">${d.metrics.map(metric).join('')}</div>
        <div class="st-status"><div class="st-sh"><span class="st-ok">✓</span>Agent pipeline<span class="st-sx">Complete</span></div><ol>${d.steps.map(x => `<li><span class="st-ok">✓</span>${esc(x)}</li>`).join('')}</ol></div>
      </div>
      <div class="st-foot">Made with <img src="logos/streamlit.svg" alt=""> Streamlit</div>
    </div>`;
  }

  function siteHTML(d) {
    const host = new URL(d.url).host.replace(/^www\./, '');
    return `<a class="site" href="${esc(d.url)}" target="_blank" rel="noopener">
      <div class="site-bar"><i></i><i></i><i></i><span class="site-url">${esc(host)}</span><span class="site-go">Open ↗</span></div>
      <img src="${esc(d.image)}" alt="${esc(host)} homepage" loading="lazy"></a>`;
  }

  function dashCard(r) {
    const d = r.dashboard;
    if (!d) return '';
    if (d.tool === 'site') return `<section class="card"><h3>${esc(d.title)} · ${esc(r.short)}</h3>${siteHTML(d)}<p class="foot">Screenshot of the live site, ${esc(d.captured)}. Click it to open the site.</p></section>`;
    const body = { grafana: grafanaHTML, airflow: airflowHTML, sisense: sisenseHTML, streamlit: streamlitHTML }[d.tool](d);
    const foot = {
      grafana: `Recreated in Grafana's style. Every number comes from the resume; no ${esc(r.short)} data is shown.`,
      airflow: "Recreated in Airflow's graph view, with Airflow's own operator colours. Task names sketch the pipeline the resume describes.",
      sisense: "Recreated in Sisense's style. Every number comes from the resume.",
      streamlit: "Recreated in Streamlit's style. The figures and steps come from the resume.",
    }[d.tool];
    return `<section class="card"><h3>${TOOL[d.tool]} view · ${esc(r.short)}</h3><div class="dash" data-dash="${r.id}">${body}</div><p class="foot">${foot}</p></section>`;
  }
  const dashRolesFor = skillId => R.roles.filter(r => r.dashboard && (r.dashboard.skills || []).includes(skillId));
  function mountDash(root) {
    $$('[data-dash]', root).forEach(h => {
      const d = ROLE[h.dataset.dash].dashboard;
      if (d.tool === 'grafana') $$('.gf-ts', h).forEach(stepChart);
      if (d.tool === 'airflow') dagGraph($('.af-graph', h), d);
    });
  }

  /* ── panel pieces ───────────────────────────────────── */
  const tile = (id, withRole = true) => {
    const m = R.metrics[id], r = homeRole(id);
    return `<button class="tile" data-v="metric:${id}"><span class="tv" data-count="${esc(m.value)}">${esc(m.value)}</span><span class="tl">${esc(m.label)}</span>${withRole && r ? `<span class="ta">${esc(r.short)}</span>` : ''}</button>`;
  };
  const chip = (kind, id, extra = '') => `<button class="chip c-${CLS[kind]}${kind === 'skill' ? ' has-ico' : ''}" data-v="${kind}:${id}">${kind === 'skill' ? skillIcon(id) : ''}${esc(kind === 'skill' ? R.skills[id].label : kind === 'concept' ? R.concepts[id].label : R.metrics[id].value)}${extra}</button>`;
  const quote = (roleId, bi, focus, kind) => `<button class="quote" data-goto="b-${roleId}-${bi}" style="--c:var(--${CLS[kind] || 'stack'})"><span class="qat">${esc(ROLE[roleId].short)}</span>${plain(ROLE[roleId].bullets[bi], focus)}</button>`;
  const stat = (v, l) => `<div class="stat"><b data-count="${esc(v)}">${esc(v)}</b><span>${esc(l)}</span></div>`;
  const eyebrow = (kind, s) => `<div class="eyebrow" style="--c:var(--${kind})"><i></i>${esc(s)}</div>`;
  const diagramCard = (cid, title) => {
    const c = R.concepts[cid];
    if (!c || !c.diagram) return '';
    const hasLinks = c.diagram.type === 'flow' && c.diagram.stages.some(st => st.nodes.some(nd => nd.includes('|')));
    return `<section class="card"><h3>${esc(title || c.label)}</h3><div class="chart-host" data-diagram="${cid}"></div>
      <p class="foot">${c.diagram.caption ? esc(c.diagram.caption) + ' · ' : ''}Schematic drawn from the resume text${hasLinks ? ' · click a logo node to open that technology' : ''}.</p></section>`;
  };
  const mountDiagrams = root => {
    const stops = [];
    $$('[data-diagram]', root).forEach(h => {
      const d = R.concepts[h.dataset.diagram].diagram;
      const stop = d.type === 'fanout' ? fanout(h, d) : flow(h, d);
      if (stop) stops.push(stop);
    });
    return () => stops.forEach(f => f());
  };

  /* ── stage 2 · video clips ──────────────────────────── */
  // A view with an entry in R.clips gets a player under its title. Hover plays muted with
  // captions (the browser rule for autoplay); one click turns sound on for the session.
  const FIRST = R.person.name.split(' ')[0];
  const clipSlot = v => (CLIPS[v] ? '<div class="clip-slot"></div>' : '');
  const clipTime = {};          // where each clip was left, so hovering back resumes it
  let player = null;            // { v, node, video }
  let sound = false;
  try { sound = sessionStorage.getItem('resume:sound') === '1'; } catch (_) { /* storage blocked */ }
  const setSound = on => { sound = on; try { sessionStorage.setItem('resume:sound', on ? '1' : '0'); } catch (_) { /* storage blocked */ } };
  const ICON = {
    play: '<svg viewBox="0 0 16 16" width="18" height="18" aria-hidden="true"><path d="M5 3.2v9.6L12.6 8z" fill="currentColor"/></svg>',
    muted: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5zM11 6.2l3.4 3.6M14.4 6.2 11 9.8"/></svg>',
    sound: '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M2.5 6h2.2L8 3.2v9.6L4.7 10H2.5zM10.6 5.6a3.4 3.4 0 0 1 0 4.8M12.4 3.8a6 6 0 0 1 0 8.4"/></svg>',
  };
  const mmss = s => { s = Math.round(s || 0); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

  function buildPlayer(v) {
    const c = CLIPS[v];
    const node = document.createElement('figure');
    node.className = 'clip';
    node.innerHTML = `
      <div class="clip-frame"${c.w && c.h ? ` style="aspect-ratio:${c.w}/${c.h}"` : ''}>
        <video playsinline preload="none"${c.poster ? ` poster="${esc(c.poster)}"` : ''} src="${esc(c.src)}${clipTime[v] ? `#t=${clipTime[v].toFixed(1)}` : ''}">
          ${c.captions ? `<track kind="captions" srclang="en" label="English" src="${esc(c.captions)}" default>` : ''}
        </video>
        <button class="clip-hit" data-action="clip-play" aria-label="Play video"></button>
        <span class="clip-big" aria-hidden="true">${ICON.play}</span>
        <button class="clip-sound" data-action="clip-sound"></button>
        ${c.ai ? `<span class="clip-ai" data-tip="Rendered by AI from a script ${esc(FIRST)} wrote">AI-generated</span>` : ''}
        <div class="clip-bar" data-action="clip-seek" aria-hidden="true"><i></i></div>
      </div>
      <figcaption><b>${c.ai ? `${esc(FIRST)}’s AI twin` : v === 'overview' ? `Meet ${esc(FIRST)}` : `In ${esc(FIRST)}’s words`}</b><span>${mmss(c.duration)}</span>${c.captions ? '<button class="clip-txb" data-action="clip-tx" aria-expanded="false">Transcript</button>' : ''}</figcaption>
      <div class="clip-tx" hidden></div>`;
    const video = $('video', node), bar = $('.clip-bar i', node), snd = $('.clip-sound', node), hit = $('.clip-hit', node);
    const p = { v, node, video };
    const sync = () => {
      node.classList.toggle('is-muted', video.muted);
      snd.innerHTML = video.muted ? `${ICON.muted}<span>Unmute</span>` : ICON.sound;
      snd.setAttribute('aria-label', video.muted ? 'Turn sound on' : 'Mute');
      hit.setAttribute('aria-label', video.paused ? 'Play video' : video.muted ? 'Turn sound on' : 'Pause video');
    };
    video.addEventListener('playing', () => { node.classList.add('is-playing'); node.classList.remove('is-loading'); sync(); });
    ['pause', 'ended'].forEach(ev => video.addEventListener(ev, () => { node.classList.remove('is-playing', 'is-loading'); sync(); }));
    video.addEventListener('waiting', () => node.classList.add('is-loading'));
    video.addEventListener('volumechange', sync);
    video.addEventListener('timeupdate', () => { if (video.duration) bar.style.width = `${(100 * video.currentTime) / video.duration}%`; });
    video.addEventListener('error', () => { if (video.getAttribute('src')) { node.hidden = true; console.warn(`[resume] clip for "${v}" failed to load: ${c.src}`); } });
    video.muted = !sound;
    sync();
    return p;
  }

  function playClip(p, withSound) {
    const video = p.video;
    if (withSound != null) setSound(withSound);
    video.muted = !sound;
    if (video.paused) p.node.classList.add('is-loading');
    video.play().catch(e => {
      p.node.classList.remove('is-loading');
      // sound needs a click first in some browsers (Safari): fall back to muted + captions
      if (e.name === 'NotAllowedError' && !video.muted) { video.muted = true; video.play().catch(() => {}); }
    });
  }

  function mountClip(root, v, keep) {
    const slot = $('.clip-slot', root);
    if (!slot) return;
    if (keep) {
      slot.replaceWith(keep.node);
      if (keep.wasPlaying && keep.video.paused) keep.video.play().catch(() => {});
      return;
    }
    player = buildPlayer(v);
    slot.replaceWith(player.node);
    if (v !== 'overview' && !RM) {   // the landing view waits for a click; the rest play on hover
      const p = player;                // after a short dwell, so sweeping the cursor stays quiet
      setTimeout(() => { if (player === p && p.video.paused) playClip(p); }, 350);
    }
  }

  function dropPlayer() {
    if (!player) return;
    const video = player.video;
    clipTime[player.v] = video.ended || !video.currentTime ? 0 : video.currentTime;
    video.pause();
    video.removeAttribute('src');   // stops the download too
    video.load();
    player = null;
  }

  const CLIP_ACTIONS = {
    'clip-play'() {           // first click always brings sound; after that it pauses and plays
      const v = player.video;
      if (v.paused || v.muted) playClip(player, true);
      else v.pause();
    },
    'clip-sound'() {
      const v = player.video;
      if (v.muted) playClip(player, true);
      else { setSound(false); v.muted = true; }
    },
    'clip-seek'(e, a) {
      const v = player.video, r = a.getBoundingClientRect();
      if (v.duration) v.currentTime = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * v.duration;
    },
    async 'clip-tx'(e, a) {
      const box = $('.clip-tx', player.node), open = box.hidden;
      box.hidden = !open;
      a.setAttribute('aria-expanded', String(open));
      if (!open || box.dataset.loaded) return;
      box.dataset.loaded = '1';
      box.textContent = 'Loading…';
      try {
        const vtt = await (await fetch(CLIPS[player.v].captions)).text();
        box.textContent = vtt.replace(/\r/g, '').split(/\n{2,}/)
          .map(cue => cue.split('\n').filter(l => l && !l.includes('-->') && !/^(WEBVTT|NOTE|STYLE|\d+$)/.test(l)).join(' '))
          .filter(Boolean).join(' ').replace(/<[^>]+>/g, '');
      } catch (_) { box.textContent = 'Transcript unavailable.'; }
    },
  };

  /* ── views ──────────────────────────────────────────── */
  const VIEWS = {
    overview() {
      const p = R.person;
      const yrs = Math.floor((NOW - Math.min(...R.roles.map(startM)) + 1) / 12);
      return {
        crumb: '',
        html: `
          ${eyebrow('ink-3', 'Interactive resume')}
          <h2 class="ptitle">${esc(p.name)}</h2>
          <p class="psub">${esc(p.headline)}</p>
          ${clipSlot('overview')}
          <div class="stats">${stat(`${yrs}+`, 'years shipping')}${stat(String(R.roles.length), 'companies')}${stat(String(R.roles.filter(r => r.kind === 'founder').length), 'startups founded')}${stat(String(Object.keys(R.skills).length), 'technologies')}</div>
          <section class="card"><h3>Where I've built</h3><div class="cos">${R.roles.map(r => `<button class="co-tile${r.logoShape === 'square' ? ' square' : ''}" data-v="role:${r.id}" data-tip="<b>${esc(r.company)}</b><br><span class='m'>${esc(r.title)}</span>">${r.logo ? `<img src="${esc(r.logo)}" alt="${esc(r.company)}">` : `<b>${esc(r.short)}</b>`}${r.logoShape === 'square' ? `<span>${esc(r.short)}</span>` : ''}</button>`).join('')}</div></section>
          <section class="card"><h3>Career timeline</h3><div class="chart-host" data-chart="gantt"></div></section>
          <section class="card"><h3>Headline impact</h3><div class="tiles">${R.overview.impact.map(id => tile(id)).join('')}</div></section>
          <section class="card"><h3>Stack by role</h3><p class="note">Hover a cell to find those technologies in the resume.</p><div class="chart-host" data-chart="heat"></div></section>`,
        mount(v) { gantt($('[data-chart=gantt]', v)); heatmap($('[data-chart=heat]', v)); },
      };
    },

    role(id) {
      const r = ROLE[id];
      const groups = R.groups.map(g => [g, [...roleSkills[id]].filter(s => R.skills[s].group === g.id)]).filter(([, s]) => s.length);
      const others = roleConcepts[id].filter(c => c !== r.primary);
      return {
        crumb: r.company,
        html: `
          ${eyebrow('stack', `Experience · ${r.kind === 'founder' ? 'Founder' : 'Engineering'}`)}
          <div class="ident">${coLogo(r)}<div><h2 class="ptitle">${esc(r.company)}</h2><p class="psub">${esc(r.title)}</p></div></div>
          <div class="meta">${fmt(r.start)} – ${fmt(r.end)} · ${span(months(r))} · ${esc(r.location)}${r.url ? ` · <a href="${esc(r.url)}" target="_blank" rel="noopener">${esc(new URL(r.url).host.replace(/^www\./, ''))} ↗</a>` : ''}</div>
          ${clipSlot(`role:${id}`)}
          ${roleMetrics[id].length && (!r.dashboard || r.dashboard.tool === 'site') ? `<div class="tiles in-card">${roleMetrics[id].map(m => tile(m, false)).join('')}</div>` : ''}
          ${dashCard(r)}
          ${diagramCard(r.primary, `How it fits together · ${R.concepts[r.primary].label}`)}
          ${others.length ? `<section class="card"><h3>More projects here</h3><div class="chips">${others.map(c => chip('concept', c)).join('')}</div></section>` : ''}
          <section class="card"><h3>Stack</h3>${groups.map(([g, s]) => `<div class="grp"><span class="grp-l">${esc(g.label)}</span><div class="chips">${s.map(k => chip('skill', k)).join('')}</div></div>`).join('')}</section>
          <section class="card"><h3>In the arc of the career</h3><div class="chart-host" data-chart="gantt"></div></section>`,
        mount(v) { gantt($('[data-chart=gantt]', v), { highlight: new Set([id]) }); return mountDiagrams(v); },
      };
    },

    skill(id) {
      const s = R.skills[id], roles = skillRoles(id);
      const total = roles.reduce((a, r) => a + months(ROLE[r]), 0);
      const seen = new Set();
      const mentions = (places[id] || []).filter(p => { const k = `${p.role}:${p.bi}`; if (seen.has(k)) return false; seen.add(k); return true; });
      const paired = pairedWith(id).slice(0, 10);
      return {
        crumb: s.label,
        html: `
          ${eyebrow('stack', `Stack · ${groupOf(id).label}`)}
          <div class="ident">${skillIcon(id, 'lg')}<div><h2 class="ptitle">${esc(s.label)}</h2><p class="psub">Named in ${roles.length} role${roles.length > 1 ? 's' : ''} · ${span(total)} in those roles</p></div></div>
          ${s.note ? `<div class="meta">${esc(s.note)}</div>` : ''}
          ${clipSlot(`skill:${id}`)}
          ${dashRolesFor(id).map(dashCard).join('')}
          <section class="card"><h3>Where it shows up</h3><div class="chart-host" data-chart="gantt"></div></section>
          <section class="card"><h3>Mentioned in</h3>${mentions.map(p => quote(p.role, p.bi, id, 'skill')).join('')}</section>
          ${paired.length ? `<section class="card"><h3>Used alongside</h3><div class="chips">${paired.map(k => chip('skill', k)).join('')}</div></section>` : ''}`,
        mount(v) { gantt($('[data-chart=gantt]', v), { highlight: new Set(roles) }); },
      };
    },

    metric(id) {
      const m = R.metrics[id], pl = places[id][0], r = ROLE[pl.role];
      const skills = [...new Set(bulletKeys[`${pl.role}:${pl.bi}`].filter(k => KIND[k] === 'skill'))];
      const vizTitle = m.viz.type === 'dots' ? `Each dot = one ${m.viz.unit}` : m.viz.type === 'reduction' ? `${m.viz.measure}, indexed to before = 100` : '';
      return {
        crumb: `${m.value} ${m.label}`,
        html: `
          ${eyebrow('impact', `Impact · ${r.company}`)}
          <div class="hero"><span class="hv" data-count="${esc(m.value)}">${esc(m.value)}</span><span class="hl">${esc(m.label)}</span></div>
          ${clipSlot(`metric:${id}`)}
          ${vizTitle ? `<section class="card"><h3>${esc(vizTitle)}</h3><div class="chart-host" data-chart="viz"></div></section>` : ''}
          <section class="card"><h3>In context</h3>${quote(pl.role, pl.bi, id, 'metric')}</section>
          ${m.concept ? diagramCard(m.concept, `Behind the number · ${R.concepts[m.concept].label}`) : ''}
          ${skills.length ? `<section class="card"><h3>Built with</h3><div class="chips">${skills.map(k => chip('skill', k)).join('')}</div></section>` : ''}`,
        mount(v) {
          const h = $('[data-chart=viz]', v);
          if (h && m.viz.type === 'dots') dots(h, m.viz);
          if (h && m.viz.type === 'reduction') reduction(h, m.viz);
          return mountDiagrams(v);
        },
      };
    },

    concept(id) {
      const c = R.concepts[id], pl = places[id] && places[id][0], r = pl && ROLE[pl.role];
      const inBullet = pl ? bulletKeys[`${pl.role}:${pl.bi}`] : [];
      const metrics = [...new Set([...inBullet.filter(k => KIND[k] === 'metric'), ...Object.keys(R.metrics).filter(k => R.metrics[k].concept === id)])];
      const nodeSkills = c.diagram && c.diagram.type === 'flow' ? c.diagram.stages.flatMap(st => st.nodes.map(nd => nd.split('|')[1]).filter(Boolean)) : [];
      const skills = [...new Set([...inBullet.filter(k => KIND[k] === 'skill'), ...nodeSkills])].filter(k => R.skills[k]);
      return {
        crumb: c.label,
        html: `
          ${eyebrow('project', `Project${r ? ' · ' + r.company : ''}`)}
          <h2 class="ptitle">${esc(c.label)}</h2>
          ${r ? `<p class="psub">${esc(r.title)} · ${fmt(r.start)} – ${fmt(r.end)}</p>` : ''}
          ${clipSlot(`concept:${id}`)}
          ${diagramCard(id, 'How it fits together')}
          ${metrics.length ? `<div class="tiles in-card">${metrics.map(k => tile(k, false)).join('')}</div>` : ''}
          ${pl ? `<section class="card"><h3>In context</h3>${quote(pl.role, pl.bi, id, 'concept')}</section>` : ''}
          ${skills.length ? `<section class="card"><h3>Technologies involved</h3><div class="chips">${skills.map(k => chip('skill', k)).join('')}</div></section>` : ''}`,
        mount: mountDiagrams,
      };
    },
  };

  /* ── state ──────────────────────────────────────────── */
  const panel = $('#panel'), pb = $('#pb');
  let current = null, pinned = false, hoverT = 0, cleanup = null, lastW = 0;

  function countUps(root) {
    if (RM) return;
    $$('[data-count]', root).forEach(node => {
      const m = node.dataset.count.match(/^([^\d]*)([\d.,]+)(.*)$/);
      if (!m) return;
      const [, pre, numS, post] = m, target = parseFloat(numS.replace(/,/g, '')), dec = (numS.split('.')[1] || '').length;
      const t0 = performance.now(), D = 950;
      const step = t => {
        const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
        node.textContent = pre + (target * e).toFixed(dec) + post;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    });
  }

  const isView = v => { const [kind, id] = v.split(':'); return !!VIEWS[kind] && (kind === 'overview' || (kind === 'role' ? !!ROLE[id] : KIND[id] === kind)); };

  function show(v, force) {
    if (!isView(v)) return;
    if (v === current && !force) return;
    const [kind, id] = v.split(':');
    const keep = player && player.v === v ? player : null;   // a re-render of the same view keeps its clip playing
    if (keep) keep.wasPlaying = !keep.video.paused; else dropPlayer();
    current = v;
    if (cleanup) cleanup();
    const view = VIEWS[kind](id);
    pb.innerHTML = `<div class="view">${view.html}</div>`;
    mountClip(pb, v, keep);
    pb.scrollTop = 0;
    $('#crumb-cur').textContent = view.crumb;
    panel.classList.toggle('is-overview', kind === 'overview');
    cleanup = (view.mount && view.mount(pb.firstElementChild)) || null;
    mountDash(pb);
    countUps(pb);
    applyLight(lightFor(v));
    lastW = pb.clientWidth;
  }

  function setPinned(p) {
    pinned = p;
    panel.dataset.pinned = String(p);
    $('.pin').setAttribute('aria-pressed', String(p));
    $('#pin-l').textContent = p ? 'Pinned' : 'Pin';
    const hash = p && current !== 'overview' ? `#${current}` : '';
    history.replaceState(null, '', location.pathname + location.search + hash);
    applyLight(lightFor(current));
  }

  /* which parts of the paper light up for a view */
  function lightFor(v) {
    const [kind, id] = (v || 'overview').split(':');
    if (kind === 'role') return { roles: new Set([id]), dim: true };
    if (kind === 'skill') return { keys: new Set([id]), roles: new Set(skillRoles(id)), dim: true };
    if (kind === 'metric' || kind === 'concept') { const r = homeRole(id); return { keys: new Set([id]), roles: new Set(r ? [r.id] : []) }; }
    return {};
  }
  function applyLight(L, temp) {
    $$('.k.lit', paper).forEach(n => n.classList.remove('lit'));
    $$('.role', paper).forEach(n => n.classList.toggle('on', !!(L.roles && L.roles.has(n.dataset.role))));
    if (L.keys) L.keys.forEach(k => $$(`.k[data-k="${k}"]`, paper).forEach(n => n.classList.add('lit')));
    paper.classList.toggle('dimming', !!L.dim && (pinned || !!temp));
  }

  function reveal(target) {
    if (!target || MOBILE.matches) return;
    target.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'center' });
    const li = target.closest('li') || (target.tagName === 'LI' ? target : null);
    if (li) { li.classList.remove('flash'); void li.offsetWidth; li.classList.add('flash'); }
  }
  function revealView(v) {
    const [kind, id] = v.split(':');
    reveal(kind === 'role' ? $(`#role-${id}`) : $(`.k[data-k="${id}"]`, paper));
  }

  const backdrop = $('.backdrop');
  const openSheet = () => { if (MOBILE.matches) { panel.classList.add('open'); backdrop.classList.add('show'); } };
  const closeSheet = () => { panel.classList.remove('open'); backdrop.classList.remove('show'); if (player && MOBILE.matches) player.video.pause(); };
  const reset = () => {
    if (paper.contains(document.activeElement)) document.activeElement.blur();
    show('overview'); setPinned(false);
  };

  const ACTIONS = {
    overview: reset,
    pin: () => setPinned(!pinned),
    close: closeSheet,
    dashboard: () => { show('overview'); openSheet(); },
    ...CLIP_ACTIONS,
  };

  /* ── events ─────────────────────────────────────────── */
  paper.addEventListener('mouseover', e => {
    const t = e.target.closest('[data-v]');
    if (!t || pinned || MOBILE.matches) return;
    clearTimeout(hoverT);
    hoverT = setTimeout(() => show(t.dataset.v), 90);
  });
  paper.addEventListener('mouseout', e => {
    const t = e.target.closest('[data-v]');
    if (t && !t.contains(e.relatedTarget)) clearTimeout(hoverT);
  });
  paper.addEventListener('focusin', e => {
    const t = e.target.closest('[data-v]');
    if (t && !pinned && !MOBILE.matches) show(t.dataset.v);
  });

  /* outside the paper, hovering something lights where it lives in the resume */
  document.addEventListener('mouseover', e => {
    if (paper.contains(e.target)) return;
    const t = e.target.closest && e.target.closest('[data-lk],[data-v]');
    if (!t) return;
    if (t.dataset.lk != null) applyLight({ keys: new Set(t.dataset.lk.split(',').filter(Boolean)), roles: new Set((t.dataset.lr || '').split(',').filter(Boolean)), dim: !!t.dataset.lr }, true);
    else applyLight(lightFor(t.dataset.v), true);
  });
  document.addEventListener('mouseout', e => {
    if (paper.contains(e.target)) return;
    const t = e.target.closest && e.target.closest('[data-lk],[data-v]');
    if (t && !t.contains(e.relatedTarget)) applyLight(lightFor(current));
  });

  document.addEventListener('click', e => {
    const a = e.target.closest('[data-action]');
    if (a) { if (player || !a.dataset.action.startsWith('clip-')) ACTIONS[a.dataset.action](e, a); return; }
    const g = e.target.closest('[data-goto]');
    if (g) { reveal(document.getElementById(g.dataset.goto)); return; }
    const t = e.target.closest('[data-v]');
    if (!t) return;
    const v = t.dataset.v, fromPaper = paper.contains(t);
    if (fromPaper && pinned && current === v && !MOBILE.matches) { setPinned(false); return; }
    clearTimeout(hoverT);
    show(v);
    setPinned(true);
    if (!fromPaper) revealView(v);
    openSheet();
  });

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeSheet(); reset(); return; }
    const t = e.target.closest && e.target.closest('[data-v][role=button]');
    if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); t.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
  });

  const tip = $('#tip');
  document.addEventListener('mousemove', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t) { tip.hidden = true; return; }
    if (tip.dataset.src !== t.dataset.tip) { tip.innerHTML = t.dataset.tip; tip.dataset.src = t.dataset.tip; }
    tip.hidden = false;
    const x = Math.min(e.clientX + 14, innerWidth - tip.offsetWidth - 8), y = e.clientY + 16 + tip.offsetHeight > innerHeight ? e.clientY - tip.offsetHeight - 10 : e.clientY + 16;
    tip.style.left = `${x}px`; tip.style.top = `${y}px`;
  });
  document.addEventListener('scroll', () => (tip.hidden = true), true);

  new ResizeObserver(() => { if (current && Math.abs(pb.clientWidth - lastW) > 8) show(current, true); }).observe(pb);
  MOBILE.addEventListener('change', () => { closeSheet(); applyLight(lightFor(current)); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && player) player.video.pause(); });

  /* ── boot ───────────────────────────────────────────── */
  renderPaper();
  renderLegend();
  Object.keys(CLIPS).forEach(v => { if (!isView(v)) console.warn(`[resume] clip "${v}" matches no view in data.js`); });
  show('overview');
  const openFromHash = () => {
    const deep = decodeURIComponent(location.hash.slice(1));
    if (!deep || deep === current) return;
    show(deep);
    if (current === deep) { setPinned(true); openSheet(); setTimeout(() => revealView(deep), 300); }
  };
  openFromHash();
  addEventListener('hashchange', openFromHash);
})();
