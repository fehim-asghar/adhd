# Personal "Life OS" App — Complete Logic & Systems Plan

Every button, every state change, every calculation, every edge case. Nothing left undefined.

---

## 1. GLOBAL DATA MODELS

### 1A. User Profile
```
user_profile = {
  name: string,                    // "Faheem"
  height_cm: number,               // 180 (5'11" = 180.34cm, stored as cm)
  current_weight_kg: number,       // 67.0
  target_weight_kg: number,        // 75.0
  weight_history: [                // Array of WEEKLY log entries — ONE entry per 7 days
    { date: "2026-07-28", weight: 67.0 },
    { date: "2026-08-04", weight: 67.2 },
    ...
  ],                               // "Log Weight" button only appears if 7+ days since last entry
  momentum_score: number,          // Starts at 0, grows with consistency
  freeze_tokens: number,           // Starts at 0, earned through streaks
  freeze_token_cap: 3,             // Max you can hold
  consecutive_full_days: number,   // Counter toward earning next freeze token
  last_active_date: string,        // "2026-08-03"
  created_at: string               // Account creation date
}
```

### 1B. Study Goal (User creates one or more — ANY topic, ANY duration)
```
study_goal = {
  goal_id: string,                 // UUID
  goal_name: string,               // ANYTHING — "Learn C++", "Read 5 books", "Master React", whatever
  total_days: number,              // USER SETS THIS — 7, 14, 30, 60, 90, 365, whatever they type
  start_date: string,              // Auto = today, or user picks a future date
  is_active: boolean,              // true when running, false when completed
  is_paused: boolean,              // true = goal hidden from Tab 1, excluded from all_study_done, streak frozen
  priority: number,                // 1 = highest. Auto-assigned on creation (newest = lowest). User can reorder on Tab 2.
  edits_remaining: number,         // Starts at 3. User can change total_days up to 3 times. Delete is always free.
  imported_from_file: string|null, // If goals were imported from a .txt file, store the filename
  schedule: [
    {
      day_index: number,           // 1, 2, 3... up to total_days
      task_title: string,          // Whatever the user typed for this day
      task_description: string,    // Optional longer note
      status: "unfilled" | "pending" | "completed",  // unfilled = no task assigned yet
      completed_on: string | null  // Date completed, null if not done
    }
  ],
  current_day_pointer: number,     // Which day_index the user is currently on (lowest pending)
  days_completed: number           // Total tasks marked done
}

// The user can have MULTIPLE active goals simultaneously.
// Example: goals[] = [
//   { goal_name: "Learn C++", total_days: 60, priority: 1, ... },
//   { goal_name: "Read 1 book/month", total_days: 30, priority: 2, ... },
//   { goal_name: "DSA practice", total_days: 90, priority: 3, ... }
// ]
// Each goal has its own independent progress bar and day pointer.
// NO per-goal streak. Global streak is tied to priority-1 goal + gym.
```

### 1C. Gym Goal
```
gym_goal = {
  goal_id: string,
  fitness_level: "beginner" | "intermediate" | "advanced",
  split_type: "ppl_6day",          // Default and recommended: 6-day PPL
  rotation: [                      // 6 workout day templates (auto-filled based on level)
    {
      day_label: string,           // "Push A", "Pull A", "Legs A", "Push B", etc.
      day_number: number,          // 1-6 in the rotation
      exercises: [
        {
          name: string,            // "Bench Press"
          sets: number,            // Varies by fitness_level
          reps: string,            // Varies by fitness_level
          rest_seconds: number,    // Rest between sets (level-dependent)
          notes: string            // "Add 2.5kg when you hit all reps"
        }
      ],
      estimated_duration_min: number // Always <= 60
    }
  ],
  rotation_index: number,          // Which slot in the rotation[] is "today"
  total_gym_days_completed: number, // Lifetime counter
  streak_count: number,            // Consecutive gym days
  daily_motivation_line_index: number // Index into the 30 pre-loaded motivation lines
}
```

### 1D. Daily Log (Generated each day)
```
daily_log = {
  date: string,                    // "2026-08-03"
  study_tasks_completed: {         // One entry PER active (non-paused) goal
    [goal_id]: boolean             // e.g. { "uuid-cpp": true, "uuid-books": false }
  },
  priority_1_study_done: boolean,  // true if the PRIORITY-1 goal's task is done (this drives Tier 1)
  gym_completed: boolean,
  prayers_enabled: boolean,        // User's on/off toggle for prayer tracking
  prayers: {
    fajr: boolean,                 // false — cannot be checked before 04:00
    dhuhr: boolean,                // false — cannot be checked before 12:00
    asr: boolean,                  // false — cannot be checked before 15:00
    maghrib: boolean,              // false — cannot be checked before 17:30
    isha: boolean                  // false — cannot be checked before 19:30
  },
  called_parents: boolean,         // false
  custom_reminders_completed: {    // Tracks which custom reminders were acknowledged
    [reminder_id]: boolean
  },
  day_fully_completed: boolean,    // ALL of the above = true
  reward_dropped: string | null,   // null, "fire", or "rare_gem"
  identity_message: string | null, // The motivational copy shown
  motivation_line: string          // Today's health/neuroscience fact
}
```

---

## 2. THE GYM SYSTEM — SCIENCE-BACKED PROGRAMMING

### 2A. Fitness Levels (User Chooses During Setup)

The user picks ONE level. This determines sets, reps, rest periods, and exercise complexity for the entire program. Exercises are auto-filled based on level — no decisions needed.

| Aspect | Beginner | Intermediate | Advanced |
|---|---|---|---|
| **Training age** | 0-6 months | 6-18 months | 18+ months |
| **Weekly sets/muscle** | 8-10 | 12-16 | 16-20 |
| **Compound reps** | 8-12 | 6-10 | 4-8 |
| **Isolation reps** | 12-15 | 10-12 | 8-15 |
| **Rest (compound)** | 90 sec | 120 sec | 150 sec |
| **Rest (isolation)** | 60 sec | 75 sec | 90 sec |
| **Exercises/session** | 5 (≤55 min) | 6 (≤60 min) | 6-7 (≤60 min, supersets) |
| **Progression rule** | Add 2.5kg when all reps hit | Add 2.5kg or add 1 rep | Periodize load weekly |

### 2B. The 7-Day Schedule (PPL×2 + Rest)

Every muscle group is trained **twice per week** for optimal protein synthesis signaling. Day 7 is a mandatory rest day.

```
Day 1: Push A (Chest-focused)
Day 2: Pull A (Back-focused)
Day 3: Legs A (Quad-focused)
Day 4: Push B (Shoulder-focused)
Day 5: Pull B (Back width-focused)
Day 6: Legs B (Hamstring/Glute-focused)
Day 7: REST — active recovery only
```

### 2C. Complete Exercise Database (By Level)

All sessions are optimized for **≤60 minutes** including warm-up.

#### DAY 1: PUSH A (Chest Focus)
| # | Exercise | Beginner | Intermediate | Advanced |
|---|---|---|---|---|
| 1 | Flat Barbell Bench Press | 3×10-12 (90s rest) | 4×6-10 (120s) | 4×4-8 (150s) |
| 2 | Incline DB Press | 3×10-12 (90s) | 3×8-12 (90s) | 4×8-10 (90s) |
| 3 | Machine Chest Fly | 3×12-15 (60s) | 3×10-12 (75s) | 3×10-12 (75s) |
| 4 | Seated DB Shoulder Press | 3×10-12 (90s) | 3×8-10 (90s) | 3×6-10 (120s) |
| 5 | Tricep Rope Pushdowns | 3×12-15 (60s) | 3×10-12 (75s) | 3×10-12 SS* (60s) |
| *Est. time* | | *~48 min* | *~55 min* | *~58 min* |

#### DAY 2: PULL A (Back Thickness Focus)
| # | Exercise | Beginner | Intermediate | Advanced |
|---|---|---|---|---|
| 1 | Barbell Row | 3×8-12 (90s) | 4×6-10 (120s) | 4×4-8 (150s) |
| 2 | Lat Pulldown | 3×10-12 (90s) | 3×8-12 (90s) | 4×8-10 (90s) |
| 3 | Seated Cable Row | 3×10-12 (60s) | 3×10-12 (75s) | 3×8-12 (90s) |
| 4 | Face Pulls | 3×15 (60s) | 3×12-15 (60s) | 3×12-15 (60s) |
| 5 | Barbell Curl | 3×10-12 (60s) | 3×8-12 (75s) | 3×8-12 SS* (60s) |
| *Est. time* | | *~46 min* | *~55 min* | *~58 min* |

