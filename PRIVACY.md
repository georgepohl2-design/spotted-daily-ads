# Spotted. privacy policy

Last updated: 31 December 2026

**Short version: in Chrome, Spotted. collects nothing about you. If you add it to Slack, it keeps the few things it needs to send you the ad, and nothing else.**

## In Chrome

- **No accounts, no tracking, no analytics, no ads.**
- **No personal data leaves your browser** unless you choose to add Spotted. to Slack (see below). Spotted. never reads your browsing history, your tabs or the pages you visit.
- **What it downloads:** once a day it fetches a public list of ad picks, quotes and awards from `georgepohl2-design.github.io`. That request carries no information about you beyond what any web request does (your IP address reaches GitHub's servers, which is covered by [GitHub's privacy statement](https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement)).
- **What it stores, only on your computer** (Chrome's extension storage): the date you last opened it (for the red "1" that marks a new pick), the date of the last midday alert, whether the test alert on the setup page worked, whether Slack is connected, the last quote shown (so you don't get the same one twice) and a cached copy of the picks for when you're offline. Remove the extension and it's all gone.
- **Notifications** are made by your own Chrome on your own computer. Nothing is sent to a server to do that.
- **Email (optional, coming soon):** if you sign up for the weekly email, your address is held by the email service you sign up through, under its own privacy policy. The extension itself never sees it.
- **Feedback (optional):** the "Got feedback?" link, and the page that opens if you uninstall, go to a Google Form. It doesn't ask for your email or a sign-in. What you type there is held by Google Forms under [Google's privacy policy](https://policies.google.com/privacy). The extension itself sends nothing.
- **Sharing:** "Share this ad" copies a link to that ad's public page. The link says which ad it is, never who shared it.
- **Links** in the popup open the publisher's or brand's own site, which has its own privacy policy.

## In Slack (optional)

Nothing here happens unless you press "Add to Slack" and then Allow.

- **What it can do:** send messages. It can't read your messages, your channels' messages or your files.
- **What pressing "Add to Slack" sends:** your time zone, so midday is your midday, and the extension's own ID, so the setup page can show it worked. A cookie that lasts 10 minutes checks it's really you coming back from Slack.
- **What it keeps:** your Slack user ID and your workspace's ID, the ID of the chat it messages you in, your time zone, the date of the last ad it sent, and the key Slack gives it to send messages (locked before it's saved). If you add a team channel, it keeps that channel's ID, a time zone and the last date too. When you add a channel, it posts one hello there that says who added it.
- **What it doesn't keep:** your name, your email or anything you write.
- **Where:** in a small database at Cloudflare, under [Cloudflare's privacy policy](https://www.cloudflare.com/privacypolicy/). Slack handles the messages themselves, under [Slack's privacy policy](https://slack.com/privacy-policy). None of it is sold, shared or used for anything but sending the ad.
- **How to stop:** press the three dots on any ad and choose to stop. That deletes what's kept for that chat or channel. Removing Spotted. from your workspace deletes everything kept for it. Removing the Chrome extension does not stop Slack messages.
- **How long:** until you do one of those.

Questions, or want something deleted: open an issue at https://github.com/georgepohl2-design/spotted-daily-ads/issues
