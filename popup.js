import {
  loadData, todayISO, niceDate, pastPicks, pickToday, issueNumber, streetCred, safeUrl, store, weekday, daysBetween, beforeNoon, hasAgency,
  holidayName, isDayOff, nextAdWords,
} from './lib/data.js';
import { setNewDot } from './lib/newdot.js';
import { FEEDBACK_URL, shareUrl } from './lib/config.js';

const $ = (id) => document.getElementById(id);
const hasExt = typeof chrome !== 'undefined' && !!(chrome.runtime && chrome.runtime.id);

// For testing: popup.html?date=2026-12-25 pretends it's that day.
const params = new URLSearchParams(location.search);
const TODAY = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : todayISO();

const TITLES = { spotlight: 'Spotted.', guru: 'Guru says', league: 'Spotted League Table', archive: 'Archive' };

let DATA = null;
let SEEN_BEFORE = null; // what 'lastSeen' was when this popup opened

// Blue "New" tag: today's pick, the first time they open it. Gone the next time.
const isUnseen = (pick) => hasExt && pick.featureDate === TODAY && SEEN_BEFORE !== pick.featureDate;

// Small DOM helper: el('p', {class: 'x'}, 'text', childNode)
function el(tag, attrs = {}, ...kids) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === null || v === undefined || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'onclick') node.addEventListener('click', v);
    else node.setAttribute(k, v);
  }
  for (const kid of kids) {
    if (kid === null || kid === undefined || kid === false) continue;
    node.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return node;
}

function link(text, url, cls) {
  const href = safeUrl(url);
  if (!href) return el('span', { class: cls }, text);
  return el('a', { href, target: '_blank', rel: 'noopener', class: cls }, text);
}

// Award badge: only shown when the work has won a major award.
function stickerText(award) {
  return [award.prize, award.show].filter(Boolean).join(' · ');
}

function renderCard(s, fresh = false) {
  return el('article', { class: 'card' },
    fresh ? el('span', { class: 'new-tag' }, 'New') : null,
    el('p', { class: 'label' }, s.throwback ? `Throwback ${weekday(s.featureDate)}: still slaps` : `Spotted ${s.format || 'ad'}:`),
    s.throwback && s.format && s.format !== 'ad' ? el('span', { class: 'format-tag' }, s.format) : null,
    s.b2b ? el('span', { class: 'format-tag' }, 'B2B') : null,
    el('h2', { class: 'brand' }, s.brand),
    hasAgency(s)
      ? el('p', { class: 'agency' }, el('span', { class: 'by' }, 'by '), s.agency)
      : el('p', { class: 'agency none' }, 'No agency found'),
    el('div', { class: 'card-row' },
      el('p', { class: 'row-label' }, 'Campaign'),
      el('p', { class: 'campaign' }, `“${s.campaign}”`),
      s.award ? el('span', { class: 'sticker' }, stickerText(s.award)) : null,
    ),
    el('div', { class: 'card-row' },
      el('p', { class: 'row-label' }, "Why it's good"),
      el('p', { class: 'blurb' }, s.blurb),
    ),
    link(`${s.source.video ? 'Watch it on' : 'Read more on'} ${s.source.name} ↗`, s.source.url, 'btn'),
    renderShare(s),
    s.throwback
      ? el('p', { class: 'released' }, 'Not new. Won stuff. Deal with it.')
      : el('p', { class: 'released' }, `Released ${niceDate(s.campaignDate, true)}`),
  );
}

