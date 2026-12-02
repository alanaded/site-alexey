// ===== Контакты =====
const TELEGRAM = 'https://t.me/+79955008881';

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

/* ---------- шапка ---------- */
const header = $('.top');
const onScrollTop = () => header.classList.toggle('is-solid', scrollY > innerHeight * 0.6);
addEventListener('scroll', onScrollTop, { passive: true }); onScrollTop();

/* ---------- инженерные снимки ---------- */
$$('[data-film]').forEach(el => { el.innerHTML = window.renderFilm(el.dataset.film, el.closest('.xray') ? { axisTop: 0.2 } : {}); });

/* ---------- рентген ---------- */
const xray = $('[data-xray]');
const stage = $('.xray__stage', xray);
const lens = $('.lens', xray);
const marks = $$('.mark', xray);
const rx = $('[data-rx]'), ry = $('[data-ry]');
let R = innerWidth < 600 ? 110 : 170;
let full = false, userMoved = false, autoId = 0;

function setR(r) { R = r; stage.style.setProperty('--r', r + 'px'); lens.style.setProperty('--r', r + 'px'); }
setR(R);

function placeLens(cx, cy) { // координаты относительно .xray
  const xr = xray.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  const sx = cx + xr.left - sr.left, sy = cy + xr.top - sr.top;
  stage.style.setProperty('--lx', sx + 'px'); stage.style.setProperty('--ly', sy + 'px');
  lens.style.setProperty('--px', cx + 'px'); lens.style.setProperty('--py', cy + 'px');
  // «координаты на объекте» в мм: ширина помещения условно 24 м
  rx.textContent = Math.round(sx / sr.width * 24000).toLocaleString('ru-RU');
  ry.textContent = Math.round((1 - sy / sr.height) * 16000).toLocaleString('ru-RU');
  marks.forEach(m => {
    const mx = parseFloat(m.style.getPropertyValue('--x')) / 100 * sr.width;
    const my = parseFloat(m.style.getPropertyValue('--y')) / 100 * sr.height;
    m.classList.toggle('is-lit', Math.hypot(mx - sx, my - sy) < R * 0.92);
  });
  xray.classList.add('is-on');
}

function toXray(px, py) { // доли кадра → координаты .xray
  const xr = xray.getBoundingClientRect(), sr = stage.getBoundingClientRect();
  return [sr.left - xr.left + px * sr.width, sr.top - xr.top + py * sr.height];
}

function autoScan(loop) {
  cancelAnimationFrame(autoId);
  const t0 = performance.now(), dur = 3600, narrow0 = innerWidth < 600;
  const step = now => {
    if (userMoved || full) return;
    let t = (now - t0) / dur;
    if (!loop && t >= 1) { placeLens(...(narrow0 ? toXray(0.5, 0.3) : toXray(0.42, 0.12))); return; }
    t = loop ? t : 1 - Math.pow(1 - t, 2);
    const narrow = innerWidth < 600;
    const px = loop ? (narrow ? 0.5 + 0.06 * Math.sin(t * 1.3) : 0.5 + 0.22 * Math.sin(t * 1.3)) : (narrow ? 0.44 + 0.12 * t : 0.16 + 0.62 * t);
    const py = loop ? (narrow ? 0.36 + 0.24 * Math.sin(t * 0.9) : 0.3 + 0.2 * Math.sin(t * 2.1)) : 0.14 + 0.16 * Math.sin(t * Math.PI);
    placeLens(...toXray(px, py));
    autoId = requestAnimationFrame(step);
  };
  autoId = requestAnimationFrame(step);
}

xray.addEventListener('pointermove', e => {
  if (full) return;
  if (e.pointerType === 'mouse' || e.pressure > 0) {
    userMoved = true;
    const r = xray.getBoundingClientRect();
    placeLens(e.clientX - r.left, e.clientY - r.top);
  }
});
xray.addEventListener('pointerdown', e => {
  if (full) return;
  userMoved = true;
  const r = xray.getBoundingClientRect();
  placeLens(e.clientX - r.left, e.clientY - r.top);
});

