'use strict';
const $ = selector => document.querySelector(selector);
const $$ = selector => Array.from(document.querySelectorAll(selector));
const pad = n => String(n).padStart(2, '0');


const { films, cards } = window.sky;
const panel = $('#panel');
const panelBody = $('#panel-body');
const nav = $('#nav');
const menuButton = $('#nav-toggle');
const hero = $('#home');
let scene = window.sky.scene;
let card = 0;
let toastTimer;

function notice(text) {
  clearTimeout(toastTimer);
  $('#message').textContent = text;
  $('#message').classList.add('show');
  toastTimer = setTimeout(() => $('#message').classList.remove('show'), 1800);
}

const viewer = $('#viewer');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.22,.74,.2,1)';
let target = scene;
let request = 0;
let cardRequest = 0;
let visibleCard = 0;

function reveal(el, frames, duration = 470, delay = 0) {
  if (reduce.matches) return;
  for (const anim of el.getAnimations()) {
    if (anim.id === 'reveal') anim.cancel();
  }
  return el.animate(frames, { id: 'reveal', duration, delay, easing: ease, fill: 'backwards' });
}

function rise(el, delay = 0) {
  reveal(el, [{ opacity: 0, translate: '0 12px' }, { opacity: 1, translate: '0 0' }], 470, delay);
}

// Keep only the two sides of a dissolve, including during rapid direction changes.
function dissolve(container, next, duration) {
  const last = container.lastElementChild;
  container.replaceChildren(...(last && !reduce.matches ? [last, next] : [next]));
  if (!last || reduce.matches) return;
  last.getAnimations().forEach(anim => anim.finish());
  const animation = next.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing: 'ease-in-out' });
  animation.onfinish = () => last.remove();
}

function horizon() {
  const sky = new Image();
  sky.alt = '';
  sky.src = scene === 0 ? cards[3][0] : films[scene].thumb;
  dissolve($('.horizon'), sky, 760);
}

function project() {
  const film = films[scene];
  const original = $('#backdrop');
  const photo = original.cloneNode();
  photo.removeAttribute('id');
  photo.alt = film.alt;
  dissolve($('.projection'), photo, 520);
  $('#source').textContent = film.name + '　' + (film.artist ? film.artist + '　' : '') +
    original.naturalWidth + ' × ' + original.naturalHeight + '　↗';
  $('#source').href = film.url;
}

async function changeScene(index) {
  const ticket = ++request;
  const step = index < target ? -1 : 1;
  target = (index + films.length) % films.length;
  hero.removeAttribute('aria-busy');
  if (scene === target) return;
  hero.setAttribute('aria-busy', 'true');
  const film = films[target];
  const next = new Image();
  next.alt = '';
  next.src = film.art;
  try {
    await next.decode();
  } catch {
    if (ticket === request) {
      target = scene;
      hero.removeAttribute('aria-busy');
      notice('无法打开这张图片，已保留原画面');
    }
    return;
  }
  if (ticket !== request) return;
  const last = $('#backdrop');
  last.style.objectPosition = getComputedStyle(last).objectPosition;
  last.removeAttribute('id');
  next.id = 'backdrop';
  scene = target;
  try { sessionStorage.setItem('sky-cover', String(scene)); } catch {}
  hero.dataset.scene = document.body.dataset.scene = scene;
  document.body.classList.toggle('night', Boolean(film.night));
  dissolve($('.scenery'), next, 740);
  horizon();
  if (viewer.open) project();
  updateCounter();
  hero.removeAttribute('aria-busy');
  reveal($('.masthead'), [
    { opacity: 0, translate: 22 * step + 'px 8px' },
    { opacity: 1, translate: '0 0' }
  ], 760, 135);
  reveal($('.flourish'), [{ clipPath: 'inset(-20% 110% -20% -10%)' }, { clipPath: 'inset(-20% -10%)' }], 840, 260);
  rise($('#film-name'), 85);
  rise($('#film-year'), 145);
  rise($('#current'));
  if (document.body.classList.contains('reading')) rise($('.letter-head'), 115);
}

