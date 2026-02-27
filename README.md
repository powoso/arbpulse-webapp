# ArbPulse Command Deck

ArbPulse Command Deck is a no-build frontend for visualizing prediction-market scanner output with a high-clarity trading workflow:

- Live market surface with top-of-book and pressure bars
- EV-ranked signal queue with direction, momentum, and imbalance
- Risk controls for capital/exposure/edge filtering
- Pipeline-state module for ingestion and dispatch lag
- Backtest snapshot cards with animated diagnostics
- Responsive UX for desktop and mobile

## Requirements

- macOS 12+ (or newer)
- Python 3 (for local static server)

## Install and Run on macOS

1. Open Terminal.
2. Go to the web app folder:
   ```bash
   cd /Volumes/ExternalSSD/Codex/webapp
   ```
3. Start local server:
   ```bash
   python3 -m http.server 5173
   ```
4. Open:
   [http://localhost:5173](http://localhost:5173)

Stop server with `Ctrl+C`.

## Quick Start Script (macOS)

```bash
cd /Volumes/ExternalSSD/Codex/webapp
chmod +x ./run-macos.sh
./run-macos.sh
```

## Project Files

- `index.html` - app layout and sections
- `styles.css` - visual system and responsive styling
- `app.js` - live simulation, signal ranking, and interactions
- `run-macos.sh` - local launcher

## Push to GitHub

If your remote is already configured:

```bash
cd /Volumes/ExternalSSD/Codex/webapp
git add .
git commit -m "Redesign ArbPulse Command Deck UI and UX"
git push origin main
```

If you need to set a remote first:

```bash
cd /Volumes/ExternalSSD/Codex/webapp
git remote add origin https://github.com/<your-username>/arbpulse-webapp.git
git branch -M main
git add .
git commit -m "Initial ArbPulse Command Deck"
git push -u origin main
```

## Troubleshooting

- `python3: command not found`
  Install Command Line Tools:
  ```bash
  xcode-select --install
  ```
- Port 5173 in use
  Start on another port:
  ```bash
  python3 -m http.server 5180
  ```