if (reduce) placeLens(...toXray(0.42, 0.12));
else if (fine) setTimeout(() => autoScan(false), 500);
else autoScan(true);
addEventListener('resize', () => { if (!userMoved && !full) placeLens(...toXray(0.42, 0.12)); });

/* подписи меток: не под шапкой, не за краем, не под текстом */
function fitMarks() {
  const head = header.getBoundingClientRect().bottom + 6;
  const copy = $('.hero__copy').getBoundingClientRect();
  marks.forEach(m => {
    m.classList.remove('is-left', 'is-off');
    const dot = m.getBoundingClientRect();
    const lab = m.querySelector('span').getBoundingClientRect();
    const out = dot.left < 8 || dot.left > innerWidth - 8 || dot.top < head || dot.top > innerHeight - 8;
    const underCopy = dot.left > copy.left && dot.left < copy.right && dot.top > copy.top - 10 && dot.top < copy.bottom;
    const tg = revealBtn.getBoundingClientRect();
    const hit = r => !(r.right < tg.left - 4 || r.left > tg.right + 4 || r.bottom < tg.top - 4 || r.top > tg.bottom + 4);
    if (out || underCopy || hit(dot)) { m.classList.add('is-off'); return; }
    if (lab.right > innerWidth - 8 && dot.left > innerWidth - dot.left) m.classList.add('is-left');
    if (hit(m.querySelector('span').getBoundingClientRect())) m.classList.add(m.classList.contains('is-left') ? 'is-off' : 'is-left');
  });
}
addEventListener('resize', fitMarks);
setTimeout(fitMarks, 200);

/* «Просветить всё» */
const revealBtn = $('[data-reveal]');
const revealLabel = $('[data-reveal-label]');
revealBtn.addEventListener('click', () => {
  full = !full;
  revealBtn.setAttribute('aria-pressed', full);
  revealLabel.textContent = full ? 'Вернуть фото' : 'Просветить всё';
  const sr = stage.getBoundingClientRect();
  const from = R, to = full ? Math.hypot(sr.width, sr.height) : (innerWidth < 600 ? 110 : 170);
  if (full) { stage.style.setProperty('--lx', sr.width * 0.6 + 'px'); stage.style.setProperty('--ly', sr.height * 0.2 + 'px'); }
  xray.classList.toggle('is-full', full);
  xray.closest('.hero').classList.toggle('is-full', full);
  fitMarks();
  if (reduce) { setR(to); return; }
  const t0 = performance.now();
  const anim = now => {
    const t = Math.min(1, (now - t0) / 1100), k = 1 - Math.pow(1 - t, 4);
    setR(from + (to - from) * k);
    if (t < 1) requestAnimationFrame(anim);
    else if (!full) { userMoved = false; fine ? placeLens(...toXray(0.42, 0.12)) : autoScan(true); }
  };
  requestAnimationFrame(anim);
});

/* ---------- разрез: слои разделов ---------- */
const svg = $('.section');
const layers = $$('.layer');
let activeLayer = 'eom';
function pickLayer(btn, focus) {
  activeLayer = btn.dataset.layer;
  layers.forEach(b => { const on = b === btn; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; });
  $$('[data-info]').forEach(a => a.hidden = a.dataset.info !== activeLayer);
  svg.dataset.active = activeLayer;
  const g = $(`.sys[data-sys="${activeLayer}"]`, svg);
  if (!reduce) { g.classList.remove('is-drawing'); void g.getBBox(); g.classList.add('is-drawing'); setTimeout(() => g.classList.remove('is-drawing'), 1300); }
  if (focus) btn.focus();
}
layers.forEach((b, i) => {
  b.addEventListener('click', () => pickLayer(b));
  b.addEventListener('mouseenter', () => fine && pickLayer(b));
  b.addEventListener('keydown', e => {
    const n = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (n) { e.preventDefault(); pickLayer(layers[(i + n + layers.length) % layers.length], true); }
  });
});

