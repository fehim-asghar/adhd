# 🚀 Life OS — Product Requirements Document (PRD)

## 🌪️ Problem Statement
Standard habit trackers and productivity tools are built for neurotypical brains. 
- **Decision Fatigue:** They show too many options.
- **Burnout:** They encourage "hyperfocus" (letting a user do 10 days of work in 1 day).
- **Punishment:** They permanently punish users for missed days by resetting streaks to zero. 

This leads to the classic ADHD "boom and bust" cycle: intense initial adoption followed by overwhelming guilt and immediate abandonment when a single day is missed.

## 🎯 Solution
**"Life OS"** is a mobile application engineered specifically for neurodivergent (ADHD) success. 
- ⏸️ **Strict but Forgiving:** It acts as a playback engine. Users plan their goals once, and the app serves them exactly one task per day—no more, no less—to build a sustainable dopamine baseline. 
- 🧠 **Exercise as Medication:** It leverages clinical neuroscience by heavily prioritizing physical exercise (which releases BDNF and acts as a focus anchor).
- 🛡️ **Momentum Protection:** It uses a forgiving "momentum" system with freeze tokens and soft-decay floors so users are never punished for taking a break.

---

## 👥 User Stories

### 🗺️ Onboarding & Setup
1. **As a user,** I want a guided setup wizard so that I don't face a blank screen on my first launch.
2. **As a user,** I want the option to skip everything except my name so that I can explore the app with zero friction.

### 📚 Study Goals (Productivity)
3. **As a user,** I want to create a goal of any length (e.g., 7 days, 30 days) so that I can tackle projects of any size.
4. **As a user,** I want to fill out just the first 7 days of tasks and leave the rest "unfilled" so that I am not overwhelmed by planning 60 days at once.
5. **As a user,** I want to be blocked from doing tomorrow's task today so that I don't burn myself out in a hyperfocus sprint.
6. **As a user,** I want to import a `.txt` file of tasks so that I can bulk-fill my goals without typing on my phone.
7. **As a user,** I want my top-priority goal to auto-expand on the home screen so that I know exactly what my singular focus should be.
8. **As a user,** I want to pause a goal so that I can take a break without it decaying my global streak.
9. **As a user,** I want 3 chances to edit a goal's total duration so that I can adapt if I planned poorly.

### 💪 Gym Goals (Physical Medication)
10. **As a user,** I want a scientifically-backed 6-day PPL routine generated for my fitness level so that I don't suffer decision fatigue at the gym.
11. **As a user,** I want every exercise to have a machine-based and zero-equipment (bodyweight) alternative so that I can work out regardless of gym access.
12. **As a user,** I want to read a daily neuroscience fact on my rest day so that I understand how my brain is growing.
13. **As a user,** I want an *optional* toggle to force the Gym card to the top of my home screen so that I am reminded to secure my dopamine release before studying.

### 📈 Tracking & Momentum
14. **As a user,** I want to log my weight only once every 7 days so that I don't obsess over daily fluctuations.
15. **As a user,** I want a **"Brain Dump"** list so that I can get distracting thoughts out of my head immediately and return to hyperfocus.
16. **As a user,** I want my momentum score to decay by only 10% (capped at a 50% floor) when I miss a day so that I am not demoralized by a total reset.
17. **As a user,** I want to earn "freeze tokens" for every 5 consecutive days of consistency so that my streak is automatically protected when life happens.
18. **As a user,** I want a time-gated prayer tracker so that I cannot accidentally check off prayers before they are valid.

---

## 🏗️ Implementation Decisions

- ⚛️ **Tech Stack:** Expo with Expo Router. Target output is an Android APK/AAB.
- 🗄️ **Storage:** SQLite (`expo-sqlite`) for all structured data to ensure **100% offline functionality**. No cloud sync in v1. `AsyncStorage` used strictly for global flags.
- 💾 **Data Safety:** JSON export feature that saves the DB state to the Android Downloads folder to prevent data loss.
- 🎨 **Visual Aesthetic:** Option B (Minimalist Light Mode). Clean white background, abundant whitespace, clinical Apple-esque design, and subtle soft shadows. Absolutely NO Pomodoro timers on the UI. The Gym card will be a fully prominent, large card.
- ✨ **Animation & Haptics:** `react-native-reanimated` for layout transitions, glows, and checkmarks. `lottie-react-native` for reward drops (fire, rare gems). We will use a **Tiered Haptic System** (`expo-haptics`): Tiny vibration on goal assignment, Medium on task completion, and Heavy/Success vibration on streak completion. No heavy global screen transitions.
- 🕒 **Time/Rollover Logic:** Rollovers are time-delta-based and calculated *on app open*, not via midnight background jobs. The logic will iterate through every missed calendar day to accurately apply freeze tokens or momentum decay.
- 📏 **UI Constraints:** Strict input limits (40 chars for titles, 150 for descriptions) to protect the glass-card UI from overflowing.

---

## 🧪 Testing Decisions
- 🧩 **Seams for Testing:** The core state transitions (rollover math, momentum decay, freeze token application) will be extracted into pure TypeScript utility functions entirely decoupled from React components. This allows for rapid, isolated unit testing of the game logic without booting the UI.
- 🗃️ **Data Persistence Seam:** SQLite queries will be abstracted behind a repository pattern so we can swap in an in-memory SQLite instance for fast integration tests.

---

## 🚫 Out of Scope (Deferred to v2)
- ☁️ Cloud syncing and user authentication.
- 🏆 Gamified "Tab 4" inventory / trophy room.
- 📱 Custom native Android Screen Time dashboard (UsageStatsManager).
- 📍 Geofencing and location-based triggers.
- 🎧 Ambient audio on splash screen (Comet-style).
- ⏱️ Interval-based reminders (only fixed-time reminders supported in v1).
- ⚔️ **Competitive Multiplayer:** Online real-time user competition and social features.

---

## 📝 Further Notes
- 🎯 **Near-Miss Notification:** The app must use the Near-Miss notification strategy at 9 PM (dynamically scheduling local notifications based on what is left in Tier 1) to maximize psychological pull.
- 🧠 **Zeigarnik Effect:** The UX relies heavily on this principle: unfinished tasks demand attention (glowing cards, full opacity), while finished tasks immediately fade, scale down, and stop asking for cognitive load.
