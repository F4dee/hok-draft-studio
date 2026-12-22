# HoK Draft Studio — Complete Features Guide

**Honor of Kings (Global)** Pick/Ban Simulator, Global BP Series Manager, Comp & Matchup Analyzer, Hero's Gorge Tactical Map Coach, Offline Save/Playbooks Library, Squad Hero Pool Manager, and Meta/Counters/Items Encyclopedia.

- **Live Web App:** https://hok-draft-studio.vercel.app
- **GitHub Repository:** https://github.com/F4dee/hok-draft-studio
- **Android App (`.apk`):** https://github.com/F4dee/hok-draft-studio/releases/latest/download/HoK-Draft-Studio-Android.apk
- **Windows Desktop Software (`.exe`):** https://github.com/F4dee/hok-draft-studio/releases/latest/download/HoK-Draft-Studio-Windows.exe
- **Creator:** **F4deee** · [Discord](https://discord.com/users/1383277416692322434)

---

## 1. Interactive Pick/Ban Simulator (3 Authentic HoK Formats)

Switch seamlessly between all three Honor of Kings drafting formats:

| Mode | Bans Per Team | Total Bans | Pick/Ban Structure | Total Steps |
| :--- | :---: | :---: | :--- | :---: |
| **Ranked (6 Bans)** | 3 | 6 | 6 alternating bans → 10 snake picks (`B1, R1-2, B2-3, R3-4, B4-5, R5`) | 16 |
| **Custom / Tournament (8 Bans)** | 4 | 8 | Phase 1 (4 bans + 6 picks) → Phase 2 (4 bans + 4 picks) | 18 |
| **Peak Tournament (10 Bans)** | 5 | 10 | 10 alternating bans → 10 snake picks | 20 |

### Live Draft Board Controls
- **Visual Step-by-Step Ban/Pick Timeline:** Color-coded progress bar tracking every ban and pick turn across the draft.
- **Custom Team Names:** Click directly on either team name on the Blue or Red header to rename teams inline (reflected across the draft board, Global BP scoreboard, Comp Analyzer, Tactical Map, and PNG/Text exports).
- **Side Swap (`Swap Sides`):** Flip Blue Side and Red Side with one click.
- **Lane Flex Reassignment:** Change any locked hero's assigned lane (`Clash`, `Jungle`, `Mid`, `Farm`, `Roam`) right on the draft board; automatically swaps lanes cleanly when flexing.
- **1-Click `Auto Fill`:** Populate all remaining bans & picks with realistic, lane-balanced `S+`/`S` Global meta heroes (respecting Global BP locks) so testers can immediately explore Comp & Matchups, Map Coach, and Exports.
- **Built-In `? Guide` Modal:** Visual quick-start guide covering all drafting modes, Global BP, Comp & Matchups, Map Coach timelines, color legends, and offline save/load.
- **Step-by-Step Undo & Reset:** Undo individual bans/picks or reset the current game without wiping series history.
- **Optional Pick/Ban Countdown Timer:** Toggleable **30s / 45s / 60s** turn timer with pause/resume, restart, mute toggle, and visual + audio alerts at the final 5 seconds (auto-resets on each turn).

---

## 2. Global Ban/Pick (Fearless Draft) & Series Manager

Enable **Global BP** alongside **any** ban format (6, 8, or 10 bans) for multi-game scrims and tournament series:

- **Customizable Match Count:** Quick presets for **BO2**, **BO3**, **BO5**, and **BO7**, plus a custom `-` / `+` stepper for **2 to 9 match games**.
- **Two Lockout Rules:**
  - **Per-Team Lock (Official HoK Pro Rule):** Each team cannot re-pick heroes *their own team* already played in earlier games.
  - **Both-Teams Lock (Strict Fearless):** Neither team can re-pick any hero played by *either side* in earlier games.
- **Team-Tracked Side Swapping:** When teams swap Blue ↔ Red between games (manually or via **Auto-Swap Sides**), each team's locked hero pool and series score automatically follow the **team**, not the side color.
- **Game 7 Ultimate Battle:** Automatically unlocks all heroes in Game 7 of a BO7 series (authentic KPL / HoK Global Esports rule).
- **Live Series Scoreboard & History:** Record Blue/Red game winners when advancing (`Team Won → G2`), track the series score, expand full hero lineups from previous games, and redo the current game without resetting the whole series.

---

## 3. Complete Honor of Kings (Global) Hero Roster (118 Heroes — Season 17)

Verified 1-to-1 against the live Honor of Kings Global Season 17 ("Unbound") roster (113 heroes including **Meowsen** + all 5 playable Flowborn role forms):

- **All 118 Heroes with Official Portraits** (`Clash`, `Jungle`, `Mid`, `Farm`, `Roam`).
- **Instant Search, Sort & Filters:** Filter by lane, hero name, class, archetype, **Available Only** (hide banned/picked/Global BP locked heroes), **Tier / A–Z** sort toggle, or **My Squad Pool**.
- **Visual Indicators + Built-In Legend:**
  - **Damage Type Dot** (bottom-right of portrait): Orange = Physical, Blue = Magical, Yellow = True, Purple = Mixed.
  - **Tier Badge:** `S+` (Gold), `S` (Purple), `A` (Blue), `B` (Gray).
  - **Squad Comfort Dot** (top-left of card): Green dot when the hero is in your active squad's hero pool.
- **Live Matchup Check in Hero Inspector:** Clicking any hero during a draft instantly shows factual **Counters Enemy**, **Countered By Enemy**, and **Synergy w/ Ally** pills (with hover reasons) against currently locked picks, plus Core Items with official item icons.

---

## 4. Global Meta Guide — Counters & Items Encyclopedia

Two integrated encyclopedias inside the **Global Meta Guide** tab:

### Heroes & Counters (`118 Heroes`)
- Filter by **Lane** and **Meta Tier** (`S+`, `S`, `A`, `B`).
- **Deep Hero Dossier** featuring Early / Mid / Late **Power Spikes (1–10)**, **Core Build** (clickable item chips with real icons), **Arcana & Battle Spell** hints, and **Best Duo Synergies**.
- **776 Authentic Counter Matchups:** Every single one of the 118 heroes includes full **Countered By** and **Strong Against** lists with hero portraits, severity tags (**Hard**, **Strong**, **Edge**), tactical explanations, and one-click navigation between heroes.

### All Items & Equipment (`73 Official Items`)
- Complete Tier-3, core shop & Season 17 seasonal database with **73 item icons** across all 7 categories:
  - **Physical (19)** · **Magical (17)** · **Defense (17)** · **Movement / Boots (6)** · **Jungle (3)** · **Roam (10)** · **Seasonal (1 — Formless Artifact)**
- **Quick Counter-Effect Filters:** Filter instantly by `Anti-Heal`, `Anti-Tank`, `Anti-Burst`, `Anti-CC`, `Anti-Stealth`, or `Shield`.
- **Deep Item Inspector:** Shows gold cost, base stats, unique passive/active descriptions, counter role tag, and a live clickable list of **Core On Heroes** who build that item.

---

## 5. Team Comp & Matchup Analyzer

Live evaluation of both drafted teams in the **Comp & Matchups** tab:

- **5v5 Broadcast Face-Off Banner:** Side-by-side custom team rosters with hero portraits, archetype & peak-phase labels (*Early Tempo / Mid Spike / Late Scaling*), team scores, and win-edge meter.
- **5-Lane Head-to-Head Matchups with Tug-of-War Advantage Meters:** Lane-by-lane advantage gauges, tier badges, and tactical lane tips.
- **5v5 Cross-Lane Counter Matrix:** Surfaces every cross-lane counter across all 10 drafted heroes (e.g., Roam vs Farm or Mid vs Jungle) with hero portraits and **Hard / Strong / Edge** severity badges.
- **Active Team Synergies:** Displays every active duo combo locked on Blue Side and Red Side with both hero portraits.
- **8-Stat Side-by-Side Comp Profile Bars** & **Gradient Power Spike Curve** (0–4 min, 4–10 min, 10+ min SVG chart).
- **Damage Profile Split Bar:** Physical (AD) vs Magical (AP) vs True Damage percentages for each side.
- **Team Blueprints with Visual Counter-Item Cards:** Win Conditions, Team Vulnerabilities, and clickable official counter-item icons paired with the enemy hero portraits they counter.
- **Save Results, Copy & Full-Page Export Report PNG:** Save named Comp & Matchups reports offline (with 1-click quick-load strip), copy Discord-formatted breakdowns, or download a **full-page, dynamically sized (`1400px` wide) scouting report PNG** containing every analysis section: 5v5 Face-Off & Draft Edge bar, 5-Lane Head-to-Head tug-of-war meters + tips, 5v5 Cross-Lane Counters, Active Team Synergies, 8-Stat Comp Profile bars, Power Spike Curve, Damage Split bars, and Blue/Red Blueprints with **real official item icons** and target hero portraits.

---

## 6. Hero's Gorge — Tactical Map Coach & Rotation Timeline

Interactive Honor of Kings coaching whiteboard in the **Map Coach** tab:

- **Official Hero's Gorge Map:** High-resolution top-down Hero's Gorge battlefield with toggleable lane/objective labels (`Clash`, `Mid`, `Farm`, `Overlord Pit`, `Tyrant Pit`) and optional sector grid.
- **Timed Checkpoints & Next-Move Playbook:** Add unlimited checkpoints with editable HoK match clock (`0:30`, `2:00`, `4:00`, `10:00` + quick `+30s` / `+1m` buttons), phase titles, and **Next Move** coaching callouts displayed on the map.
- **Animated Play Moves & Next-Path Preview:** Hit **Play Moves** to smoothly animate all 10 hero portraits rotating across Hero's Gorge between checkpoints, with toggleable dashed **Next Paths** preview arrows showing each hero's upcoming rotation.
- **Live Draft Sync & Draggable 5v5 Tokens:** Automatically populates all 10 drafted Blue & Red hero portraits onto their assigned lanes with smooth mouse & touch drag-and-drop.
- **Coaching Whiteboard Tools:** Draw dashed **Rotation Arrows**, **Freehand Pen** paths, **Zone Circles**, and drop **Tactical Pings** (`Engage / ATK`, `Vision / EYE`, `Danger / !`) with 5 ink colors + per-checkpoint Undo & Clear.
- **6 Built-In Multi-Step HoK Rotation Sequences:** `Lvl 1 Start`, `2:00 River Gank`, `4:00 Tyrant`, `10:00 Overlord`, `1-3-1 Split`, and `High-Ground Siege` (each pre-loaded with 2–3 timed checkpoints).
- **Save/Load & Export Map PNG:** Save full multi-step playbooks offline, or export a 1200×1280 PNG playbook image with the Hero's Gorge map, clock banner, hero portraits, drawings, and next-move callout intact.

---

## 7. Saved Drafts, Playbooks & Auto-Save

- **Automatic Session Persistence:** Switching tabs or refreshing the browser/app automatically restores your active draft and Hero's Gorge tactical map from local storage.
- **Saved Drafts, Comp Reports & Map Playbooks Library:** Save named drafts (with optional bundled Tactical Map), Comp & Matchups reports, and multi-step Hero's Gorge playbooks offline, with 1-click quick-loaders and shareable `.json` backup Export/Import for Discord.

---

## 8. Personal Hero Pool & Squad Profiles

Manage custom SoloQ or 5-stack rosters in the **Squad & Hero Pool** tab:

- Create, switch, and delete multiple **Squad Profiles**.
- Assign custom player names and heroes per lane (`Clash`, `Jungle`, `Mid`, `Farm`, `Roam`) with 1-click mastery cycling (`Main`, `Comfort`, `Pocket`).
- Highlight squad comfort heroes directly in the live draft grid and filter by **My Squad Pool**.
- Persisted locally in your browser/app with **Export JSON** and **Import JSON** backup support.

---

## 9. Broadcast Export & Multi-Platform Support

- **One-Click PNG Export (`PNG`):** Generates and downloads a `1400×820` esports broadcast draft graphic featuring both custom team names, hero portraits, bans, assigned lanes, Global BP series score, and comp edge bar.
- **Discord Text Copy (`Copy`):** Copies a formatted Markdown summary of bans, 5v5 picks with lanes, and series score to your clipboard.
- **Responsive Cross-Device Design:** Optimized for desktop widescreen (3-column pro esports layout), tablets, and mobile phones (with collapsible mobile draft strip, viewport-floating thumb-zone **Ban / Lock** hover dock, iOS safe-area/notch support, touch-friendly targets, and 5-tab bottom navigation).
- **100% Offline Standalone Builds:** Automated GitHub Actions release pipeline publishes signed **Android `.apk`** (Capacitor) and portable **Windows `.exe`** (Electron) builds that work completely offline with zero external backend required.