function updateCounter() {
  const film = films[scene];
  $('#film-name').textContent = film.name;
  $('#film-year').textContent = film.year;
  $('#current').textContent = pad(scene + 1);
  $('.counter').style.setProperty('--progress', (scene + 1) * 100 / films.length + '%');
}
updateCounter();
$('#total').textContent = pad(films.length);
$('#prev').onclick = $('#viewer .reverse').onclick = () => changeScene(target - 1);
$('#next').onclick = $('#viewer .forward').onclick = () => changeScene(target + 1);
$('#expand-view').onclick = () => {
  $('.projection').replaceChildren();
  project();
  viewer.showModal();
};
$('#viewer .exit-view').onclick = () => viewer.close();
viewer.addEventListener('close', () => {
  const fading = viewer.getAnimations().map(anim => anim.finished);
  Promise.allSettled(fading).then(() => {
    if (!viewer.open) $('.projection').replaceChildren();
  });
});

if ($('#postcard')) $('#postcard').onclick = async () => {
  const ticket = ++cardRequest;
  card = (card + 1) % cards.length;
  const [src, alt] = cards[card];
  const photo = new Image();
  photo.src = src;
  photo.alt = alt;
  try {
    await photo.decode();
  } catch {
    if (ticket === cardRequest) {
      card = visibleCard;
      notice('无法打开这张明信片');
    }
    return;
  }
  if (ticket !== cardRequest) return;
  visibleCard = card;
  $('#postcard img').replaceWith(photo);
  reveal(photo, [{ opacity: .3 }, { opacity: 1 }], 420);
  reveal($('aside'), [{ rotate: '0deg' }, { rotate: '-3deg', translate: '0 -7px' }, { rotate: '0deg', translate: '0 0' }], 580);
};

horizon();
const weather = $('.weather');
for (let i = 0; i < 32; i++) {
  const spark = document.createElement('i');
  spark.style.left = (i % 8 + Math.random()) * 12.5 + '%';
  spark.style.top = 6 + (Math.floor(i / 8) + Math.random()) * 21 + '%';
  spark.style.animationDelay = -Math.random() * 10 + 's';
  weather.append(spark);
}
new IntersectionObserver(([entry]) => {
  weather.classList.toggle('paused', !entry.isIntersecting);
}).observe(hero);

for (const surface of [hero, viewer]) {
  let touch;
  surface.addEventListener('touchcancel', () => { touch = null; });
  surface.addEventListener('touchstart', event => {
    touch = event.touches.length === 1 && !event.target.closest('a,button,nav') ? event.touches[0] : null;
  }, { passive: true });
  // Suppress fling handling only after the gesture has clearly turned horizontal.
  surface.addEventListener('touchmove', event => {
    if (!touch || !event.cancelable || event.touches.length !== 1) return;
    const point = event.touches[0];
    if (Math.abs(point.clientX - touch.clientX) > Math.max(12, Math.abs(point.clientY - touch.clientY) * 1.7)) {
      event.preventDefault();
    }
  }, { passive: false });
  surface.addEventListener('touchend', event => {
    if (!touch) return;
    const dx = event.changedTouches[0].clientX - touch.clientX;
    const dy = event.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > Math.max(55, Math.abs(dy) * 1.7)) changeScene(target + (dx < 0 ? 1 : -1));
    touch = null;
  }, { passive: true });
}

function menu(open) {
  nav.classList.toggle('open', open);
  menuButton.setAttribute('aria-expanded', open);
  menuButton.setAttribute('aria-label', open ? '收起导航' : '展开导航');
  $('#nav-toggle use').setAttribute('href', open ? '#close' : '#menu');
}
menuButton.onclick = () => menu(!nav.classList.contains('open'));


const escapeText = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const icon = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>';
function dateLine(entry) {
  return '<time datetime="' + entry.date + '">' + entry.date.slice(5).replace('-', '.') + '<small>' + entry.date.slice(0, 4) + '</small></time>';
}


function filterPosts(category, tag) {
  let count = 0;
  for (const row of $$('.entry')) {
    row.hidden = Boolean((category && row.dataset.category !== category) ||
      (tag && !JSON.parse(row.dataset.tags).includes(tag)));
    if (!row.hidden) rise(row, Math.min(count++, 8) * 40);
  }
  $('#quantity').textContent = '共 ' + count + ' 篇文章';
  if ($('#no-results')) $('#no-results').hidden = count > 0;
  $$('#filters button').forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.filter === category));
}

