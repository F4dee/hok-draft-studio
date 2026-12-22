# HoK Draft Studio — Honor of Kings (Global)

Interactive **Honor of Kings (Global)** Pick/Ban Simulator, Global BP Series Manager, Comp & Matchup Analyzer, Hero's Gorge Tactical Map Coach, Offline Save/Playbooks Library, and Global Meta/Counters/Items Encyclopedia.

- **Live Web App:** https://hok-draft-studio.vercel.app
- **Android App (`.apk`):** https://github.com/F4dee/hok-draft-studio/releases/latest/download/HoK-Draft-Studio-Android.apk
- **Windows Desktop Software (`.exe`):** https://github.com/F4dee/hok-draft-studio/releases/latest/download/HoK-Draft-Studio-Windows.exe
- **Full Features Guide:** [FEATURES.md](./FEATURES.md)
- **Creator:** **F4deee** · [Discord](https://discord.com/users/1383277416692322434)

---

## Highlights

- **3 Authentic HoK Draft Formats:** **Ranked (6 Bans)**, **Custom / Tournament (8 Bans)**, and **Peak Tournament (10 Bans)** with inline custom team names, side swap, lane flex reassignment, optional 30s/45s/60s countdown timer, **1-click Auto Fill**, and built-in **`? Guide`**.
- **Global Ban/Pick (Fearless Draft):** Multi-game series (`BO2–BO7` or 2–9 games), **Per-Team Lock** vs **Both-Teams Lock**, team-tracked **Swap Sides**, live series scoreboard, and authentic **Game 7 Ultimate Battle** unlock.
- **118 Global Heroes · 776 Counters · 73 Official Items (Season 17 "Unbound"):** Verified 1-to-1 against Honor of Kings Global (including new hero **Meowsen** & S17 seasonal item **Formless Artifact**) with official portraits, item icons, counter severity tags (**Hard / Strong / Edge**), damage-type indicators, **Available Only** & **Tier/A–Z** filters, and live matchup checks.
- **Comp & Matchups Analyzer:** 5v5 Broadcast Face-Off, 5-Lane Head-to-Head tug-of-war gauges, 5v5 Cross-Lane Counter Matrix, Active Synergies, 8-Stat Comp Profile bars, Power Spike Curve, Damage Split, Visual Counter-Item cards, **Save Results**, **Copy Report**, and **Full-Page Report PNG Export**.
- **Hero's Gorge Tactical Map Coach:** Real top-down Hero's Gorge map synced to your live 5v5 draft, draggable hero tokens, whiteboard arrows/pen/zones/pings, **Timed Checkpoints (`0:30` → `4:00` → `10:00`)** with **Next Move** callouts, **Play Moves** animation, **Next Paths** preview, 6 multi-step HoK rotation sequences, and **Export Map PNG**.
- **Offline Save/Load & Auto-Save:** Auto-saves active draft and map sessions across refreshes, plus an offline library for **Saved Drafts**, **Comp Reports**, and **Map Playbooks** with `.json` backup Export/Import.
- **Cross-Device & Standalone Offline Builds:** Responsive 3-column desktop UI + mobile floating thumb-zone Confirm Dock + automated GitHub Actions builds for signed **Android `.apk`** and portable **Windows `.exe`**.

---

## Getting Started (Local Development)

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your desktop or mobile browser.

### Updating for New Balance Patches

- Edit `src/data/hok-global-meta.json` to update hero tiers, power spikes, synergies, and counter matchups.
- Edit `src/data/hok-global-items.json` to update official Honor of Kings Global items.

---

*Unofficial fan-made drafting tool. Not affiliated with or endorsed by Tencent, TiMi Studio Group, or Level Infinite.*
