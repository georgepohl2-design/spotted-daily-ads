// Opens once, on install, and from "Alerts and Slack" in the popup.
// Two things to do, Slack and the Chrome alert, then done. A gull walks along the progress bar.
import { store, loadData, pastPicks, todayISO, alertMessage, alertTitle, beforeNoon, isDayOff, nextAdWords } from './lib/data.js';
import { setNewDot } from './lib/newdot.js';
import { FEEDBACK_URL, SLACK_URL } from './lib/config.js';

if (FEEDBACK_URL) { document.getElementById('feedback-link').href = FEEDBACK_URL; document.getElementById('feedback').hidden = false; }

const $ = (id) => document.getElementById(id);
const hasExt = typeof chrome !== 'undefined' && !!(chrome.runtime && chrome.runtime.id);

const platform = navigator.userAgentData?.platform || navigator.platform || '';
const isMac = /Mac/i.test(platform);
const isWin = /Win/i.test(platform);

const SETUP = isMac ? [
  'Click <b>Open alert settings</b>. It opens <b>Google Chrome Helper (Alerts)</b> in your Mac\'s settings. (If you land on the full list instead, scroll down and click it.) This is the one the midday alert comes through.',
  'Turn on <b>Allow notifications</b> and pick <b>Alerts</b>, so it stays on screen until you click it.',
  'Make sure <b>Focus</b> (Do Not Disturb) is off at midday.',
] : isWin ? [
  'Click the button above (or open <b>Settings</b>, then <b>System</b>, then <b>Notifications</b>).',
  'Turn notifications on, and turn on <b>Google Chrome</b>.',
  'Make sure <b>Do not disturb</b> is off at midday.',
] : [
  'Open your computer\'s notification settings.',
  'Allow notifications from <b>Google Chrome</b>.',
  'Make sure Do Not Disturb is off at midday.',
];
// Jump straight to the right settings page (the computer asks "Open System Settings?" first).
// On a Mac, straight to "Google Chrome Helper (Alerts)": the midday alert stays on screen,
// and macOS sends those through that helper, not through "Google Chrome" itself.
const MAC_ALERTS = 'x-apple.systempreferences:com.apple.Notifications-Settings.extension?id=com.google.Chrome.framework.AlertNotificationService';
const SETTINGS = isMac ? MAC_ALERTS : isWin ? 'ms-settings:notifications' : null;
if (SETTINGS) { $('open-settings').href = SETTINGS; $('open-settings').hidden = false; }

$('setup-steps').innerHTML = SETUP.map((s) => `<li>${s}</li>`).join('');

function show(id) {
  for (const x of ['did-it', 'fix']) $(x).hidden = x !== id;
}

// ---------- The steps and the progress bar ----------

const state = { chrome: !!(await store.get('alertsChecked')), slack: !!(await store.get('slackOn')), pin: false };
// The preview can pretend with ?slack=demo. In Chrome it needs the real address.
const SLACK = SLACK_URL || (!hasExt && new URLSearchParams(location.search).get('slack') === 'demo' ? 'https://slack.example' : '');
let at = 0;

function paint() {
  const done = { 1: state.slack, 2: state.chrome, 3: at === 3 };
  const names = { 1: 'Slack', 2: 'Chrome alert', 3: 'Done' };
  for (const n of [1, 2, 3]) {
    $('go-' + n).parentElement.classList.toggle('done', done[n]);
    $('go-' + n).textContent = (done[n] ? '✓ ' : '') + names[n];
  }
  const line = (name, on, off, n) => `<li><span>${name}</span>${on ? '<b>✓ On</b>' : `<button class="link" data-go="${n}">${off}</button>`}</li>`;
  $('summary').innerHTML = line('Slack', state.slack, 'Add it', 1) + line('Chrome alert', state.chrome, 'Check it', 2);
  for (const b of $('summary').querySelectorAll('[data-go]')) b.addEventListener('click', () => go(Number(b.dataset.go)));
  $('pin').hidden = state.pin;
}

