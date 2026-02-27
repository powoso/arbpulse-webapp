# ArbPulse Web App

ArbPulse is a polished, responsive, no-build frontend dashboard for prediction market arbitrage monitoring.

## Features

- Realtime-feel market grid with simulated top-of-book updates
- Arbitrage radar (`YES + NO` edge ranking in bps)
- Risk controls for allocation constraints
- Backtest snapshot animation and KPI cards
- Mobile and desktop responsive layout

## Install and Run on macOS

1. Open Terminal.
2. Move into the project:
   ```bash
   cd /Volumes/ExternalSSD/Codex/webapp
   ```
3. Start a local web server (Python 3 is preinstalled on most macOS setups):
   ```bash
   python3 -m http.server 5173
   ```
4. Open your browser:
   [http://localhost:5173](http://localhost:5173)

No extra dependencies are required.

## Optional: Quick Launch Script (macOS)

From `/Volumes/ExternalSSD/Codex/webapp`:

```bash
chmod +x ./run-macos.sh
./run-macos.sh
```

## Upload to GitHub

From the repository root (`/Volumes/ExternalSSD/Codex`):

1. Initialize git (if needed):
   ```bash
   git init
   ```
2. Add files and commit:
   ```bash
   git add .
   git commit -m "Add ArbPulse web app with polished UI/UX"
   ```
3. Create a new GitHub repo named `arbpulse-webapp` using GitHub CLI:
   ```bash
   gh repo create arbpulse-webapp --public --source=. --remote=origin --push
   ```

If `gh` is not authenticated, run:

```bash
gh auth login
```

Then rerun the create/push command.

## Alternative GitHub Push (without GitHub CLI)

1. Create an empty repository on GitHub (web UI).
2. Add remote and push:
   ```bash
   git remote add origin https://github.com/<your-username>/arbpulse-webapp.git
   git branch -M main
   git push -u origin main
   ```
