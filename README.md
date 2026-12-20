# HoK Draft Coach — Honor of Kings (Global) Web & Mobile PWA

An interactive **Honor of Kings (Global)** drafting coach built with Next.js, TypeScript, and Tailwind CSS, designed for desktop widescreen coaching and installable mobile PWA usage.

## Features

- **Interactive Pick/Ban Simulator**
  - **Ranked 10-Ban (Peak / Grandmaster)**
  - **Tournament BP (8-Ban Phase 1 / Phase 2)**
  - **Global BP / Fearless Draft (BO3 / BO5 / BO7)** with per-team previous-game hero lockouts and authentic Game 7 Ultimate Battle unlock.
  - **Solo Practice Mode (`Auto-Enemy`)**: Practice drafting against an AI drafter that picks counters and synergies automatically.
  - **Lane Flex Swapping**: Reassign flex picks (e.g., Heino Clash/Mid, Dun Clash/Roam/Jungle, Mozi Roam/Mid) right on the draft board.
- **Smart Pick, Ban & Counter Recommendations**
  - Dynamic 0–100 scoring across **Meta Tier**, **Lane Fit**, **Duo Synergies**, **Direct Enemy Counters**, **Comp Balance Gaps** (frontline, CC, AD/AP damage balance, immobile-carry peel), and **Squad Comfort Boosts**.
- **Team Comp & Win-Condition Analyzer**
  - Side-by-side Comp Profile Bars, Early/Mid/Late **Power Spike Curve**, Physical/Magical/True **Damage Split**, **5-Lane Head-to-Head Matchups**, Win Conditions, and Counter-Build Alerts (Mortal Punisher, Venomous Staff, Pure Sky, Succubus Cloak, Boots of Resistance).
- **AI Draft Coach & Interactive Q&A**
  - Works **100% offline / zero-API-key** with the built-in HoK Tactical Coach engine.
  - Optional live **Gemini** or **OpenAI** LLM coaching via `/api/coach` (configured via `.env.local` or in-app settings).
- **Personal Hero Pool & Squad Profiles**
  - Create multiple SoloQ or 5-Stack rosters with `Main` / `Comfort` / `Pocket` mastery tags, persisted locally with JSON Export & Import.
- **Patch-Editable Global Hero Dataset**
  - 117 curated Honor of Kings (Global) heroes in `src/data/hok-global-meta.json`.

## Getting Started

```bash
npm install
npm run dev
```

Open `http://localhost:3000` in your desktop or mobile browser.

### Installing on Mobile (PWA)

- **Android (Chrome)**: Tap **Install App** in the header bar or **Add to Home screen** in the browser menu.
- **iOS (Safari)**: Tap **Share** -> **Add to Home Screen**.

### Updating for New Balance Patches

Edit `src/data/hok-global-meta.json` to adjust hero tiers, power spikes, synergies, counters, or add new Honor of Kings Global heroes.
