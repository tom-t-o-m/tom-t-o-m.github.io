# Ministry of Gains – handover notes for a new chat

Attach `my-tracker.zip` (the latest app) together with this file, and start with:
"Here's my Ministry of Gains app and the handover notes. Please read them before we carry on."

## About me
- UK-based beginner coder. Plain English, short summaries please.
- Never use anything that costs money; free options only.
- I'd rather avoid Chinese products/services.
- My phone is a Samsung S25 Ultra.
- Don't overwrite my data or backups.

## What the app is
- A local web app: calories and macros (food diary with a "ration book" look), workouts, bodyweight, body measurements and a shopping list.
- Plain HTML/CSS/JS with no build step. Pages are switched by `#hash` (`js/app.js`).
- Data is kept in the phone's browser storage (localStorage key `myTracker.data.v1`, defaults in `js/store.js`).
- Two themes: Futuristic (the main one) and Samurai (`html[data-theme="samurai"]` rules in `style.css`).
- The app opens on Bodyweight, and every page change scrolls to the top.

## How it reaches my phone
- Hosted free on GitHub Pages at https://tom-t-o-m.github.io (repo `tom-t-o-m.github.io`, public).
- To update: unzip, then GitHub → Add file → Upload files → drag everything that's inside the folder → Commit. Then in the app tap More → Check for updates.
- Offline-first: `sw.js` always serves the copy saved on the phone and only downloads when I tap "Check for updates".
  - **Every release: bump `version` in `version.json`, and add any new files to its `files` list.**
  - Avoid editing `sw.js`, because changing it makes phones re-download the app automatically.
- The Android app was built free with PWABuilder (a TWA). Address-bar fix: `.well-known/assetlinks.json`, plus `.nojekyll` and `_config.yml`.
- **To do:** rebuild in PWABuilder so the home-screen icon and name change to the MoG seal and "MoG".
  - Reuse the existing signing key (Signing key → "Use mine", upload the keystore with the passwords from signing-key-info.txt).
  - Set App version code to 2.
  - Untick notification and location delegation.
  - Then install over the top of the old app.

## Current state (version 33)
- Name: Ministry of Gains ("MoG"). Logo: the "HUD seal" (cyan ring, amber "Dept. of Progress", dumbbell). Icon files are in `icons/`.
- Workouts page:
  - Front view = my AI figure image (`assets/model/figure-front.jpg`) with traced muscle outlines (`PHOTO_FRONT` + `photoFront()` in `js/body.js`). Muscle keys: traps, delts, chest, biceps, triceps, forearms, abs, obliques, quads, calves.
  - Back view = the old drawn model, a placeholder until I make a matching back image.
  - On the phone, the model stays pinned at the top while scrolling.
- Bodyweight: Week / Month / All time (starts at my first weigh-in), plus a "Show next 30 days" projection switch (off by default on the phone).
- Tracker: calorie and protein charts (protein capped at 200g), and the calendar with ‹ › and swipe to change month.
- Food diary: My foods (edit/delete), portions (e.g. "1 bar = 30g").

## Next up
1. A back-view figure image: same body, pose, lighting and floor ring as `newmodel.png`, seen from behind. Trace lats, lower back, glutes, hamstrings, traps, rear delts, triceps and calves the same way, then replace the drawn back view.
2. (Done in v32) Live workout tracker: routines (name + exercises + sets), Start workout, set rows pre-filled set-for-set from last time, tick → 1m45 rest timer (buzz + flash, no permissions), figure lights the current exercise, Finish & save / Abandon, resumes after closing, "in progress" bar on other pages. Code: the "Routines and live workouts" section near the end of `js/workouts.js`; data in `Store.data.routines` and `Store.data.liveWorkout`.
3. Other ideas we discussed: backup nudges, copying yesterday's meals or saved meals, a goal weight with an estimated date, home-screen shortcuts (do these in the same PWABuilder rebuild), and a weekly summary.

## Rules so a new chat doesn't go off in a weird direction
- **Don't redesign or restyle anything I haven't asked for.** Change only what the task needs, and leave the other pages alone.
- **Read the existing code first** (`index.html`, `style.css`, the relevant file in `js/`) and copy its patterns, CSS classes and colours. Don't introduce frameworks, new libraries or a new visual style.
- Before showing me anything, screenshot the page **before and after** at 412×891 and check that nothing else changed.

## How we work
- Show me a preview or picture before building anything big. I find the design canvas hard to use, so send pictures in the chat.
- Test at the S25 Ultra size (412×891) and on desktop. Send me a zip of the whole app folder each time.