// Share: one click copies the ad's own page, ready to paste anywhere. Then the quick ways to send it.
function renderShare(s) {
  const url = shareUrl(s);
  const words = `${s.brand}${hasAgency(s) ? ` by ${s.agency}` : ''}: dope ad, have a look.`;
  const ways = el('p', { class: 'share-ways', hidden: '' }, 'Or send it on ',
    link('WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${words} ${url}`)}`), ', ',
    link('LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`), ' or ',
    link('Teams', `https://teams.microsoft.com/share?href=${encodeURIComponent(url)}`), '.');
  const box = el('input', { class: 'search', readonly: '', value: url, 'aria-label': 'Link to this ad', hidden: '' });
  const btn = el('button', { class: 'btn ghost share', onclick: async () => {
    ways.hidden = false;
    try {
      await navigator.clipboard.writeText(url);
      btn.textContent = 'Link copied. Paste it to someone.';
      btn.classList.add('copied');
    } catch (_) { // copying was blocked: show the link so they can copy it by hand
      btn.textContent = 'Copy this link:';
      box.hidden = false;
      box.select();
    }
  } }, 'Share this ad');
  return el('div', { class: 'share-box' }, btn, box, ways);
}

function renderEmpty() {
  return el('div', { class: 'empty' },
    el('img', { src: 'icons/icon128.png', alt: '' }),
    el('h2', {}, 'Nothing today'),
    el('p', {}, "Today's ad is running late. Blame the gull. Check back in a bit."),
    el('button', { class: 'btn ghost', onclick: () => showTab('archive') }, 'Have a look at old stuff'),
  );
}

// Weekends and major holidays: no new ad, just abuse. The button still shows the last one.
const DAYS_OFF = {
  Saturday: ['Why are you looking at me?', "It's Saturday. You shouldn't be working, you absolute loser. Go outside."],
  Sunday: ['On the seventh day, we rest.', 'Even the gull is having a lie-in.'],
  'Christmas Day': ["It's Christmas. Go away.", 'The gull is chilling. Go and eat a roast potato.'],
  'Boxing Day': ['Still chilling.', "It's Boxing Day. The gull is face down in the leftovers."],
  "New Year's Day": ['New year. Same gull.', "It's chilling. Don't talk to it about resolutions."],
  'Good Friday': ["It's Good Friday.", 'Good because nobody is working. The gull is chilling.'],
  'Easter Monday': ['The gull found the eggs.', "All of them. It's having a lie down."],
};
function renderDayOff(name, pick) {
  const [head, line] = DAYS_OFF[name];
  const box = $('tab-spotlight');
  return el('div', { class: 'empty' },
    el('img', { src: 'icons/icon128.png', alt: '' }),
    el('h2', {}, head),
    el('p', {}, `${line} New ad ${nextAdWords(TODAY)}.`),
    pick
      ? el('button', { class: 'btn ghost', onclick: () => box.replaceChildren(renderCard(pick)) }, `Fine. Show me ${weekday(pick.featureDate)}'s`)
      : null,
  );
}

/* ---------- Spotlight ---------- */
function renderSpotlight() {
  const spots = DATA.spotlights.spotlights;
  const pick = pickToday(spots, TODAY);
  const box = $('tab-spotlight');
  const off = isDayOff(TODAY);
  if (off) box.replaceChildren(renderDayOff(holidayName(TODAY) || weekday(TODAY), pick));
  else box.replaceChildren(pick ? renderCard(pick, isUnseen(pick)) : renderEmpty());
  // Weekday morning: today's pick isn't out yet, so say when it lands.
  const today = spots.some((s) => s.featureDate === TODAY);
  if (!off && today && TODAY === todayISO() && beforeNoon()) {
    box.prepend(el('p', { class: 'muted small drop-note' }, `Today's pick drops at 12:00.${pick ? " Here's the last one." : ''}`));
  }
  $('mast-meta').dataset.spotlight = off ? 'Closed' : pick ? `No. ${String(issueNumber(spots, pick)).padStart(3, '0')}` : '';
}

/* ---------- Guru says ---------- */
// One quote a day: everyone gets the same one, and it changes at midnight.
function renderGuru() {
  const quotes = DATA.quotes.quotes;
  if (!quotes.length) return;
  let i = ((daysBetween('2026-01-01', TODAY) % quotes.length) + quotes.length) % quotes.length;
  const forced = Number(params.get('quote')); // for screenshots: ?quote=3
  if (params.has('quote') && quotes[forced]) i = forced;
  const q = quotes[i];
  $('quote-text').textContent = `“${q.text}”`;
  const a = $('quote-person');
  a.textContent = `${q.person} ↗`;
  const href = safeUrl(q.link);
  if (href) a.href = href; else a.removeAttribute('href');
}

/* ---------- Spotted League Table ---------- */
// Agencies only (in-house brand teams are left out). Top three get a prize: the gull crown, a medal and a real wooden spoon.
const PODIUM = { 1: ['crown', 'King of all agencies'], 2: ['🥈', 'First loser'], 3: ['spoon', 'Wooden spoon'] };
let showAll = false;
function renderLeague() {
  const rows = streetCred(DATA.league, DATA.spotlights.spotlights, TODAY);
  const list = $('league-list');
  const shown = showAll ? rows : rows.slice(0, 10);
  list.replaceChildren(...shown.map((r, idx) => {
    const rank = idx + 1;
    const why = [r.prizes ? `${r.prizes} top prize${r.prizes > 1 ? 's' : ''}` : null, r.features ? `spotted ${r.features}×` : null].filter(Boolean).join(', ');
    const medal = PODIUM[rank];
    return el('li', { title: why, class: medal ? `podium podium-${rank}` : null },
      el('span', { class: 'who-row' },
        el('span', { class: 'rank' }, rank === 1 || rank === 3 ? el('img', { class: medal[0], src: `icons/${medal[0]}.svg`, alt: `${rank}.` }) : medal ? medal[0] : `${rank}.`),
        el('span', { class: 'who' }, r.name, medal ? el('span', { class: 'podium-label' }, medal[1]) : null)),
      el('span', { class: 'cred' }, r.cred),
    );
  }));
  const more = $('league-more');
  more.hidden = rows.length <= 10;
  more.textContent = showAll ? 'Just the top 10' : `See the rest (${rows.length - 10} more)`;
  $('league-shows').textContent = `Starting points from: ${DATA.league.showsCounted.join(', ')}. Updated every weekday.`;
}

/* ---------- Archive ---------- */
function renderArchive() {
  const q = $('archive-search').value.trim().toLowerCase();
  const picks = pastPicks(DATA.spotlights.spotlights, TODAY);
  const hits = picks.filter((s) => {
    if (!q) return true;
    const hay = [s.brand, s.agency, s.campaign, s.blurb, s.source.name,
      s.award ? stickerText(s.award) : '', ...(s.tags || [])].join(' ').toLowerCase();
    return q.split(/\s+/).every((word) => hay.includes(word));
  });
  $('archive-list').replaceChildren(...hits.map((s) => el('li', {},
    el('button', { onclick: () => openArchiveItem(s) },
      el('span', {}, el('b', {}, s.brand), el('span', { class: 'by' }, hasAgency(s) ? ` by ${s.agency}` : ' · no agency found')),
    ),
  )));
  $('archive-empty').hidden = hits.length > 0;
}

function openArchiveItem(s) {
  $('archive-card').replaceChildren(renderCard(s));
  $('archive-list-view').hidden = true;
  $('archive-detail-view').hidden = false;
}

function closeArchiveItem() {
  $('archive-detail-view').hidden = true;
  $('archive-list-view').hidden = false;
}

/* ---------- The gull ---------- */
// Hover: it grows and glares. Click: it squawks and tells you off.
const GULL_LINES = [
  'What do you want?', 'Do I look like I\'m working?', 'Stop poking me.', 'Oi. Hands off.',
  'I\'m on my break.', 'Go and read the ad.', 'That\'s my good side. Rude.', 'Squawk. Happy now?',
  'I bite, you know.', 'Have you got chips?',
];
const HOLIDAY_LINES = ['I\'m chilling. Go away.', 'It\'s a holiday. Shoo.', 'Not today, mate.'];
const WEEKEND_LINES = ['It\'s the weekend. Leave me alone.', 'Not today, mate.', 'Go outside. Seriously.'];
let gullLast = -1; let bubbleTimer = null;
function squawk() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime;
    [0, 0.17].forEach((delay, n) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(1700 - n * 250, t + delay);
      osc.frequency.exponentialRampToValueAtTime(650, t + delay + 0.14);
      filter.type = 'bandpass'; filter.frequency.value = 1400; filter.Q.value = 1.2;
      gain.gain.setValueAtTime(0.0001, t + delay);
      gain.gain.exponentialRampToValueAtTime(0.25, t + delay + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.15);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(t + delay); osc.stop(t + delay + 0.16);
    });
    setTimeout(() => ctx.close(), 700);
  } catch (_) { /* no sound, no drama */ }
}
function pokeGull() {
  const gull = $('gull');
  const lines = holidayName(TODAY) ? HOLIDAY_LINES : isDayOff(TODAY) ? WEEKEND_LINES : GULL_LINES;
  let i = Math.floor(Math.random() * lines.length);
  if (lines.length > 1 && i === gullLast) i = (i + 1) % lines.length;
  gullLast = i;
  squawk();
  gull.classList.remove('squawk'); void gull.getBoundingClientRect(); gull.classList.add('squawk');
  const bubble = $('gull-bubble');
  bubble.textContent = lines[i];
  bubble.hidden = false;
  gull.classList.add('glare'); // keeps glaring while it talks
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => { bubble.hidden = true; gull.classList.remove('glare'); }, 2200);
}