const params = new URLSearchParams(location.search);
for (const btn of $$('#filters button')) {
  btn.onclick = () => filterPosts(btn.dataset.filter);
}
if ($('#archive')) {
  const category = params.get('category');
  const tag = params.get('tag');
  if (category || tag) {
    filterPosts(category, tag);
    const clear = $('#clear-filter');
    clear.hidden = false;
    clear.textContent = [category, tag && '# ' + tag].filter(Boolean).join(' · ') + '　×';
    clear.title = '清除筛选';
  }
}

let searchIndex;
async function search(input, output) {
  try {
    searchIndex ??= fetch('/search-index.json').then(response => {
      if (!response.ok) throw new Error('Search unavailable');
      return response.json();
    });
    const entries = await searchIndex;
    const key = input.value.trim().toLowerCase();
    output.innerHTML = entries.filter(e => e.search.includes(key)).map(entry =>
      '<a href="' + escapeText(entry.url) + '" class="result">' + dateLine(entry) + escapeText(entry.title) + '</a>'
    ).join('') || '<p class="note">没有找到匹配的文章，换个关键词试试。</p>';
  } catch {
    searchIndex = null;
    output.textContent = '搜索暂时不可用，请稍后重试。';
  }
}
if ($('#page-query')) {
  const input = $('#page-query');
  input.value = params.get('q') || '';
  input.oninput = () => search(input, $('#page-results'));
  input.oninput();
}

function show(title, mode, html) {
  panel.dataset.panel = mode;
  $('#panel-title').textContent = title;
  panelBody.innerHTML = html;
  if (!panel.open) panel.showModal();
  else rise(panelBody);
  $('#dismiss').focus({ preventScroll: true });
  panel.scrollTop = 0;
}

function openPanel(mode) {
  if (mode === 'email') show('联系邮箱', mode, $('#email-options').innerHTML);
  if (mode === 'toc') show('文章目录', mode, '<div class="compact-toc">' + $('#outline').innerHTML + '</div>');
  if (mode === 'gallery') {
    const buttons = films.map((film, i) =>
      '<button data-scene-id="' + i + '" aria-pressed="' + (i === scene) + '"><span class="still">' +
      '<img src="' + film.thumb + '" alt="' + film.alt + '"></span><small>' + film.year +
      '</small>' + film.name + (film.night ? ' · 夜空' : '') + '</button>').join('');
    const link = (url, name) => '<a href="' + url + '" target="_blank" rel="noopener">' + name + ' ↗</a>';
    show('光影集', mode, '<div class="gallery">' + buttons + '</div>' +
      '<p class="note">轻点切换封面。电影主题壁纸与同人插画的出处见下方链接。</p>' +
      '<p class="note credits">封面出处　' + films.map((film, i) => link(film.url, pad(i + 1) +
        (film.artist ? ' ' + film.artist : ''))).join('　') + '</p>' +
      '<p class="note credits">明信片出处　' + cards.map((item, i) => link(item[2], pad(i + 1))).join('　') + '</p>');
    $$('.gallery button').forEach((button, i) => rise(button, i * 32));
  }
  if (mode === 'search') {
    show('搜索文章', mode,
      '<form action="/search/" role="search"><input type="search" id="query" name="q" aria-label="搜索标题、标签或正文" placeholder="搜索标题、标签或正文" autocomplete="off"></form>' +
      '<div id="results" aria-live="polite"></div>');
    const input = $('#query');
    input.focus();
    input.oninput = () => search(input, $('#results'));
    input.oninput();
  }
}

document.addEventListener('click', event => {
  const item = event.target.closest('button,a');
  if (!menuButton.contains(event.target) && nav.classList.contains('open')) {
    if (nav.contains(event.target)) menuButton.focus();
    menu(false);
  }
  if (event.target === panel) panel.close();
  if (!item) return;
  const data = item.dataset;
  if (data.panel) openPanel(data.panel);
  if (data.sceneId !== undefined) {
    changeScene(Number(data.sceneId));
    panel.close();
    hero.scrollIntoView({ block: 'start' });
  }
  if (item.matches('a[data-section]') && panel.open) panel.close();
});