#### DAY 3: LEGS A (Quad Focus)
| # | Exercise | Beginner | Intermediate | Advanced |
|---|---|---|---|---|
| 1 | Barbell Back Squat | 3×8-12 (90s) | 4×6-10 (120s) | 4×4-8 (150s) |
| 2 | Leg Press | 3×10-12 (90s) | 3×8-12 (90s) | 4×8-12 (90s) |
| 3 | Walking Lunges | 3×12/leg (60s) | 3×10/leg (75s) | 3×10/leg (75s) |
| 4 | Leg Extension | 3×12-15 (60s) | 3×10-12 (75s) | 3×10-12 (75s) |
| 5 | Standing Calf Raises | 3×15-20 (60s) | 4×12-15 (60s) | 4×10-15 (60s) |
| *Est. time* | | *~48 min* | *~55 min* | *~58 min* |

#### DAY 4: PUSH B (Shoulder Focus)
| # | Exercise | Beginner | Intermediate | Advanced |
|---|---|---|---|---|
| 1 | Standing OHP | 3×8-12 (90s) | 4×6-10 (120s) | 4×4-8 (150s) |
| 2 | Incline Barbell Bench | 3×10-12 (90s) | 3×8-10 (90s) | 3×6-10 (120s) |
| 3 | Lateral Raises | 3×12-15 (60s) | 4×12-15 (60s) | 4×10-15 (60s) |
| 4 | Cable Chest Fly | 3×12-15 (60s) | 3×10-12 (75s) | 3×10-12 (75s) |
| 5 | Overhead Tricep Extension | 3×12-15 (60s) | 3×10-12 (75s) | 3×10-12 SS* (60s) |
| *Est. time* | | *~48 min* | *~55 min* | *~58 min* |

#### DAY 5: PULL B (Back Width Focus)
| # | Exercise | Beginner | Intermediate | Advanced |
|---|---|---|---|---|
| 1 | Pull-ups / Assisted Pull-ups | 3×max (90s) | 4×6-10 (120s) | 4×weighted (150s) |
| 2 | Single-Arm DB Row | 3×10-12/arm (60s) | 3×8-12/arm (75s) | 4×8-10/arm (90s) |
| 3 | Straight-Arm Pulldown | 3×12-15 (60s) | 3×10-12 (75s) | 3×10-12 (75s) |
| 4 | Rear Delt Fly | 3×15 (60s) | 3×12-15 (60s) | 3×12-15 (60s) |
| 5 | Hammer Curls | 3×10-12 (60s) | 3×8-12 (75s) | 3×8-12 SS* (60s) |
| *Est. time* | | *~46 min* | *~55 min* | *~58 min* |

#### DAY 6: LEGS B (Hamstring/Glute Focus)
| # | Exercise | Beginner | Intermediate | Advanced |
|---|---|---|---|---|
| 1 | Romanian Deadlift | 3×8-12 (90s) | 4×6-10 (120s) | 4×4-8 (150s) |
| 2 | Bulgarian Split Squat | 3×10/leg (90s) | 3×8-12/leg (90s) | 3×8-10/leg (90s) |
| 3 | Lying Leg Curl | 3×10-12 (60s) | 3×10-12 (75s) | 4×8-12 (75s) |
| 4 | Hip Thrust | 3×10-12 (60s) | 3×8-12 (75s) | 4×8-12 (75s) |
| 5 | Seated Calf Raises | 3×15-20 (60s) | 4×12-15 (60s) | 4×10-15 (60s) |
| *Est. time* | | *~48 min* | *~55 min* | *~58 min* |

#### DAY 7: REST
- No gym exercises
- Active recovery only: light walk, stretching
- App shows the daily motivation line (see 2G)

*SS = superset with the previous isolation exercise to save time*

### 2D. How the Rotation Advances
```
RULE: rotation_index increments ONLY when the current gym day is marked "completed".
RULE: If you miss a gym day, rotation_index stays put.
      Tomorrow you get the SAME workout, not the next one.
RULE: rotation_index = total_gym_days_completed % 6
      (6 workout days in the rotation, Day 7 rest is automatic)

REST DAY LOGIC (date-based, not event-based):
  IF total_gym_days_completed > 0 AND total_gym_days_completed % 6 == 0:
    The NEXT calendar day after the 6th completion is a rest day.
    Store: last_rest_day_date = date of 6th completion + 1 day

  ON APP OPEN:
    Calculate days_since_last_gym = today - date of last gym completion
    IF total_gym_days_completed % 6 == 0 AND rest day has NOT been consumed:
      Show rest day card: "Rest day. Your muscles grow while you recover."
      Mark rest day as consumed (rest_day_consumed = true)
    ELSE:
      Show the next workout (rotation_index = total_gym_days_completed % 6)

  IF USER SKIPS MULTIPLE DAYS:
    Rest day is still only 1 day. If they completed workout 6 on Monday,
    Tuesday = rest day. If they don't open until Thursday,
    rest day is already "passed" → show Push A (day 1 of new rotation).
    The app calculates: did at least 1 calendar day pass since the 6th completion?
    YES → rest day consumed → show next workout.

Example:
  Completed = 0 → 0 % 6 = 0 → Push A
  Completed = 1 → 1 % 6 = 1 → Pull A
  Completed = 2 → 2 % 6 = 2 → Legs A
  Completed = 3 → 3 % 6 = 3 → Push B
  Completed = 4 → 4 % 6 = 4 → Pull B
  Completed = 5 → 5 % 6 = 5 → Legs B
  Completed = 6 → 6 % 6 = 0 → REST DAY (1 calendar day), then next = Push A
```

### 2E. Setup Flow (Tab 3 First-Time Wizard)
1. Open Tab 3 for the first time → Setup wizard appears
2. **Screen 1: Body Stats**
   - Input fields: Height (cm or ft/in toggle), Current Weight (kg), Target Weight (kg)
   - Auto-calculated and displayed immediately:
     - Current BMI = weight / (height_m²) → e.g. 67 / (1.80²) = 20.7
     - Target BMI = 75 / (1.80²) = 23.1
     - Weight to gain/lose: target - current
     - Daily protein target: current_weight × 2 = 134g (using 2g/kg formula)
   - Neutral framing: no "underweight" / "overweight" labels, just the number
3. **Screen 2: Choose Your Level**
   - 3 cards: Beginner / Intermediate / Advanced
   - Each card shows a description:
     - Beginner: "New to the gym or less than 6 months. We'll start with solid fundamentals."
     - Intermediate: "6-18 months of consistent training. Time to push the intensity."
     - Advanced: "18+ months. You know what you're doing. We'll optimize volume."
   - Tap one to select
4. **Screen 3: Review Your Program**
   - Shows the full 6-day program auto-generated for their chosen level
   - All exercises, sets, reps, and rest periods are pre-filled based on level
   - User can tap any exercise to swap it (dropdown of alternatives for that muscle group)
   - User can adjust sets/reps if they want (but defaults are scientifically optimized)
5. **Save** → Returns to Tab 3 dashboard

### 2F. Tab 3 Dashboard (After Setup)
- **Top section: Body Stats Card**
  - Shows: Current weight (last logged), Target weight, Progress bar (67→75), Current BMI, Daily protein target
  - "Log Weight" button → number input → pushes to weight_history
    - Button is **only visible** if 7+ days have passed since the last weight_history entry
    - If user just logged this week, button is hidden. Shows instead: "Next weigh-in: {date}" (7 days from last log)
    - User can tap the current weight display to EDIT the most recent entry (fix typos), but cannot add a new one early
  - Rolling average formula: `sum(last 4 entries in weight_history) / min(4, weight_history.length)`
    - This averages the last 4 weekly weigh-ins (~1 month window)
  - Only the rolling average is displayed. Never the raw single-week number.
- **Middle section: Today's Workout Card**
  - Header: "Push A — Chest Focus" (or whatever rotation_index points to)
  - List of exercises with sets/reps/rest
  - Each exercise has a checkbox. When ALL are checked → gym_completed = true
- **Bottom section: Motivation Hook Card** (see 2H)
- **Edit button** (gear icon) → goes back into the setup wizard to change level/exercises/stats

### 2G. Daily Motivation Lines (Replace Posture Drills)