/* ---------- Tabs ---------- */
function showTab(name) {
  for (const b of document.querySelectorAll('.tabs button')) {
    b.setAttribute('aria-selected', String(b.dataset.tab === name));
  }
  for (const key of Object.keys(TITLES)) $('tab-' + key).hidden = key !== name;
  $('mast-title').textContent = TITLES[name];
  document.querySelector('.beta-tag').hidden = name === 'league'; // the long title needs the room
  $('feedback').hidden = !(FEEDBACK_URL && name === 'spotlight');
  $('mast-meta').textContent = name === 'spotlight' ? ($('mast-meta').dataset.spotlight || '') : name === 'league' ? '2K26 season' : '';
  if (name === 'archive') closeArchiveItem();
}

/* ---------- Start ---------- */
async function start() {
  for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => showTab(b.dataset.tab));
  $('gull').addEventListener('click', pokeGull);
  $('gull').addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pokeGull(); } });
  $('archive-search').addEventListener('input', renderArchive);
  $('archive-back').addEventListener('click', closeArchiveItem);
  $('league-more').addEventListener('click', () => { showAll = !showAll; renderLeague(); });
  if (FEEDBACK_URL) $('feedback-link').href = FEEDBACK_URL;

  DATA = await loadData();
  SEEN_BEFORE = await store.get('lastSeen');
  renderSpotlight();
  renderGuru();
  renderLeague();
  renderArchive();
  const startTab = params.get('tab');
  showTab(TITLES[startTab] ? startTab : 'spotlight');

  // Until alerts are proven to work, nudge them to set it up. No way to dismiss it on purpose:
  // it goes for good only once they say the test worked or click a Spotted alert.
  if (hasExt && !(await store.get('alertsChecked'))) $('alert-nudge').hidden = false;

  // Opening the popup counts as "seen": clear the red "1". It records the pick shown,
  // so a peek in the morning (yesterday's pick) doesn't cancel today's midday alert.
  const shown = pickToday(DATA.spotlights.spotlights, TODAY);
  if (shown) await store.set('lastSeen', shown.featureDate);
  if (hasExt) setNewDot(false).catch(() => {});
}

start().catch((err) => {
  console.error(err);
  $('tab-spotlight').replaceChildren(el('p', { class: 'muted' }, "Something broke. The gull is looking into it."));
});
