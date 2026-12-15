# Huddle

Kid-friendly head-coach football app: playbook + play designer, coach analysis, drive mode,
Coach School lessons/challenges, and a multi-game Game Center with real NFL rosters.

## Files
- `index.html` – layout + styles
- `engine.js` – teams, formations, plays, defense logic, coach analysis
- `app.js` – UI, field simulation, school, game center, celebrations
- `data.js` – rosters + 2026 schedule/scores (generated)
- `data-pipeline/mkdata.py` – rebuilds data.js from nflverse

## Run locally
    npx serve .        # or: python3 -m http.server
Then open http://localhost:3000 (or :8000).

## Refresh rosters & scores
    curl -L -o rosters.csv https://github.com/nflverse/nflverse-data/releases/download/rosters/roster_2026.csv
    curl -L -o depth.csv   https://github.com/nflverse/nflverse-data/releases/download/depth_charts/depth_charts_2026.csv
    curl -L -o games.csv   https://raw.githubusercontent.com/nflverse/nfldata/master/data/games.csv
    python3 data-pipeline/mkdata.py .    # writes data.json; wrap as data.js (window.HD=...)

## Artifact-only features to replace when self-hosting
- Sync uses `claude.use("db")` / `claude.use("user")` – falls back to localStorage. Swap in your own backend (e.g. Supabase/Firebase) for cross-device sync.
- Announcer voice uses `claude.use("tts")` – swap for the browser's `speechSynthesis` (works in iPad Safari).