Instead of posture drills, the app ships with **30 pre-loaded health & neuroscience lines**. A different one shows every day on the Gym Tab and on Tab 1's gym card footer. They rotate: `line_index = total_gym_days_completed % 30`.

All 30 lines (shipped with the app, no internet needed):
```
1.  "Exercise increases BDNF — a protein that literally grows new brain cells. You're getting smarter right now."
2.  "A single workout boosts dopamine by 20%. That focus you feel after the gym? That's neurochemistry."
3.  "Consistent training builds new dopamine receptors. Your baseline motivation is physically increasing."
4.  "Your hippocampus — the memory center — grows measurably after just 3 months of resistance training."
5.  "Strength training reduces anxiety by 20% on average. Better than most prescriptions."
6.  "After 30 days of consistent training, your resting heart rate drops. Your heart is literally more efficient."
7.  "Exercise is the single most effective treatment for ADHD symptoms that doesn't require a prescription."
8.  "Your testosterone peaks 48 hours after a leg day. That confidence you feel? It's biology."
9.  "People who lift weights consistently have 40% lower rates of depression. You're building armor."
10. "Your sleep quality improves after just 2 weeks of training. Better sleep = better everything."
11. "Resistance training increases insulin sensitivity. Your body processes food more efficiently now."
12. "Working out creates myokines — proteins released by muscles that reduce inflammation everywhere."
13. "Your bone density increases with every heavy compound lift. You're literally getting harder to break."
14. "Exercise raises norepinephrine — the neurotransmitter behind alertness and focus."
15. "After 60 days of training, your body produces growth hormone more efficiently during sleep."
16. "Consistent lifters have a 23% lower risk of premature death. You're buying time."
17. "Your prefrontal cortex — the 'CEO' of your brain — strengthens with regular exercise."
18. "Muscle is metabolically active tissue. Every kg you build burns extra calories 24/7, even when sleeping."
19. "A 2024 Stanford study found regular exercisers have brains that function 10 years younger."
20. "Your body's natural painkiller system (endorphins) gets stronger with consistent training."
21. "After 90 days, beginners can expect to lift 30-50% more than Day 1. You're in a different league."
22. "Exercise increases serotonin production — the same neurotransmitter targeted by antidepressants."
23. "Your reaction time improves measurably with resistance training. Faster brain, faster you."
24. "Consistent gym-goers report 65% better energy levels throughout the day."
25. "Your posture improves automatically as your back and core muscles strengthen. No drills needed."
26. "Training teaches your nervous system to recruit more muscle fibers. You're upgrading your wiring."
27. "Exercise increases cerebral blood flow by 15%. More blood to the brain = clearer thinking."
28. "People who exercise regularly have measurably higher self-discipline in unrelated areas of life."
29. "Your immune system gets a boost for up to 24 hours after a single training session."
30. "After 6 months of lifting, your metabolic rate is permanently elevated. You've changed your biology."
```

### 2H. Gym Tab Motivation Hooks (Milestone Predictions)

The Gym Tab shows a **"What's Ahead"** card that tells the user what they can expect if they keep going. This data is **pre-loaded and calculated locally** based on the user's current stats and science-backed averages.

```
MILESTONE PREDICTIONS (calculated from total_gym_days_completed):

IF gym_days < 7:
  "Your first week. Your nervous system is learning the movements. Soreness is normal — it goes away."

IF gym_days >= 7 AND gym_days < 14:
  "Week 2. Your brain is building neural pathways to your muscles. Lifts should already feel smoother."

IF gym_days >= 14 AND gym_days < 30:
  "2 weeks in. Your sleep quality is improving and post-workout energy is rising."

IF gym_days >= 30 AND gym_days < 60:
  "30 days. Most people who make it here never quit. Your strength is up ~15-20% from Day 1."

IF gym_days >= 60 AND gym_days < 90:
  "60 days. Visible muscle definition is appearing. Your resting heart rate has dropped."

IF gym_days >= 90:
  "90 days. You're 30-50% stronger than Day 1. Your brain is producing BDNF at elevated levels. You're a different person."

PROGRESSION ESTIMATE (based on fitness_level):
  IF beginner:
    estimated_bench_increase = total_gym_days_completed * 0.4  // ~0.4 kg per gym day
    Show: "At this rate, your bench press will be ~{starting + estimated}kg in 30 more days."
  IF intermediate:
    estimated_bench_increase = total_gym_days_completed * 0.2
  IF advanced:
    estimated_bench_increase = total_gym_days_completed * 0.1
```

**Data sourcing rule: ALL motivational data, milestone predictions, and neuroscience facts are PRE-LOADED and shipped with the app.** The app does NOT fetch anything from the internet for this. It uses local calculations from the user's stats (weight, gym days completed, fitness level) combined with published scientific averages. This ensures the app works offline and is fast.

---

## 3. THE STUDY/PRODUCTIVITY SYSTEM — FULL LOGIC

This is a **fully generic goal tracking system**. It is NOT hardcoded to C++ or any specific topic. The user decides what the goal is, how many days it takes, and exactly what happens on each day. The app is a playback engine — the user writes the script, the app plays it back day by day.

### 3A. Creating a Goal (Tab 2 Setup Flow)
1. Open Tab 2 → "+ New Goal" button
2. **Form fields:**
   - **Goal Name:** free text input — literally anything ("Learn C++", "Read 5 books", "Build portfolio", "Fix sleep schedule", "Master cooking")
   - **Duration:** number input — user types ANY number of days (7, 14, 30, 45, 60, 90, 120, 365... no limit)
   - **Start Date:** defaults to today, tap calendar to pick a future date
3. **After tapping "Next":**
   - A scrollable list appears showing Day 1 through Day N (N = whatever duration the user typed)
   - Each row has:
     - A day number label: "Day 1", "Day 2", etc.
     - A text input field for the task title
     - An optional expandable area for a longer description/notes
   - **MINIMUM 7 DAYS REQUIRED to save.** The user must fill in at least 7 day-tasks. Remaining days CAN be left blank.
   - The first 7 rows are visually highlighted (subtle accent border) with a helper label: "Fill at least these 7 to get started"
   - If fewer than 7 days are filled when user taps "Save", the app says: "Fill in at least 7 days to start your goal. You can add the rest anytime."
   - If the goal's total duration is ≤ 7 days, ALL days must be filled (since the minimum IS the total)
4. **Tap "Save & Start"** (works as soon as ≥ 7 days are filled):
   - Filled days → `status: "pending"` (task defined, waiting to be completed)
   - Blank days → `status: "unfilled"` (no task assigned yet — separate from "pending")
   - `current_day_pointer = 1`
   - `is_active = true`
   - Goal appears on Tab 1 and Tab 2

### 3A-ii. Progressive Fill — Adding Tasks to Unfilled Days
The user fills remaining days at their own pace from Tab 2. No nagging, no blocking — just gentle nudges.

```
SCHEDULE ENTRY STATES (updated):
  "unfilled"  → No task assigned yet. Cannot be "completed" — must be filled first.
  "pending"   → Task is defined but not yet completed.
  "completed" → Task is done.

UNFILLED DAY BEHAVIOR:
  - Unfilled days are shown as soft placeholder rows in the schedule list:
    "Day 23: ✏️ Add a task" (tappable → opens text input inline)
  - The user can fill any unfilled day at any time from Tab 2's expanded goal view
  - Unfilled days do NOT block progress on earlier filled days

WHAT HAPPENS WHEN THE USER REACHES AN UNFILLED DAY:
  - If current_day_pointer lands on an unfilled day, the app shows:
    "Day {X} doesn't have a task yet. Add one now to keep going."
  - A prominent "Add Task" input appears directly on the Tab 1 card (no need to navigate to Tab 2)
  - The user types a task → status changes from "unfilled" to "pending" → they can now complete it
  - This is intentionally zero-friction: type anything, even "Continue where I left off", and go

GENTLE NUDGE (not a block):
  - When the user has < 3 unfilled days remaining ahead of their current_day_pointer:
    A subtle banner appears on Tab 2: "You're {N} days from running out of planned tasks. Want to plan ahead?"
  - This nudge disappears once they fill more days
  - No notifications, no popups — just a passive in-app indicator
```

### 3B. Text File Import (Bulk Fill Feature)
Instead of manually typing each day's task, the user can import from a `.txt` file. This works both during initial goal creation AND later from Tab 2 to bulk-fill unfilled days.

