// Telescope site map: hover over or focus a site to open a framed window with its
// coordinates, local time and local sidereal time (updated every second).
(() => {
  const root = document.querySelector('[data-map]');
  if (!root) return;
  const svg = root.querySelector('svg');
  const pop = root.querySelector('.map__pop');
  const sites = [...root.querySelectorAll('[data-site]')];
  const out = (k) => pop.querySelector(`[data-out="${k}"]`);
  const pad = (n) => String(n).padStart(2, '0');
  const hms = (h) => { h = ((h % 24) + 24) % 24; const s = Math.floor(h * 3600); return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
  const deg = (v, pos, neg) => `${Math.abs(v).toFixed(4)}° ${v >= 0 ? pos : neg}`;
  // Greenwich mean sidereal time in hours
  const gmst = (date) => 18.697374558 + 24.06570982441908 * (date.getTime() / 86400000 + 2440587.5 - 2451545.0);

  let current = null, timer = null, hoverDelay = null;

  const render = () => {
    if (!current) return;
    const d = current.dataset, lon = +d.lon, now = new Date();
    out('name').textContent = d.name;
    out('lat').textContent = deg(+d.lat, 'N', 'S');
    out('lon').textContent = deg(lon, 'E', 'W');
    out('local').textContent = new Intl.DateTimeFormat('en-GB', { timeZone: d.tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false, timeZoneName: 'short' }).format(now);
    out('lst').textContent = hms(gmst(now) + lon / 15);
  };

  const place = () => {
    const dot = current.querySelector('.site__dot').getBoundingClientRect();
    const box = root.getBoundingClientRect();
    const x = dot.left + dot.width / 2 - box.left, y = dot.top + dot.height / 2 - box.top;
    const w = pop.offsetWidth, h = pop.offsetHeight, gap = 16;
    let left = x + gap, top = y - h / 2;
    if (left + w > box.width) left = x - gap - w;          // flip to the left near the right edge
    left = Math.max(0, Math.min(left, box.width - w));
    top = Math.max(0, Math.min(top, svg.getBoundingClientRect().height - h));
    pop.style.transform = `translate(${Math.round(left)}px, ${Math.round(top)}px)`;
  };

  const show = (el) => {
    clearTimeout(hoverDelay);
    current = el;
    sites.forEach((s) => s.classList.toggle('is-active', s === el));
    render();
    pop.hidden = false;
    place();
    clearInterval(timer);
    timer = setInterval(render, 1000);
  };
  const hide = () => {
    clearTimeout(hoverDelay);
    clearInterval(timer);
    pop.hidden = true;
    sites.forEach((s) => s.classList.remove('is-active'));
    current = null;
  };

  sites.forEach((el) => {
    el.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'touch') return;
      clearTimeout(hoverDelay);
      hoverDelay = setTimeout(() => show(el), 120);
    });
    el.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && document.activeElement !== el) hide(); });
    el.addEventListener('focus', () => show(el));            // focus opens at once
    el.addEventListener('blur', hide);
    el.addEventListener('click', () => (current === el ? hide() : show(el)));   // tap on touch screens
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && current) hide(); });
  window.addEventListener('resize', () => current && place());
})();