/* ---------- выбор услуги → форма ---------- */
const orderForm = $('#zayavka form');
function goOrder(need) {
  if (need) orderForm.elements.need.value = need;
  $('#zayavka').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  setTimeout(() => orderForm.elements.phone.focus({ preventScroll: true }), reduce ? 0 : 700);
}
$$('[data-pick]').forEach(b => b.addEventListener('click', () => goOrder(b.dataset.pick)));
$('[data-pick-layer]').addEventListener('click', () =>
  goOrder(['ar', 'kr'].includes(activeLayer) ? 'АР / КР' : 'Инженерные разделы (ЭОМ, ОВ, ВК, СС)'));

/* ---------- лента объектов ---------- */
const OBJECTS = [
  ['posolstvo', 'Дипломатическое учреждение', 'Москва · 2023–2025 · 6 500 м²', 'Режимное здание 6 500 м² в Москве. Сейчас объект на эксплуатации.'],
  ['yandex', 'Яндекс', '2024 · офис', 'Офис под требования арендатора: инженерия, увязанная с открытым потолком и рабочими зонами.'],
  ['mailru', 'Mail.ru', 'Москва · БЦ «Алкон» · 2021', 'Открытый потолок: вся инженерия на виду, поэтому каждая трасса должна лечь ровно.'],
  ['promsvyazbank', 'Промсвязьбанк', '2020 · премиум-офис', 'Приватное обслуживание на компактной площади: системы спрятаны за потолком и шторами.'],
  ['alia', 'ЖК «Алиа»', '2026 · лобби', 'Входная группа жилого комплекса в формате приватного клуба: свет в стеллажах, доступ, вентиляция.'],
  ['zarenkov', 'Zarenkov gallery', 'Санкт-Петербург · 2022', 'Галерея на 10 этаже апарт-отеля с полным инженерным оснащением.'],
  ['plaza', 'Санаторий «Плаза»', 'Кисловодск · 2022', 'Реновация номерного фонда трёх этажей: новые сети взамен старых.'],
  ['balmain', 'Салон SUITE', '2021 · BALMAIN HAIR', 'Салон по международному брендбуку: свет витрин, вентиляция, слаботочка.'],
  ['lartisan', 'Ателье L’ARTISAN', '2019 · частный заказчик', 'СПА, зал пилатеса и ателье пошива в одном помещении.'],
  ['karcher', 'KÄRCHER', '2019 · коммерческое пространство', 'Помещение под международные стандарты бренда.'],
  ['baker', 'Baker Hughes', '2022 · офис', 'Офис международной нефтесервисной компании.'],
  ['poscredit', 'POSCREDIT', '2021 · офис', 'Офисное пространство с полным инженерным оснащением.'],
  ['commercial', 'Коммерческий заказчик', '2024 · NDA', 'Реновация здания: кровля, усиление и замена перекрытий.'],
];
const track = $('[data-reel-track]');
track.innerHTML = OBJECTS.map(([id, name, meta, text], i) => `
  <li class="shot${i === 0 ? ' shot--lead' : ''}">
    <div class="shot__frame" tabindex="0" role="button" aria-pressed="false" aria-label="${name}: показать снимок">
      <img class="shot__photo" src="assets/objects/${id}-sm.webp" srcset="assets/objects/${id}-sm.webp 960w, assets/objects/${id}.webp 1800w" sizes="(max-width: 860px) 82vw, ${i === 0 ? 46 : 30}vw" alt="${name}, фото интерьера" loading="lazy">
      <div class="shot__film">${window.renderFilm ? window.renderFilm(id) : ''}</div>
      <span class="shot__scan" aria-hidden="true"></span>
      <span class="shot__tag">${String(i + 1).padStart(2, '0')}</span>
    </div>
    <h3>${name}</h3>
    <p class="shot__meta">${meta}</p>
    <p>${text}</p>
  </li>`).join('');

