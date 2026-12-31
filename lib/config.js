// Where the extension looks for fresh picks.
// This is the public GitHub Pages copy of the /data folder in the repo.
// If it can't be reached, the copy bundled inside the extension is used instead.
export const REMOTE_BASE = 'https://georgepohl2-design.github.io/spotted-daily-ads/data/';

// A pick is never shown once its campaign is older than this many days.
export const MAX_AGE_DAYS = 28;

// The feedback form (a Google Form). Linked at the bottom of the Spotted tab, on the
// setup page, and opened when someone uninstalls. Empty = the links stay hidden.
export const FEEDBACK_URL = 'https://docs.google.com/forms/d/e/1FAIpQLSfLlMF6IJ3-YZ69MpcW8G3UamnhCpErtVRmsgW77TWPg_F0Qg/viewform';

// The small server that sends the midday Slack message. Empty = Slack says "Coming soon".
// When this is filled in, add the same address to "externally_connectable" in manifest.json,
// so the page people land on after pressing Allow can tell Spotted. it worked.
export const SLACK_URL = 'https://spotted-slack.georgepohl2.workers.dev';

// Every ad has its own page to share, with a picture and a way to get Spotted.
// Made by scripts/build_share.py.
export const shareUrl = (pick) => new URL(`../ad/${pick.featureDate}/`, REMOTE_BASE).href;