let saidHello = false;
function go(n) {
  at = n;
  for (const x of [1, 2, 3]) {
    $('step-' + x).hidden = x !== n;
    if (x === n) $('go-' + x).setAttribute('aria-current', 'step');
    else $('go-' + x).removeAttribute('aria-current');
  }
  $('fill').style.width = $('walker').style.left = `${(n / 3) * 100}%`;
  const today = todayISO();
  const next = !isDayOff(today) && beforeNoon() ? 'today at midday' : nextAdWords(today);
  $('next-ad').textContent = `Next ad: ${next}. The gull's on it.`;
  paint();
  // Say hello when they get here. On a computer that's never asked about Chrome alerts,
  // this is what makes the "Allow notifications?" box appear. Not once alerts are checked.
  if (n === 2 && hasExt && !state.chrome && !saidHello) {
    saidHello = true;
    notify("You're in. This is what the midday alert looks like.").catch(() => {});
  }
}
for (const n of [1, 2, 3]) $('go-' + n).addEventListener('click', () => go(n));
const afterSlack = () => go(state.chrome ? 3 : 2);
$('skip-1').addEventListener('click', afterSlack);
$('next-1').addEventListener('click', afterSlack);
$('skip-2').addEventListener('click', () => go(3));

// ---------- Slack: one click here, then Allow on Slack's own page ----------

function paintSlack(step) { // 1 not started, 2 waiting for Allow, 3 connected
  $('slack-soon').hidden = !!SLACK || step === 3;
  $('slack-add').hidden = !SLACK || step === 3;
  $('slack-on').hidden = $('next-1').hidden = step !== 3;
  $('skip-1').hidden = $('slack-lead').hidden = step === 3;
  $('slack-add').textContent = step === 2 ? 'Open Slack again' : 'Add to Slack';
  $('slack-note').textContent = step === 2 ? "Slack is open in another tab. Press Allow there, then come back here. If your company checks apps first, send the request and try again once they say yes."
    : step === 3 ? 'To stop, press the three dots on any ad.'
      : "Just for you, or in a channel for the whole team. Spotted. can't read your Slack.";
}
if (SLACK) {
  const url = new URL('/slack/install', SLACK);
  url.searchParams.set('tz', Intl.DateTimeFormat().resolvedOptions().timeZone);
  if (hasExt) url.searchParams.set('ext', chrome.runtime.id);
  $('slack-add').href = url.href;
}
$('slack-add').addEventListener('click', () => paintSlack(2));
function slackConnected() { state.slack = true; paintSlack(3); paint(); }
// The background worker saves this the moment Slack says yes.
if (hasExt) chrome.storage.onChanged.addListener((c) => { if (c.slackOn && c.slackOn.newValue) slackConnected(); });

// ---------- Pin ----------

// Chrome can tell us when the gull is pinned, so that last tip goes away by itself.
async function checkPin() {
  try { state.pin = (await chrome.action.getUserSettings()).isOnToolbar; } catch (_) { return; }
  $('pin').hidden = state.pin;
}
if (hasExt) { checkPin(); setInterval(checkPin, 1000); }

// ---------- Step 2: the Chrome alert ----------

// Sent exactly like the real midday alert (stays on screen until clicked). On a Mac those
// go through "Google Chrome Helper (Alerts)", so the test only passes if that's allowed too.
async function notify(message, title = 'Spotted.') {
  await chrome.notifications.clear('spotted-test');
  await chrome.notifications.create('spotted-test', {
    type: 'basic', iconUrl: 'icons/icon128.png', title, message, priority: 2, requireInteraction: true,
  });
}

// The test looks exactly like a real midday alert, using the latest pick.
async function testAlert() {
  try {
    const data = await loadData();
    const pick = pastPicks(data.spotlights.spotlights, todayISO())[0];
    if (pick) return [alertMessage(pick), alertTitle(pick)];
  } catch (_) { /* fall back below */ }
  return ["You'll get one of these at 12:00 every weekday.", 'Spotted.'];
}

async function sendTest() {
  if (!hasExt) return show('did-it'); // page opened outside the extension (preview)
  if ((await chrome.notifications.getPermissionLevel()) === 'denied') {
    $('fix-text').innerHTML = '<b>Chrome has blocked Spotted\'s alerts.</b> Go to chrome://extensions, open Spotted. and allow notifications.';
    return show('fix');
  }
  await notify(...(await testAlert()));
  setNewDot(true).catch(() => {}); // and the red "1" on the gull; opening the popup clears it
  setTimeout(() => show('did-it'), 1200);
}

$('send-test').addEventListener('click', sendTest);
$('try-again').addEventListener('click', sendTest);
$('yes').addEventListener('click', async () => {
  await store.set('alertsChecked', true);
  state.chrome = true;
  show('');
  $('send-test').textContent = 'Send another test';
  go(3);
});
$('no').addEventListener('click', () => show('fix'));

// ---------- Start ----------

// Coming back later? Start at the first thing not done.
paintSlack(state.slack ? 3 : 1);
go(!state.slack ? 1 : !state.chrome ? 2 : 3);