**How it works:**
1. On the goal creation screen (after entering name + duration), there's a button: **"Import from File"**
2. Also available on Tab 2 → expanded goal view → **"Import from File"** button (fills unfilled days only, does not overwrite existing tasks)
3. User taps it → Android file picker opens → user selects a `.txt` file from their phone
4. **Expected file format:**
```
Day 1: Variables and control flow
Day 2: Functions and arrays
Day 3: Pointers and references
Day 4: Basic classes and objects
Day 5: Inheritance and polymorphism
...
```
5. **Parsing logic:**
```
FOR each line in the file:
  1. Trim whitespace
  2. Skip empty lines
  3. Try to match pattern: "Day {N}: {task_text}" OR "Day {N} - {task_text}" OR just "{N}. {task_text}"
  4. If pattern matches → extract day_index and task_title
  5. If pattern does NOT match → treat the entire line as the task_title, assign day_index sequentially (line 1 = Day 1, line 2 = Day 2, etc.)

VALIDATION:
  - IF number of parsed lines < total_days:
      Show: "File has {parsed} tasks — {difference} days are still unfilled. You can add them anytime."
      Pre-fill what was parsed, leave the rest as "unfilled".
  - IF number of parsed lines > total_days:
      Show: "File has {parsed} tasks but your goal is only {total_days} days. Only the first {total_days} will be used."
      Truncate to total_days.
  - IF number of parsed lines == total_days:
      All slots pre-filled. User reviews and taps "Save & Start".

IMPORT INTO EXISTING GOAL (from Tab 2):
  - Only fills days with status "unfilled" — never overwrites "pending" or "completed" days
  - Parsed lines are assigned to unfilled slots in day_index order
  - Show: "Imported {N} tasks into unfilled days."
```
6. **After import, user can still manually edit any day's task** before saving. Import is a convenience, not a lock-in.
7. The filename is stored in `imported_from_file` for reference.

### 3C. Multiple Simultaneous Goals
The user can create and run multiple goals at the same time. There is no limit.

```
EXAMPLE STATE:
goals[] = [
  { goal_name: "Learn C++", total_days: 60, current_day_pointer: 7, is_active: true },
  { goal_name: "Read 5 books", total_days: 30, current_day_pointer: 3, is_active: true },
  { goal_name: "DSA daily", total_days: 90, current_day_pointer: 12, is_active: true }
]
```

**How multiple goals appear on Tab 1 (Home Screen):**
- The Productivity Card shows a **stacked list** — one row per active goal, **sorted by priority** (lowest number = highest priority = top)
- The **top-priority goal is always expanded** — shows its task title, description, and checkmark directly
- All other goals are **collapsed** — show only: goal name + "Day X/N" on a single row
- Tapping a collapsed goal expands IT and collapses the previously expanded one (accordion behavior — only one expanded at a time)
- If there is **only one active goal**, it is always expanded (no collapse UI needed)
- Each goal's checkmark is independent
- ALL active goals must be checked for `all_study_done = true` for that day
- When a goal's daily task is completed, it collapses automatically and the next uncompleted goal (by priority) expands

**Priority system:**
- Priority is auto-assigned on creation: first goal = priority 1, second = priority 2, etc.
- User can reorder priorities on Tab 2 via **drag-to-reorder** (long-press a goal card → drag up/down)
- Priority affects ONLY the display order and which goal auto-expands on Tab 1. It does NOT affect streaks, completion, or any game logic.

**How multiple goals appear on Tab 2:**
- Tab 2 shows a list of ALL goals (active + completed)
- Active goals are at the top, **sorted by priority**, each as an expandable card
- Drag handle (≡ icon) on each active goal card for reordering priority
- Completed goals are at the bottom, greyed out, with a "✓ Completed" badge
- Tap any active goal card to expand its full schedule view

**Progress bar on Tab 1 with multiple goals:**
- If there is ONE active goal: single segmented bar as before
- If there are MULTIPLE active goals: stacked thin bars, one per goal, **sorted by priority**
  - Priority 1 goal: top bar, "Day 8/60"
  - Priority 2 goal: second bar, "Day 4/30"
  - Priority 3 goal: third bar, "Day 13/90"
- Each bar auto-adjusts its segment count to that goal's total_days

### 3D. How "Today's Task" is Determined (Per Goal)
```
FOR EACH active (non-paused) goal in goals[]:
  1. Find the lowest day_index where status == "pending"
  2. IF found → that's today's task. current_day_pointer = that day_index.
  3. IF NOT found (no pending days left):
     a. Find the lowest day_index where status == "unfilled"
     b. IF found → current_day_pointer = that day_index.
        Goal is BLOCKED — shows "Day {X} doesn't have a task yet. Add one now."
        User adds a task inline → status changes to "pending" → they can now complete it.
     c. IF NOT found (no pending AND no unfilled) → goal is fully completed (see 3G)

DAY X/Y DISPLAY FORMULA:
  X = days_completed + 1  (represents "you are ON this day")
  Y = total_days
  Example: 7 tasks completed → display says "Day 8/60" meaning "you are on your 8th day"
  When all days are completed: X = total_days, display says "Day 60/60 — Complete!"

RULE: If Day 5 wasn't completed, Day 5 stays as today's task.
      The app does NOT skip ahead. It waits.
RULE: If Day 8 is unfilled, the goal pauses at Day 8 until the user fills it.
      Other goals are unaffected — each goal is independent.
RULE: Paused goals (is_paused = true) are SKIPPED entirely — they don't appear on Tab 1.
```

### 3E. What Happens When a Study Task is Completed
1. User taps the checkmark next to a specific goal's task on Tab 1
2. For that specific goal:
   - `schedule[current_day_pointer].status = "completed"`
   - `schedule[current_day_pointer].completed_on = today's date`
   - `days_completed += 1`
   - `current_day_pointer` recalculates (next lowest pending, or stops at unfilled)
   - That goal's progress bar segment fills in
3. **Undo window:** A small "Undo" toast appears for 5 seconds after checking off a task.
   - Tapping "Undo" reverts: status → "pending", completed_on → null, days_completed -= 1
   - After 5 seconds, the undo option disappears and the completion is permanent
4. Check: is this the **priority-1 goal**?
   - YES → `priority_1_study_done = true` → contributes to Tier 1 completion
   - NO → recorded in study_tasks_completed but does NOT affect Tier 1 or streaks
   - Other non-priority-1 goals contribute to Tier 2/3 for bonus rewards, not core streaks

### 3F. What Happens When a Study Task is NOT Completed
1. Midnight passes. The task remains `status: "pending"` for that goal
2. Next morning, the SAME task shows up again for that goal
3. Other goals that WERE completed still advance normally — they're independent
4. No punishment. The identity message: "Still on Day {X} of {goal_name}. No rush — consistency beats speed."
5. The progress bar does NOT regress. It just doesn't advance.

### 3G. What Happens When a Goal's Duration Ends

The completion check happens **when the last calendar day of the goal period arrives** (i.e., today = start_date + total_days - 1). The app checks how many days were actually completed and responds accordingly.

