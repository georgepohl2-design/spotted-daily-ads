// The "new ad" marker: a red "1" on the gull in the toolbar, like an unread message in Slack.
// It uses Chrome's own badge, which Chrome draws itself, so the number shows on every
// computer. (Version 0.1.0 painted its own dot onto the icon: too small, no number on
// ordinary screens, and on some Macs it came out as a yellow blob.)
// The toolbar gull has no red square behind him, so the red "1" is the only red thing there.

export const DOT_COLOUR = '#D93025';
const ICONS = Object.fromEntries([16, 32, 48].map((s) => [s, `icons/toolbar${s}.png`]));

// Show or hide the red "1" on the toolbar icon.
export async function setNewDot(on) {
  // Always put the plain gull back first, wiping any icon an older version painted.
  await chrome.action.setIcon({ path: ICONS });
  await chrome.action.setBadgeBackgroundColor({ color: DOT_COLOUR });
  if (chrome.action.setBadgeTextColor) await chrome.action.setBadgeTextColor({ color: '#FFFFFF' });
  await chrome.action.setBadgeText({ text: on ? '1' : '' });
}
