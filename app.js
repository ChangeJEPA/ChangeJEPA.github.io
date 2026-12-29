'use strict';

const $ = selector => document.querySelector(selector);
const $$ = selector => [...document.querySelectorAll(selector)];

// Two fans of paths, fading toward the paper title.
function ribbons() {
  const range = (n, draw) => Array.from({length: n}, (_, i) => draw(i / (n - 1))).join('');
  const fan = (right = false) => range(38, t => {
    const d = right
      ? `M1450 ${85 + 190*t} C1265 ${385 - 260*t},1210 ${14 + 270*t},990 ${163 + 15*t}`
      : `M-10 ${87 + 205*t} C130 ${28 + 325*t},212 ${351 - 279*t},450 ${158 - 8*t}`;
    return `<path d="${d}" />`;
  });
  $('.waves').innerHTML = `<svg viewBox="0 0 1440 460" preserveAspectRatio="none">
    <defs>
      <linearGradient id="fade"><stop stop-color="#8663ec" stop-opacity=".43"/><stop offset=".5" stop-color="#9d85fb" stop-opacity=".26"/><stop offset=".95" stop-color="#c5acff" stop-opacity="0"/></linearGradient>
      <linearGradient id="reverse" href="#fade" x1="1" x2="0"/>
    </defs>
    <g stroke-width=".85" stroke="url(#fade)">${fan()}</g>
    <g stroke-width=".85" stroke="url(#reverse)">${fan(true)}</g>
  </svg>`;
  const stream = range(36, t => `<path d="M-4 ${394 + 130*t} C298 ${358+8*t},465 ${521-180*t},720 ${430-29*t} S1050 ${338+119*t},1110 ${113+303*t}"/>`);
  $('.dots').insertAdjacentHTML('afterend', `<svg class="stream" viewBox="0 0 1100 480" preserveAspectRatio="none" aria-hidden="true"><g stroke="#ac94ff" opacity=".23" stroke-width=".8">${stream}</g></svg>`);
}
ribbons();

const menu = $('.menu');
function showMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  $('.navlinks').classList.toggle('open', open);
}
document.addEventListener('click', event => {
  showMenu(menu.contains(event.target) && menu.getAttribute('aria-expanded') !== 'true');
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && $('.navlinks.open')) {
    showMenu(false);
    menu.focus();
  }
});
const links = $$('.navlinks a');
const sections = links.map(link => $(link.hash));
function currentSection() {
  const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
  const current = atBottom ? links.length - 1 : sections.reduce((active, section, i) =>
    section.getBoundingClientRect().top <= window.innerHeight * .32 ? i : active, 0);
  if (links[current].hasAttribute('aria-current')) return;
  links.forEach(link => link.removeAttribute('aria-current'));
  links[current].setAttribute('aria-current', 'location');
}
window.addEventListener('scroll', currentSection, {passive: true});
window.addEventListener('resize', currentSection);
currentSection();

const dialog = $('#player');
const film = $('#player video');
const motion = $('#motion');
$('#watch').addEventListener('click', event => {
  if (!dialog.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  motion.pause();
  dialog.showModal();
  film.play().catch(() => {}); // Native controls remain available if autoplay is blocked.
});
$('#close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener('close', () => film.pause());

const tasks = $$('[data-task]');
const notes = [
  $('#task-note').textContent,
  'PushT · Five numbers describe how the pusher and block move and how the block rotates.',
  'Reacher · Two angles track the rotations of the shoulder and elbow.',
  'Cube · Six values track the displacement and change in apparent size of the cube and gripper.'
];
const player = $('.demo-player');
const toggle = $('#toggle');
const seek = $('.controls input');
const fullscreen = $('#fullscreen');
const phone = matchMedia('(max-width: 700px)');
if (phone.matches) motion.poster = 'assets/motion-mobile.jpg';
function updateDemo() {
  const time = motion.currentTime;
  const active = Math.min(tasks.length - 1, Math.floor(time / 6));
  if (tasks[active].getAttribute('aria-pressed') !== 'true') {
    tasks.forEach((button, i) => button.setAttribute('aria-pressed', String(i === active)));
    $('#task-note').textContent = notes[active];
  }
  seek.value = time;
  $('#elapsed').textContent = '0:' + String(Math.floor(time)).padStart(2, '0') + ' / 0:24';
}
function playMotion() {
  motion.play().catch(error => {
    if (error.name === 'AbortError') return;
    motion.controls = true;
    $('.controls').hidden = true;
  });
}
function updateToggle() {
  toggle.setAttribute('aria-label', motion.paused ? 'Play demo' : 'Pause demo');
  toggle.querySelector('use').setAttribute('href', motion.paused ? '#play' : '#pause');
}
function togglePlayback() {
  if (motion.paused) playMotion();
  else motion.pause();
}
motion.addEventListener('timeupdate', updateDemo);
motion.addEventListener('play', updateToggle);
motion.addEventListener('pause', updateToggle);
motion.addEventListener('click', () => { if (!motion.controls) togglePlayback(); });
toggle.addEventListener('click', togglePlayback);
seek.addEventListener('input', () => {
  motion.currentTime = Number(seek.value);
  updateDemo();
});
tasks.forEach((button, i) => button.addEventListener('click', () => {
  motion.currentTime = 6 * i;
  updateDemo();
  playMotion();
}));
fullscreen.hidden = !(document.fullscreenEnabled || motion.webkitEnterFullscreen);
fullscreen.addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else if (document.fullscreenEnabled) player.requestFullscreen();
  else motion.webkitEnterFullscreen();
});
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !document.fullscreenElement) motion.pause();
  }).observe(player);
}
motion.controls = false;
$('.controls').hidden = false;

// Sort the displayed means, ignoring the standard deviations after each value.
const table = $('.score-table table');
$$('thead button').forEach(button => button.addEventListener('click', () => {
  const th = button.closest('th');
  const ascending = th.getAttribute('aria-sort') === 'descending';
  const score = row => parseFloat(row.cells[th.cellIndex].textContent);
  const rows = Array.from(table.tBodies[0].rows);
  rows.sort((a, b) => (ascending ? 1 : -1) * (score(a) - score(b)));
  table.tBodies[0].append(...rows);
  table.querySelector('[aria-sort]').removeAttribute('aria-sort');
  th.setAttribute('aria-sort', ascending ? 'ascending' : 'descending');
}));

let copyTimer;
$('#copy-btn').addEventListener('click', async () => {
  const bib = $('#bib');
  const feedback = $('#copy-btn span');
  let copied;
  try {
    await navigator.clipboard.writeText(bib.textContent);
    copied = true;
  } catch {
    const selection = window.getSelection();
    selection.selectAllChildren(bib);
    copied = document.execCommand('copy');
    if (copied) selection.removeAllRanges();
  }
  feedback.textContent = copied ? 'Copied!' : 'Select and copy';
  clearTimeout(copyTimer);
  copyTimer = setTimeout(() => { feedback.textContent = 'Copy BibTeX'; }, 2200);
});