```
TRIGGER: today >= start_date + total_days (the goal's time window has elapsed)

SCENARIO 0: PERFECT COMPLETION — 💎 DIAMOND (days_completed == total_days)
  → The rarest achievement in the app. This gets something NO other event triggers.
  → is_active = false
  → Goal card disappears from Tab 1
  → Goal moves to "Completed" section on Tab 2
  → UNIQUE CELEBRATION SEQUENCE:
    1. Screen goes black for 0.5 seconds (dramatic pause)
    2. A single line fades in, centered: "{total_days} out of {total_days}."
    3. After 2 seconds, second line: "Not a single day missed."
    4. After 2 seconds, a diamond 💎 emoji materializes with a prismatic light-refraction effect
       (rainbow shimmer, not just sparkles — visually distinct from every other reward)
    5. Haptic pattern: three strong pulses
    6. Stats card slides up:
       "You started {goal_name} on {start_date}.
        Today is Day {total_days}. You completed every single one.
        {total_days} tasks. Zero skipped. Zero excuses.
        This doesn't happen by accident. This is proof of who you are."
  → Permanent DIAMOND badge in Tab 4's collection (unique border, animated shimmer)
  → This badge is visually distinct from gold/silver/bronze — it's the only one that glows
  → If this is the user's FIRST diamond badge, extra message:
    "First perfect goal. Remember this feeling."

SCENARIO 1: GOLD (days_completed >= total_days × 0.9)
  → is_active = false
  → Goal card disappears from Tab 1
  → Goal moves to "Completed" section on Tab 2
  → Celebration: confetti burst
    "You crushed {goal_name}. {days_completed} out of {total_days} days — {percentage}%.
     That's elite consistency."
  → Stats card: completion %, start vs end comparison, days active
  → Permanent gold badge in Tab 4's collection

SCENARIO 2: SILVER (days_completed >= total_days × 0.8)
  → Celebration triggers (slightly smaller than gold):
    "You stuck with {goal_name} for {days_completed} out of {total_days} days.
     That's {percentage}%. You're not the same person who started Day 1."
  → Stats card shows: completion %, longest streak within the goal, start vs end comparison
  → is_active = false
  → Goal moves to "Completed" section on Tab 2 with an "80%+" badge
  → Permanent silver badge in Tab 4's collection

SCENARIO 3: <80% COMPLETION — THE NUDGE
  → Calculate: days_needed = ceil(total_days × 0.8) - days_completed
  → Show a full-screen card:
    "You completed {days_completed}/{total_days} days of {goal_name}.
     That's {percentage}% — just {days_needed} more days to hit 80%.
     Want to keep going?"
  → Two buttons:
    ["Keep Going — {days_needed} more days"]  → extends the goal by days_needed
      - total_days stays the same (original commitment), but goal stays active
      - edits_remaining is NOT consumed (this is a system-offered extension, not a user edit)
      - Goal remains on Tab 1, user continues filling and completing days
      - When they hit 80%, Scenario 2 celebration triggers
    ["I'm done"]  → still congratulates:
      - "You showed up for {days_completed} days. That's {days_completed} more than most people.
         From Day 1 to now, here's how far you came:"
      - Stats card: completion %, tasks completed, days active
      - is_active = false
      - Goal moves to "Completed" section with a "{percentage}%" badge
      - Bronze badge in Tab 4's collection (still a badge — showing up at all deserves recognition)

WHEN GOAL IS ARCHIVED/COMPLETED (any scenario):
  → If this was the ONLY active goal, the Productivity Card on Tab 1 shows:
     "No active goals. Start a new one?"
     "+ New Goal" button

EARLY COMPLETION (days_completed == total_days BEFORE the calendar end date):
  → Scenario 0 (Diamond) triggers immediately — no need to wait for the calendar date
```

### 3G-ii. Pausing a Goal
```
ACCESS: Tab 2 → goal card → "⏸ Pause" button

WHEN PAUSED (is_paused = true):
  → Goal disappears from Tab 1 (no card, no progress bar)
  → Goal does NOT count toward priority_1_study_done or Tier 1
  → Priority numbers of remaining active goals auto-compress
    (e.g., if priority-2 is paused, priority-3 becomes the new priority-2)
  → Goal's progress is frozen — nothing decays, nothing advances
  → On Tab 2, paused goals show with a "⏸ Paused" badge and a "▶ Resume" button

WHEN RESUMED (is_paused = false):
  → Goal reappears on Tab 1
  → Gets assigned the lowest priority (bottom of the list)
  → User can reorder priority via drag on Tab 2
  → current_day_pointer recalculates to the next pending day
```

