# ASCEND 3.1

ASCEND is a personal, local-first workspace for daily routines, skincare notes, grooming, wardrobe planning, wellness habits, goals, and progress.

## Run it

This version is fully static and has no backend or build step.

- Open `index.html` directly in a browser, or
- Publish the folder to GitHub Pages.

## Visual refresh

- Full-image editorial cards on the overview page.
- Additional photo galleries for routines, wardrobe, and wellness.
- Large landscape visual on the wellness page.
- Slow image movement, hover zoom, staggered reveal animations, and smoother page transitions.
- Motion can be reduced in Settings.
- Editorial photography is loaded from Unsplash; an internet connection is needed to display the photographs.

## Files

- `index.html` — app structure
- `styles.css` — responsive visual system, layouts, themes, and animations
- `app.js` — navigation, interactions, local data, import/export, and V3 migration

## Data and privacy

- App data is stored in your browser using `localStorage` under `ascend-progress-v1`.
- ASCEND 3.1 reads and migrates the previous ASCEND V3 data without deleting the original data key.
- Existing routines, goals, saved products, profile preferences, and older training data are kept where their format is compatible.
- Use Settings → Export backup to save a JSON copy. Import a backup from the same place.
- No account, analytics, external API, or server is included.
- The editorial photographs are loaded from Unsplash when an internet connection is available. The app itself still works without them.

## Notes

This is a personal organization tool, not a medical or skincare diagnostic tool. Any skincare suggestions are general routine ideas, not medical advice.