$('#dismiss').onclick = () => panel.close();
document.addEventListener('keydown', event => {
  if ($('#photo').open) return;
  if (viewer.open) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'ArrowLeft') changeScene(target - 1);
    if (event.key === 'ArrowRight') changeScene(target + 1);
    return;
  }
  if (panel.open) {
    if (event.key === 'Escape' && !event.isComposing) {
      event.preventDefault();
      panel.close();
    }
    return;
  }
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    menu(false);
    openPanel('search');
  }
  if (event.key === 'Escape' && nav.classList.contains('open')) {
    menu(false);
    menuButton.focus();
  }
  if (event.target.matches('input,textarea')) return;
  if (event.altKey || event.metaKey || event.ctrlKey || hero.getBoundingClientRect().bottom < 40) return;
  if (event.key === 'ArrowLeft') changeScene(target - 1);
  if (event.key === 'ArrowRight') changeScene(target + 1);
});

// A short original bell-like arpeggio. Audio is created only on a user gesture.
let audio;
let nextBar;
let bar = 0;
let timer;
const sound = $('#sound');
const chords = [[50,57,64,66,73,69],[45,52,61,64,71,68],[47,54,62,66,73,78],[43,50,59,62,69,66]];
function schedule() {
  if (nextBar > audio.currentTime + 0.5) return;
  nextBar = Math.max(nextBar, audio.currentTime + 0.08);
  chords[bar++ % chords.length].forEach((midi, i) => {
    const start = nextBar + [0,.53,1.07,1.6,2.67,3.2][i];
    const osc = audio.createOscillator();
    const envelope = audio.createGain();
    osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(i < 4 ? .055 : .036, start + .033);
    envelope.gain.exponentialRampToValueAtTime(.0001, start + 4.5);
    osc.connect(envelope).connect(audio.destination);
    osc.start(start);
    osc.stop(start + 4.6);
  });
  nextBar += 4.27;
}

function setSound(active) {
  clearInterval(timer);
  if (active) {
    if (!audio) {
      audio = new AudioContext();
      nextBar = audio.currentTime;
    }
    audio.resume();
    schedule();
    timer = setInterval(schedule, 250);
  } else if (audio) {
    audio.suspend();
  }
  sound.setAttribute('aria-pressed', active);
  sound.title = active ? '暂停背景音乐' : '播放背景音乐';
  sound.setAttribute('aria-label', sound.title);
}
sound.onclick = () => {
  const play = sound.getAttribute('aria-pressed') !== 'true';
  try {
    setSound(play);
    notice(play ? '正在播放 · 天空来信' : '音乐已暂停');
  } catch {
    setSound(false);
    notice('当前浏览器无法播放音乐');
  }
};
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  try {
    const saved = Number(sessionStorage.getItem('sky-cover'));
    if (films[saved] && saved !== scene) changeScene(saved);
  } catch {}
});
document.addEventListener('visibilitychange', () => {
  if (audio && sound.getAttribute('aria-pressed') === 'true') {
    if (document.hidden) audio.suspend();
    else audio.resume();
  }
});

const prose = $('#prose');
const photoDialog = $('#photo');

function prepareSample(pre) {
  const code = pre.querySelector('code');
  if (!code) return;
  const label = (code.className || pre.className).match(/language-([^\s]+)/)?.[1];
  const lines = code.textContent.replace(/\n$/, '').split('\n');
  const single = lines.length === 1;
  const sample = document.createElement('div');
  sample.className = single ? 'sample single wrapped' : 'sample';
  sample.innerHTML = '<div class="code-head">' + icon('brackets') +
    '<span class="language">' + escapeText(label || 'Code') + '</span>' +
    '<button class="wrap" aria-label="自动换行" title="' + (single ? '取消换行' : '自动换行') +
    '" aria-pressed="' + single + '">' + icon('wrap') + '</button>' +
    '<button class="copy-code" title="复制代码">' + icon('copy') + '<span aria-live="polite">复制</span></button></div>';
  const numbers = document.createElement('span');
  numbers.className = 'numbers';
  numbers.setAttribute('aria-hidden', 'true');
  numbers.textContent = lines.map((_, i) => i + 1).join('\n');
  pre.tabIndex = 0;
  pre.prepend(numbers);
  pre.replaceWith(sample);
  sample.append(pre);
}