$$('.shot__frame').forEach(f => {
  const toggle = () => { const s = f.parentElement; const on = !s.classList.contains('is-xray'); s.classList.toggle('is-xray', on); f.setAttribute('aria-pressed', on); };
  f.addEventListener('click', () => { if (!fine) toggle(); });
  f.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
});
const sizeFrames = () => $$('.shot__frame').forEach(f => f.style.setProperty('--w', f.offsetWidth + 'px'));

const reel = $('[data-reel]');
const counter = $('[data-reel-n]');
const shots = $$('.shot', track);
const desk = matchMedia('(min-width: 861px)');
function layoutReel() {
  sizeFrames();
  if (desk.matches) {
    const dist = Math.max(0, track.scrollWidth - innerWidth);
    reel.style.height = `calc(100svh + ${dist}px)`;
    reel.dataset.dist = dist;
  } else { reel.style.height = ''; track.style.removeProperty('--tx'); }
  onReel();
}
function setCount() {
  const left = innerWidth * 0.25;
  let idx = 0;
  shots.forEach((s, i) => { if (s.getBoundingClientRect().left < left) idx = i; });
  counter.textContent = String(idx + 1).padStart(2, '0');
}
function onReel() {
  if (desk.matches) {
    const r = reel.getBoundingClientRect(), dist = +reel.dataset.dist || 0;
    const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
    track.style.setProperty('--tx', (-p * dist).toFixed(1) + 'px');
  }
  setCount();
}
addEventListener('scroll', onReel, { passive: true });
track.addEventListener('scroll', setCount, { passive: true });
addEventListener('resize', layoutReel);
addEventListener('load', layoutReel);
layoutReel();

/* ---------- этапы: размерная линия ---------- */
const dim = $('[data-dim]');
if ('IntersectionObserver' in window && !reduce) {
  new IntersectionObserver((es, o) => es.forEach(e => { if (e.isIntersecting) { dim.classList.add('is-drawn'); o.disconnect(); } }), { threshold: 0.35 }).observe(dim);
} else dim.classList.add('is-drawn');

/* ---------- заявки ---------- */
const digits = v => v.replace(/\D/g, '');
$$('[data-order]').forEach(form => {
  const phone = form.elements.phone, msg = $('.form__msg', form);
  phone.addEventListener('input', () => { if (digits(phone.value).length >= 10) { phone.removeAttribute('aria-invalid'); msg.textContent = ''; } });
  form.addEventListener('submit', e => {
    e.preventDefault();
    msg.classList.remove('is-ok');
    const d = digits(phone.value);
    if (d.length < 10) {
      phone.setAttribute('aria-invalid', 'true');
      msg.textContent = d.length ? 'В номере не хватает цифр: нужно 10–11.' : 'Оставьте телефон, без него не смогу перезвонить.';
      phone.focus(); return;
    }
    const name = form.elements.name ? form.elements.name.value.trim() : '';
    const need = form.elements.need ? form.elements.need.value : 'Перезвонить';
    const text = ['Здравствуйте, Алексей! Заявка с сайта.', name && `Имя: ${name}`, `Телефон: ${phone.value.trim()}`, `Нужно: ${need}`].filter(Boolean).join('\n');
    const copy = navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject();
    window.open(TELEGRAM, '_blank', 'noopener');
    const done = copied => {
      msg.classList.add('is-ok');
      msg.textContent = copied
        ? 'Текст заявки скопирован. В открывшемся Telegram вставьте его и отправьте. Или позвоните: +7 995 500-88-81.'
        : 'Открыл Telegram — напишите, что нужно. Или позвоните: +7 995 500-88-81.';
    };
    copy.then(() => done(true), () => done(false));
  });
});

/* deep link: #xray открывает снимок целиком */
if (location.hash === "#xray") setTimeout(() => revealBtn.click(), 300);
