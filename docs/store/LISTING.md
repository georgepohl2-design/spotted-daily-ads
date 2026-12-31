# Chrome Web Store listing: copy and paste

## Store listing tab

- **Name** (from the manifest): Spotted. Dope Daily Ad Campaigns
- **Summary** (from the manifest): Daily ad news and notifications: a dope ad campaign every weekday at midday. Who made it and why it's good. (Beta)
- **Category:** Fun (or the closest match the dashboard offers, e.g. Lifestyle)
- **Language:** English (UK)
- **Store icon:** `icons/icon128.png`
- **Small promo tile** (440x280): `docs/store/promo-tile.png` (made from `promo.html`)
- **Screenshots** (1280x800, up to 5, in this order): `1-notified.png`, `2-slack.png`, `3-week.png`, `4-whats-in-it.png`, `5-league.png`
- **Global promo video:** leave empty. We don't have one.
- **Marquee promo tile** (1400x560): `docs/store/marquee-tile.png`. Only used if Google features Spotted. on the store's front page.
- **Official URL:** leave empty. It needs a website domain you own and have verified with Google.
- **Homepage URL:** https://georgepohl2-design.github.io/spotted-daily-ads/
- **Support URL:** https://docs.google.com/forms/d/e/1FAIpQLSfLlMF6IJ3-YZ69MpcW8G3UamnhCpErtVRmsgW77TWPg_F0Qg/viewform (the feedback form)
- **Description:**

```
Get notified of one dope ad campaign a day. Every weekday at 12.

Get notified in Chrome, in Slack, or both. Free.

Every ad comes with:
• The brand and who made it
• Why it's good, in two blunt lines
• A link to watch or read more
• An award badge if it won something big
• A share button, so your mates see it too

The week:
• Mon, Wed, Fri: fresh work
• Tue, Thu: throwbacks. Not new. Still slaps.
• Weekends: the gull's off. Go outside.

Also inside:
• Guru says: a daily quote from ad legends, CMOs, founders and pretty famous dead people
• The Spotted League Table: who will win the gull crown and be king of all agencies?
• Archive: every past pick

A midday alert and a red "1" so you never miss one.

On Slack? Press "Add to Slack" on the setup page, then Allow. The ad lands at 12, just for you or in a channel for the whole team. It can't read your messages.

No tracking. No ads. Ironic, we know.

It's a beta, so be nice. Something broken? Hit the feedback link at the bottom.
```

## Privacy practices tab

- **Single purpose:** Shows one recent advertising campaign each weekday, with who made it and why it's good, as a Chrome alert and, if the user chooses, a Slack message.
- **Permission: storage:** Remembers, on your computer only, whether you've seen today's pick (for the red "1"), whether the test alert worked, whether Slack is connected, and keeps an offline copy of the picks.
- **Permission: alarms:** Wakes the extension at midday to check for the new pick, and hourly to update the red "1" (and send the midday alert late if the computer was asleep at noon).
- **Permission: notifications:** Shows one midday notification on weekdays with the brand, agency and campaign of the new pick, plus a test alert on the setup page when you ask for one.
- **Remote code:** No. All code is inside the extension. It only downloads a JSON data file.
- **Data usage:** tick **Personally identifiable information** only. If someone adds Spotted. to Slack, our server keeps their Slack user ID so it can message them (an ID counts, even without a name). Nothing else applies. Tick the three certification boxes.
- **Privacy policy URL:** https://github.com/georgepohl2-design/spotted-daily-ads/blob/main/PRIVACY.md

## Distribution tab

- **Visibility:** Public. It's labelled Beta at the end of the summary and the description, and in the popup. Not in the name.
  - Want a quieter start? Pick **Unlisted**: only people with the link can find it. Switch to Public later.
- **Regions:** All regions
- **Price:** Free