function initReader() {
  prose.querySelectorAll('pre').forEach(prepareSample);
  prose.querySelectorAll('img:not(a img)').forEach(img => {
    img.dataset.image = '';
    img.tabIndex = 0;
    img.setAttribute('role', 'button');
    img.setAttribute('aria-label', '放大插图 ' + img.alt);
  });
  prose.querySelectorAll('table').forEach(table => {
    const wrapper = document.createElement('div');
    wrapper.className = 'table-scroll';
    table.replaceWith(wrapper);
    wrapper.append(table);
  });

  const headings = $$('#outline a').map(link => document.getElementById(decodeURIComponent(link.hash.slice(1))));
  let number = 0;
  headings.forEach((heading, i) => {
    if (!heading) return;
    heading.dataset.depth = $('#outline').children[i].dataset.depth;
    if (heading.dataset.depth === '0') heading.dataset.number = pad(++number);
  });
  let activeHeading = -1;
  let frame;
  function updateProgress() {
    frame = null;
    const area = prose.getBoundingClientRect();
    const end = area.bottom <= innerHeight + 2;
    const progress = end ? 1 : Math.min(1, Math.max(0, scrollY / Math.max(1, scrollY + area.bottom - innerHeight)));
    $('#reading-progress').style.transform = 'scaleX(' + progress + ')';
    $('#pct').textContent = Math.round(progress * 100) + '%';
    $('#float-toc').classList.toggle('on', area.top < 0 && headings.length > 0);
    if (!headings.length) return;
    let i = end ? headings.length - 1 : Math.max(0, headings.findLastIndex(h => h && h.getBoundingClientRect().top <= 60));
    if (i === activeHeading) return;
    activeHeading = i;
    const toc = $('#outline');
    const active = toc.children[i];
    toc.querySelector('[aria-current]')?.removeAttribute('aria-current');
    active.setAttribute('aria-current','location');
    const box = active.getBoundingClientRect();
    const bounds = toc.getBoundingClientRect();
    if (box.top < bounds.top || box.bottom > bounds.bottom) {
      toc.scrollTop += box.top - bounds.top - bounds.height * .4;
    }
  }
  function scheduleProgress() {
    if (!frame) frame = requestAnimationFrame(updateProgress);
  }
  window.addEventListener('scroll', scheduleProgress, {passive:true});
  window.addEventListener('resize', scheduleProgress);
  new ResizeObserver(scheduleProgress).observe(prose);
  scheduleProgress();
  $('#open-toc').onclick = $('#float-toc').onclick = () => openPanel('toc');
  prose.addEventListener('click', event => {
    const copy = event.target.closest('.copy-code');
    if (copy) return copySnippet(copy);
    if (event.target.matches('img[data-image]')) enlarge(event.target);
    const btn = event.target.closest('.wrap');
    if (btn) {
      const sample = btn.closest('.sample');
      const wrapped = sample.classList.toggle('wrapped');
      btn.setAttribute('aria-pressed', wrapped);
      btn.title = wrapped ? '取消换行' : '自动换行';
    }
  });
  prose.addEventListener('keydown', event => {
    if (event.target.matches('img[data-image]') && ['Enter',' '].includes(event.key)) {
      event.preventDefault();
      enlarge(event.target);
    }
  });
  photoDialog.onclick = () => photoDialog.close();
}

function enlarge(img) {
  const full = $('#photo img');
  full.src = img.src;
  full.alt = img.alt;
  photoDialog.showModal();
}
async function copySnippet(button) {
  const code = button.closest('.sample').querySelector('pre code');
  const text = code.textContent;
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    // Some browsers restrict the Clipboard API on local file previews.
    const field = document.createElement('textarea');
    field.value = text;
    field.readOnly = true;
    field.style.cssText = 'position:fixed;inset:0;opacity:0;pointer-events:none';
    document.body.append(field);
    let copied = false;
    try {
      field.select();
      copied = document.execCommand('copy');
    } catch {
      copied = false;
    } finally {
      field.remove();
      button.focus({preventScroll:true});
    }
    if (!copied) {
      const range = document.createRange();
      range.selectNodeContents(code);
      const selection = window.getSelection();
      selection.removeAllRanges();
      selection.addRange(range);
      notice('已选中代码，请手动复制');
      return;
    }
  }
  const label = button.querySelector('span');
  const symbol = button.querySelector('use');
  button.classList.add('done');
  label.textContent = '已复制';
  symbol.setAttribute('href', '#check');
  clearTimeout(button.resetTimer);
  button.resetTimer = setTimeout(() => {
    button.classList.remove('done');
    label.textContent = '复制';
    symbol.setAttribute('href', '#copy');
  }, 1600);
}

if (prose) initReader();