### 3H. Editing a Goal After Creation
- On Tab 2, each active goal card has an "Edit" button (pencil icon)
- User can:
  - **Edit any future day's task** (days that are still "pending" or "unfilled") — tap the day, change the text
  - **Cannot edit completed days** — they're locked with a checkmark
  - **Can change total_days** — but only **3 times** (tracked by `edits_remaining`)
    - Extending: new days are added as "unfilled" at the end
    - Shortening: can only shorten down to `days_completed` (can't erase completed work)
    - Counter shows: "{edits_remaining} edits left" near the field
    - Once edits_remaining == 0, total_days is locked
  - **Cannot change goal name** — to prevent scope creep
  - **Can delete the entire goal** — confirmation prompt: "Delete {goal_name}? This can't be undone." → removes from goals[] (delete is always free, not counted against edits)

### 3I. The Progress Bar Auto-Adjusts to Goal Duration
```
RULE: Each goal's progress bar has exactly total_days segments.
RULE: If total_days = 30, there are 30 segments.
      If total_days = 90, there are 90 segments.
      If total_days = 7, there are 7 segments.
      If total_days = 365, there are 365 segments.
RULE: Segment width = available_bar_width / total_days
RULE: Filled segments = days_completed (count of status == "completed")
RULE: When total_days > 60, segments become thinner.
      When total_days > 120, segments merge into a smooth continuous progress bar (percentage-based fill).
RULE: Each goal gets its own colored bar. Colors auto-assigned from a palette:
      Goal 1 = warm red, Goal 2 = ocean blue, Goal 3 = violet, Goal 4 = amber, etc.
```

### 3J. Tab 2 Dashboard (Full Layout)
- **Top: "+ New Goal" button** — always visible
- **Active Goals Section:**
  - One expandable card per active goal
  - Collapsed view shows: goal name, mini progress bar, "Day X/N"
  - Expanded view shows:
    - Full progress bar
    - Start date, expected end date
    - Days completed / total, completion percentage
    - Full scrollable schedule list (all N days)
      - Completed days: checkmark, slightly transparent (Zeigarnik)
      - Current day: highlighted/glowing border
      - Future pending days: normal, editable
    - "Edit" button, "Delete" button
    - "Import from File" button (to re-import and overwrite pending days)
- **Completed Goals Section:**
  - Collapsed cards showing goal name, "✓ Completed", total days, date range

---

## 4. PRAYERS & CALL PARENTS — FULL LOGIC

### 4A. The Prayer System
Prayer tracking is **opt-in**. During onboarding (or anytime in Settings), the user toggles "Track Prayers" on or off. When off, the prayer strip is completely hidden from Tab 1.

When enabled, there are 5 daily Islamic prayers with **time gates** — the user cannot check off a prayer before its earliest possible time. No custom reminder times to configure — if you pray, you know your times.

```
prayers = {
  fajr:    { label: "Fajr",    done: false, earliest_check: "04:00" },
  dhuhr:   { label: "Dhuhr",   done: false, earliest_check: "12:00" },
  asr:     { label: "Asr",     done: false, earliest_check: "15:00" },
  maghrib: { label: "Maghrib", done: false, earliest_check: "17:30" },
  isha:    { label: "Isha",    done: false, earliest_check: "19:30" }
}

TIME GATE RULE:
  IF user taps a prayer circle AND current_time < that prayer's earliest_check:
    → Tap is rejected. Brief message: "It's not time for {prayer_name} yet."
    → Circle stays hollow
  IF current_time >= earliest_check:
    → Circle fills in → done = true
```

**How they appear on Tab 1 (only if prayers_enabled = true):**
- A thin horizontal glass strip below the progress bar
- 5 small circles in a row, evenly spaced
- Each circle is hollow (just an outline) when `done: false`
- **Tap interaction:** User taps a prayer circle → it fills in instantly with a subtle spring bounce → `done = true`
- The circles are labeled with tiny text below them (F, D, A, M, I)
- No particular order is enforced — user taps whichever prayer they just completed
- Prayers that haven't reached their earliest_check time are slightly dimmed (not tappable yet)

**No reminder notifications for prayers.** The user knows their own schedule. The app is a tracker, not an alarm.

**Daily Reset:**
- At 00:00 (midnight), all 5 prayer booleans reset to `false`
- The circles go back to hollow outlines

**Effect on Day Completion:**
- IF prayers_enabled = true: Prayers count toward Tier 2 (full day). All 5 must be tapped for Tier 2.
- IF prayers_enabled = false: Prayers are excluded from ALL tier calculations. Tier 2 = Tier 1 + called_parents.

### 4B. Call Parents
```
call_parents = {
  done: false,
  reminder_time: "21:00"  // User sets this during setup
}
```

**How it appears on Tab 1:**
- A single circle, slightly larger than the prayer dots, sitting to the right of the prayer strip (separated by a thin divider)
- Icon inside: a phone/call icon outline
- **Tap interaction:** Tap → fills with a warm color → `done = true`
- Unlike prayers, this is a single daily toggle

**Reminder:**
- At `reminder_time`, notification: "Call home — 2 minutes is enough 🤙"
- If already tapped, no notification

**Daily Reset:**
- Resets to `false` at midnight, same as prayers

---

## 5. CUSTOM REMINDERS ENGINE — FULL LOGIC

Instead of a hardcoded pre-sleep checklist, the app has a **fully customizable reminder/alarm system**. The user creates their own reminders for anything, at any time.

### 5A. Data Model
```
custom_reminder = {
  reminder_id: string,             // UUID
  label: string,                   // "Phone on charge", "Take vitamins", "Reply to emails", anything
  time: string,                    // "22:30", "07:00", "14:00"
  repeat: "daily" | "weekdays" | "weekends" | "custom" | "once",
  custom_days: [boolean × 7],     // [Mon, Tue, Wed, Thu, Fri, Sat, Sun] — only if repeat == "custom"
  is_active: boolean,              // User can toggle on/off without deleting
  notification_style: "soft" | "persistent",  // Soft = dismissable, Persistent = stays until tapped
  created_at: string
}

// User can create unlimited reminders. Examples:
custom_reminders[] = [
  { label: "Phone on charge", time: "22:30", repeat: "daily", notification_style: "soft" },
  { label: "Bag packed for tomorrow", time: "22:00", repeat: "weekdays", notification_style: "soft" },
  { label: "Take creatine", time: "08:00", repeat: "daily", notification_style: "soft" },
  { label: "Call dentist", time: "10:00", repeat: "once", notification_style: "persistent" },
  { label: "Drink water", time: "every 2 hours", repeat: "daily", notification_style: "soft" }
]
```

### 5B. Creating a Reminder (UI Flow)
1. Go to Tab 4 (General) or Settings → "Reminders"
2. Tap "+ New Reminder"
3. **Form:**
   - Label: free text input (what should the reminder say?)
   - Time: time picker (hour:minute)
   - Repeat: dropdown → Daily / Weekdays only / Weekends only / Custom days / One-time
   - If Custom: 7 day-of-week toggle buttons (Mon through Sun)
   - Notification style: Soft nudge (auto-dismisses) or Persistent (stays until acknowledged)
4. Tap "Save" → reminder is registered with Android AlarmManager

### 5C. How Reminders Fire
```
At the scheduled time:
  → Android fires a local notification with the label text
  → IF notification_style == "soft":
       Standard notification, user can swipe to dismiss
  → IF notification_style == "persistent":
       Notification stays pinned until user taps it
       Tapping opens the app and marks it as acknowledged in daily_log

RULE: Reminders do NOT affect streaks or momentum.
      They are purely the "parent layer" — gentle nudges for life admin.
```

### 5D. Managing Reminders
- All reminders are listed in Tab 4 → "My Reminders" section
- Each reminder shows: label, time, repeat schedule, active/inactive toggle
- Swipe to delete
- Tap to edit
- Toggle switch to temporarily disable without deleting

---

## 6. THE STREAK & MOMENTUM ENGINE — FULL LOGIC

### 6A. What Counts as a "Completed Day"

A day has multiple completion tiers:

```
Tier 1 (Core): priority_1_study_done AND gym_completed
  → This is what affects the momentum score and global streak
  → Only the PRIORITY-1 goal matters for Tier 1. Other goals are bonus.

Tier 2 (Full): Tier 1 AND (all 5 prayers if enabled) AND called_parents
  → This is what triggers the celebration emoji drop
  → If prayers_enabled = false, Tier 2 = Tier 1 + called_parents

Tier 3 (Perfect): Tier 2 AND all custom_reminders acknowledged AND all other active goals' tasks done
  → This increases the chance of a RARE reward drop
  → Completing non-priority-1 goals contributes here as a bonus multiplier
```

### 6B. Momentum Score (NOT a Simple Streak Counter)

```
STARTING VALUE: 0
MAX VALUE: no cap (grows forever with consistency)

ON TIER 1 COMPLETION: momentum_score += 5
ON TIER 2 COMPLETION: momentum_score += 8  (replaces the +5, not added on top)
ON TIER 3 COMPLETION: momentum_score += 10 (replaces the +8)

ON MISSED DAY (no freeze token):
  momentum_score = momentum_score × 0.9  (loses 10%, decay not hard reset)
  minimum floor: momentum_score never drops below 0

ON MISSED DAY (freeze token used):
  momentum_score unchanged
  freeze_tokens -= 1
```

**What momentum_score controls:**
- The fire emoji size on completion (score 0-25 = tiny, 26-75 = medium, 76-150 = large, 150+ = animated inferno)
- The intensity of the card glow animations
- Nothing punitive — purely visual/dopamine reward scaling

### 6C. Freeze Token Earning

```
RULE: Every time consecutive_full_days reaches 5, earn 1 freeze token.
RULE: consecutive_full_days resets to 0 after earning a token (you start counting toward the next one).
RULE: freeze_tokens are capped at 3. If you already have 3, you don't earn more (but consecutive_full_days keeps counting so you don't "waste" consistency — it just doesn't generate a token until one is spent).

RULE: Freeze tokens are auto-spent. The user never manually chooses to use one.
LOGIC: At midnight, if today's Tier 1 is incomplete AND freeze_tokens > 0:
  → freeze_tokens -= 1
  → streak_count stays the same
  → next morning message: "Freeze used. You're still on a {streak_count}-day run. Let's go today."

RULE: If Tier 1 is incomplete AND freeze_tokens == 0:
  → streak_count pauses (it does NOT reset to 0, it just stops incrementing)
  → momentum_score decays by 10%
  → next morning message: "Streak paused at {streak_count}. Pick it back up — you've already proven you can do {streak_count} days."
```

### 6D. Identity-Based Messages (The Copy System)

The app generates motivational text dynamically based on state:

```
IF streak_count < 3:
  "Day {streak_count}. Building the habit. Every rep counts."

IF streak_count >= 3 AND streak_count < 7:
  "Day {streak_count}. Most people quit by now. You didn't."

IF streak_count >= 7 AND streak_count < 14:
  "Day {streak_count}. A full week. You're already someone who shows up."

IF streak_count >= 14 AND streak_count < 30:
  "{streak_count} days. This isn't luck anymore — this is who you are."

IF streak_count >= 30:
  "{streak_count} days. You're built different. The data proves it."

IF streak was just paused (missed day, no freeze):
  "Paused at {streak_count}. Not broken. Not over. Just paused."

IF freeze was just used:
  "Freeze used — everyone needs a day. Still on a {streak_count}-day run."

IF study goal is near completion (days_completed > total_days × 0.8):
  "You're {total_days - days_completed} days from finishing {goal_name}. The end is real."
```

---

## 7. THE REWARD DROP SYSTEM — FULL LOGIC

### 7A. When Rewards Trigger

```
TRIGGER CONDITION: day_fully_completed changes to true (Tier 2+)

STEP 1: Determine reward type
  roll = Math.random()  // 0 to 1

  IF Tier 3 (perfect day):
    rare_threshold = 0.20  // 20% chance of rare drop on perfect days
  ELSE IF Tier 2:
    rare_threshold = 0.08  // 8% chance on full days

  IF roll < rare_threshold:
    reward = "rare_gem"   // Ultra-premium 3D animated emoji/badge
  ELSE:
    reward = "fire"       // Standard fire emoji, sized by momentum_score

STEP 2: Display animation
  IF reward == "fire":
    Fire emoji drops from top-center of screen
    Size: mapped from momentum_score (see 6B)
    Animation: bounce + slight rotation, settles in center of screen for 2 seconds, then fades

  IF reward == "rare_gem":
    Screen briefly flashes with a golden rim
    A 3D gem/diamond/special emoji materializes in center with a sparkle particle effect
    Haptic buzz (strong)
    Stays on screen for 3 seconds
    Gets added to a "collection" visible in Tab 4

STEP 3: Store in daily_log
  daily_log.reward_dropped = reward
```

### 7B. Near-Miss Notifications (The "Almost There" Hook)

```
RULE: At 9 PM, if Tier 1 is partially complete:
  → IF gym done but priority-1 study task remaining:
      Notification: "Gym's done — just {priority_1_goal_name} left. You're right there."
  → IF priority-1 study done but gym remaining:
      Notification: "Study's all done — just {workout_name} left. One more and today's locked in."

RULE: At 9 PM, if prayers_enabled AND prayers are 4/5 done:
  → Notification: "4 out of 5 prayers done. Just {remaining_prayer} left."

RULE: These are the most psychologically powerful notifications in the app.
      They use the near-miss effect — being "almost there" is more motivating 
      than being told to start from scratch.
```

---

## 8. TAB 4: GENERAL / DASHBOARD — FULL LOGIC

### 8A. "Things I Usually Forget" List
- Simple editable list stored locally
- User adds/removes items anytime
- Items persist forever until manually deleted
- Examples: "Carry ID card", "Reply to that email", "Buy shampoo"
- Each item has a checkbox (for one-time tasks) or no checkbox (for permanent reminders)

### 8B. Weekly Recap ("Spotify Wrapped but Weekly")
```
TRIGGER: Every Sunday at 10 AM
GENERATES:
  - Per goal: "{goal_name}: {days_completed_this_week} tasks completed this week"
  - Gym: "{gym_days_this_week}/7 gym days"  
  - Prayers: "{total_prayers_done}/35 prayers this week" (5 per day × 7)
  - Parents: "Called parents {call_count}/7 days"
  - Momentum score change: "+{delta}" or "-{delta}" from last week
  - Best streak: "{longest_streak_this_week} consecutive days"
  - Identity message: dynamically generated based on performance
  - Overall: a single percentage score for the week

DISPLAY: A full-screen card that the user swipes through (carousel style)
STORAGE: Saved in a weekly_recaps[] array, user can scroll back through past weeks
```

### 8C. Mood Board
- A grid of image slots
- User taps "+" to pick a photo from their gallery
- Photos are stored locally and displayed as a vision board
- No logic, no tracking — purely emotional/motivational

### 8D. Screen Time Dashboard (OPTIONAL)
- **This feature requires a special Android permission** (Usage Access). The app presents it as recommended but does not force it.
- On first visit to this section, show: "Want to see where your time goes? This needs a one-time permission." with a "Set Up" button and a "Skip" link
- If permission granted:
  - Reads from Android `UsageStatsManager`
  - Shows per-app usage for today in a bar chart
  - Highlights "distraction apps" (user tags which apps count) in red
  - Shows total distraction time vs. productive time
  - Weekly comparison: "You spent {X} less time on Instagram than last week"
- If permission not granted:
  - Section shows a soft card: "Screen time tracking is available when you're ready. Tap to set up."
  - No nagging, no repeated prompts

---

## 9. LOCATION-BASED TRIGGERS — DEFERRED TO V2

> [!NOTE]
> Location-based triggers (geofencing) have been **deferred to v2**. They require background location permissions, battery optimization whitelisting, and are unreliable on many Android OEMs. The core app works without them. Will be added as an optional enhancement in a future release.

---

## 10. THE CARD GLOW & COLOR CHANGE SYSTEM — FULL LOGIC

### 10A. Card States (Tab 1 Productivity & Gym Cards)

Each card has 4 visual states:

```
STATE 1: "Fresh" (0% complete)
  - Glass panel, normal opacity (0.15 background), white border (opacity 0.2)
  - Subtle floating animation (translateY oscillation, 3px, 4 second loop)
  - Text is full brightness
  - This is the Zeigarnik state — prominent, demanding attention

STATE 2: "In Progress" (1-79% of items checked)
  - Same as Fresh but checked items get a strikethrough with 50% opacity
  - A thin progress bar appears at the bottom of the card (accent color fill)

STATE 3: "Almost Done" (80%+ items checked, but not all)
  - THE GLOW: Card border transitions from white to the card's accent color (red for study, green for gym)
  - Border gains a box-shadow glow that PULSES (opacity oscillates 0.3 → 0.8, 2-second cycle)
  - The glass panel itself gets slightly brighter (background opacity increases to 0.25)
  - This is the near-completion hook — visually urges you to finish

STATE 4: "Completed" (all items checked)
  - The glow STOPS pulsing and settles to a steady, dim accent color
  - Card physically SCALES DOWN slightly (0.95 transform)
  - Opacity drops to 60%
  - Text fades to 50% brightness
  - The card sinks visually behind any uncompleted card
  - A "✓" or fire emoji appears in the top-right corner
  - This is the Zeigarnik resolution — completed = no longer demanding attention
```

### 10B. When BOTH Cards are Completed
- The background gradient briefly shifts to warmer tones (subtle flash)
- The reward drop sequence triggers (see Section 7)
- The identity message fades in below the cards

---

## 11. TAB 1 HOME SCREEN — COMPLETE LAYOUT (Top to Bottom)

```
┌─────────────────────────────────────────────┐
│  PROGRESS BARS (one per active, non-paused goal)  │
│  Learn C++:    Day 8/60  [████░░░░░░░░░░]   │  ← Priority 1
│  Read Books:   Day 4/30  [███░░░░░░░]       │  ← Priority 2
│  DSA Daily:    Day 13/90 [██░░░░░░░░░░░░░]  │  ← Priority 3
├─────────────────────────────────────────────┤
│  (○)(○)(○)(○)(○)  |  (📞)                   │  ← Prayer dots (IF enabled) + call parents
├─────────────────────────────────────────────┤
│                                             │
│  ┌─────────────────────────────────────┐    │
│  │  PRODUCTIVITY                       │    │  ← Glass card
│  │                                     │    │
│  │  Learn C++            Day 8/60      │    │  ← Priority 1: EXPANDED
│  │    ☐ STL maps + frequency counter   │    │     (shows task + checkmark)
│  │                                     │    │
│  │  ▸ Read Books         Day 4/30  ☐   │    │  ← Priority 2: collapsed + inline check
│  │  ▸ DSA Daily          Day 13/90 ☐   │    │  ← Priority 3: collapsed + inline check
│  └─────────────────────────────────────┘    │
│                                             │
│  ┌─────────────────────────────────────┐    │
│  │  GYM TARGETS            Push Day    │    │  ← Glass card
│  │  ☐ Bench Press 4×8-12              │    │
│  │  ☐ OHP 3×8-12                      │    │
│  │  ☐ Incline DB Press 3×10-12        │    │
│  │  ☐ Lateral Raises 3×12-15          │    │
│  │  ☐ Tricep Pushdowns 3×10-12        │    │
│  │  ☐ Overhead Extension 3×10-12      │    │
│  └─────────────────────────────────────┘    │
│                                             │
│  "Day 5. Most people quit by now.           │  ← Identity message (fades in)
│   You didn't."                              │
│                                             │
├─────────────────────────────────────────────┤
│   (🏠)    (📚)    (💪)    (⚙️)              │  ← Bottom nav: Home, Study, Gym, General
└─────────────────────────────────────────────┘
```

---

## 12. DAY ROLLOVER — TIME-DELTA BASED (Not Midnight Event)

The rollover does NOT run as a scheduled midnight job. It runs **on app open** by calculating how many calendar days have passed since `last_active_date`. This is simple and reliable — works even if the app was killed, phone was off, or user didn't open for days.

```
ON APP OPEN:
  1. Calculate days_elapsed = calendar_days_between(last_active_date, today)
  
  2. IF days_elapsed == 0 → same day, do nothing
  
  3. IF days_elapsed >= 1 → process rollover for EACH missed day:

     FOR day_offset = 1 TO days_elapsed:
       process_date = last_active_date + day_offset
       
       a. SNAPSHOT the daily_log for last_active_date → save to history
       
       b. CHECK Tier 1 completion (priority-1 study + gym):
          IF priority_1_study_done AND gym_completed:
            → consecutive_full_days += 1
            → streak_count += 1
            → IF consecutive_full_days % 5 == 0 AND freeze_tokens < 3:
                 freeze_tokens += 1
                 consecutive_full_days = 0
            → momentum_score += (5 or 8 or 10 based on tier)
          ELSE:
            → CHECK freeze_tokens > 0:
                 YES → freeze_tokens -= 1, streak preserved
                 NO  → streak pauses (stays at current value, does NOT reset to 0)
                        momentum_score *= 0.9 (10% decay)
                        consecutive_full_days = 0
       
       c. RESET daily toggles:
          → All 5 prayer booleans = false (if enabled)
          → called_parents = false
          → custom_reminders_completed = {} (all reset)
  
  4. UPDATE last_active_date = today
  
  5. CREATE new empty daily_log for today
  
  6. DO NOT RESET (carries over across all rollovers):
     → study schedules (pending tasks remain pending for each goal)
     → gym rotation_index (stays where it is)
     → momentum_score (carries over)
     → streak_count (carries over, paused or incremented)
     → weight_history (cumulative, never cleared)
     → goals[] array (all goals persist, active and completed)
     → is_paused status on goals (persists)

EXAMPLE: User doesn't open app for 3 days
  last_active_date = Monday, today = Thursday
  days_elapsed = 3
  Loop processes: Tuesday (missed), Wednesday (missed), Thursday (new day)
  Tuesday: Tier 1 incomplete → freeze token check → decay or freeze
  Wednesday: Tier 1 incomplete → freeze token check → decay or freeze  
  Thursday: fresh daily_log created, user starts fresh
```

---

## 13. FIRST-TIME ONBOARDING FLOW

The onboarding is **guided, example-driven, and minimal-friction**. The user sees pre-filled examples and only needs to make a few taps/entries to get started. Nothing is mandatory except a name.

```
SCREEN 1: "Welcome"
  - App logo + tagline
  - "What should we call you?" → name input (pre-filled: "Faheem")
  - Tap "Let's go" → next screen

SCREEN 2: "Your First Goal" (pre-filled example)
  - Goal name input (pre-filled: "Learn C++" as example, editable)
  - Duration input (pre-filled: "30" days as example, editable)
  - 3 example day-tasks are pre-filled:
    Day 1: "Variables and data types" (example)
    Day 2: "Control flow and loops" (example)
    Day 3: "Functions and arrays" (example)
  - Helper text: "Fill at least 7 days to start. You can add the rest anytime."
  - "Skip for now" link at bottom (creates no goal, goes to next screen)

SCREEN 3: "Gym Setup" (quick pick)
  - 3 cards: Beginner / Intermediate / Advanced
  - Each card has a one-line description
  - Tapping one auto-generates the full 6-day program
  - "Skip for now" link (gym can be set up later from Tab 3)

SCREEN 4: "Extras" (toggles)
  - "📿 Track Prayers" → toggle (default: off)
  - "📞 Call Parents reminder" → toggle (default: off, if on: time picker)
  - Brief text: "You can change these anytime in Settings."

SCREEN 5: "You're ready"
  - Summary of what was set up
  - "Go to Home" button → Tab 1

RULE: The user can skip EVERYTHING except their name.
      The app works even with zero goals and no gym setup.
      Empty Tab 1 shows: "No goals yet. Start one?" + "+ New Goal" button
```

---

## 14. DATA BACKUP & EXPORT

All data is stored locally. To prevent catastrophic data loss:

```
OPTION 1: JSON EXPORT (v1 — simple)
  - Settings → "Export Data" button
  - Generates a single JSON file containing ALL user data:
    user_profile, goals[], gym_goal, daily_logs[], custom_reminders[], weekly_recaps[]
  - User saves it via Android share sheet (Google Drive, email, WhatsApp, etc.)
  - "Import Data" button to restore from a previously exported JSON file
  - On import: confirmation prompt showing what will be overwritten

OPTION 2: AUTO-BACKUP TO GOOGLE DRIVE (v2 — future)
  - One-time Google account link
  - Auto-backup every night (or weekly)
  - Seamless restore on new device
  - This is how apps like Duolingo, Habits, etc. handle it

FOR V1: Implement Option 1 only. It's simple, gives users control,
and prevents the "phone broke, lost 200-day streak" scenario.
```

---

## Resolved Questions

> [!NOTE]
> - **Prayer times**: Resolved — opt-in toggle, no custom times, time gates prevent early check-off. Users know their own prayer times.
> - **Rest days for gym**: Resolved — automatic after every 6 completed days, date-based calculation handles skipped days.
> - **Text file import**: `.txt` is sufficient for v1.
> - **Location triggers**: Deferred to v2.
> - **Start Session button**: Removed from Tab 1 layout (no Pomodoro timer planned for v1).
> - **Data backup**: JSON export/import for v1, Google Drive auto-backup for v2.
> - **Future-dated goals**: Don't appear on Tab 1 until their start date arrives. Not counted toward Tier 1.

---

## 15. LOCKED-IN TECHNICAL & PRODUCT DECISIONS (Q1-Q22)

To ensure zero ambiguity during development, the following constraints are strictly locked in for Version 1:

1. **Tech Stack**: Expo with Expo Router.
2. **Database Architecture**: SQLite (`expo-sqlite`) utilizing a **Hybrid Event Sourcing** schema. An immutable `events` table tracks every completion/miss for perfect historical 'past proof', while a cached `app_state` table ensures instant $O(1)$ time-delta math on app mount. `AsyncStorage` used strictly for simple global flags. **100% Offline-only for v1**.
3. **Priority Goal Auto-Promotion**: If the Priority-1 goal is completed or paused, the next highest priority goal is automatically promoted to the expanded Priority-1 slot.
4. **Task Pacing (Dopamine Spacing)**: Strict 1-task per goal per day lock. Completing tomorrow's task today is blocked. Tomorrow's task shows as a greyed-out preview.
5. **Reminders & Notifications**:
   - Interval-based reminders ("every 2 hours") are cut. Only fixed-time reminders.
   - The 9 PM near-miss notification (if Tier 1 is incomplete) is rescheduled/canceled dynamically on every completion event. Zero background tasks needed.
6. **Exercise Swaps**: Curated list of super basic alternatives + option for user to type their own custom exercise name.
7. **Sunday Weekly Recap Trigger**: OS-scheduled local notification on Sunday 10 AM. Retroactive generation on next app open if the notification is missed.
8. **Screen Time Dashboard**: Deferred entirely to v2. Show a "Screen time tracking coming soon" card.
9. **Freeze Tokens & Multi-Day Gaps**: Freeze-protected missed days do NOT increment the `consecutive_full_days` counter, but they don't reset it either. Unprotected misses reset it to 0.
10. **Rare Gem Collectibles**: Gems award 1 freeze token (capped at 3). The "Tab 4" gamified trophy room is scrapped for v1 (to maintain 3 tabs). Lifetime badges will simply show on the Tab 3 Profile dashboard.
11. **Empty States**: Welcoming CTA + pre-loaded rotating neuroscience lines. No blank screens.
12. **"Brain Dump" (Formerly Things I Usually Forget)**: Simple custom to-do list. Checked items strikethrough and sink to bottom. **Wipes automatically every Sunday**, but shows a warning prompt to the user to check it before the wipe occurs. Used to get distracting thoughts out of the user's head immediately.
13. **Data Import Safety**: Full overwrite on JSON import, but app automatically exports CURRENT state to Downloads folder first as a safety net.
14. **Animation Engine**: `react-native-reanimated` (for glows, card interactions, checkmarks) + `lottie-react-native` (for reward drops). Global tab transitions remain simple and light.
15. **Monetization**: 100% Free for v1. No paywalls.
16. **Text Input Limits**: Strict enforcement to prevent UI breakage. Goal/Task Titles: max 40 characters. Task Descriptions: max 150 characters.
17. **Momentum & Streaks (No Binary Resets)**: No binary streaks (where a break = reset to 0). Instead, the app uses a Momentum score that decays slowly instead of hard resetting. This is tied to identity-based language ("You're already someone who shows up") instead of guilt/obligation language. Unprotected misses decay the momentum, but they never reset it to an absolute zero in one shot.
18. **Exercise Swap Database (Neuro-Optimized + Full Spectrum)**: The curated exercise alternative list will be based on clinical neuroscience (prioritizing movements that maximize BDNF and cognitive growth). Every default exercise will offer BOTH the best accessible no-equipment/bodyweight alternative AND the most optimal machine-based alternative, ensuring a full spectrum of options regardless of the user's equipment access.
19. **Android APK Target & Splash Screen**: The project is explicitly targeting an **Android APK/AAB** release. The v1 cold-boot loading state will use the standard, simple Expo splash screen. (Ambient audio/custom loading deferred to v2).
20. **Asymmetrical Card Layout (Tab 1)**: The UI will utilize variable rhythm and asymmetrical weighting to establish proper visual hierarchy. The Priority 1 Study Goal acts as the dominant hero anchor (massive typography, larger footprint), while the Gym Goal sits below it as a compact, distinct secondary action module. We will avoid the "identical card grid" trope.
21. **Tiered Haptic Feedback (v1)**: To maximize dopamine anchoring, the app will use `expo-haptics`. A tiny tap (Light) when assigning a goal, a solid tap (Medium) when completing a daily task, and a heavy/success vibration when completing a full goal/streak.
22. **Tab 4 "Past Proof" History Feed**: Tab 4 (Profile) will feature a scrollable, chronological timeline populated directly from the `events` table. This provides immutable proof of past completed health and study days to combat ADHD time-blindness.
23. **Gym Rest Days (Strictly Earned)**: Rest days are not given by the calendar. A rest day is only unlocked after 6 *actual* workout events are logged in the database. Skipping a day incurs a penalty, and the next day remains a required workout day until 6 are logged.
