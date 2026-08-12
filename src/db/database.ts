import * as SQLite from 'expo-sqlite';

export async function migrateDbIfNeeded(db: SQLite.SQLiteDatabase) {
  const DATABASE_VERSION = 2; // Incremented version to apply Hybrid Event Sourcing
  
  let { user_version: currentDbVersion } = await db.getFirstAsync<{ user_version: number }>(
    'PRAGMA user_version'
  ) ?? { user_version: 0 };

  if (currentDbVersion >= DATABASE_VERSION) {
    return;
  }

  // If migrating from an old schema, we drop the legacy tables
  if (currentDbVersion < DATABASE_VERSION) {
    await db.execAsync(`
      PRAGMA journal_mode = 'wal';

      -- Drop legacy tables if they exist from early prototyping
      DROP TABLE IF EXISTS user_profile;
      DROP TABLE IF EXISTS daily_log;
      DROP TABLE IF EXISTS weight_history;

      -- 1. App State (The Cache for O(1) Time-Delta Mount)
      CREATE TABLE IF NOT EXISTS app_state (
        id INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
        global_momentum_score REAL DEFAULT 0,
        available_freeze_tokens INTEGER DEFAULT 0,
        consecutive_full_days INTEGER DEFAULT 0,
        last_opened_timestamp TEXT,
        created_at TEXT
      );

      -- Initialize the single app_state row if it doesn't exist
      INSERT OR IGNORE INTO app_state (id, global_momentum_score, available_freeze_tokens, consecutive_full_days) 
      VALUES (1, 100, 0, 0);

      -- 2. Events (The Immutable Log for Event Sourcing & "Past Proof")
      CREATE TABLE IF NOT EXISTS events (
        id TEXT PRIMARY KEY,
        goal_id TEXT, -- Can be a study goal ID, gym goal ID, or 'GLOBAL'
        event_type TEXT NOT NULL, -- e.g., 'COMPLETED_STUDY', 'COMPLETED_GYM', 'MISSED_DAY', 'USED_FREEZE', 'REST_DAY_EARNED'
        timestamp TEXT NOT NULL
      );

      -- 3. Study Goal (Priority-Based, Progressive Fill)
      CREATE TABLE IF NOT EXISTS study_goal (
        goal_id TEXT PRIMARY KEY,
        goal_name TEXT NOT NULL,
        total_days INTEGER NOT NULL,
        start_date TEXT,
        is_active INTEGER DEFAULT 1,
        is_paused INTEGER DEFAULT 0,
        priority INTEGER,
        edits_remaining INTEGER DEFAULT 3,
        imported_from_file TEXT,
        current_day_pointer INTEGER DEFAULT 1
      );

      -- Study Goal Schedule (The actual days/tasks - progressively filled)
      CREATE TABLE IF NOT EXISTS study_schedule (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        goal_id TEXT NOT NULL,
        day_index INTEGER NOT NULL,
        task_title TEXT,
        task_description TEXT,
        status TEXT DEFAULT 'unfilled', -- 'unfilled', 'pending' (completions tracked in events table)
        FOREIGN KEY (goal_id) REFERENCES study_goal(goal_id) ON DELETE CASCADE
      );

      -- 4. Gym Goal (Split Config)
      CREATE TABLE IF NOT EXISTS gym_goal (
        goal_id TEXT PRIMARY KEY,
        fitness_level TEXT,
        split_type TEXT,
        rotation_index INTEGER DEFAULT 0,
        daily_motivation_line_index INTEGER DEFAULT 0
      );

      -- Gym Workouts (The rotation mapped to specific days)
      CREATE TABLE IF NOT EXISTS gym_rotation (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        goal_id TEXT NOT NULL,
        day_label TEXT,
        day_number INTEGER,
        exercises_json TEXT, -- Store exercises array as JSON
        estimated_duration_min INTEGER,
        FOREIGN KEY (goal_id) REFERENCES gym_goal(goal_id) ON DELETE CASCADE
      );

      -- 5. Brain Dump (Ephemeral list)
      CREATE TABLE IF NOT EXISTS brain_dump (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        content TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
    `);
    
    currentDbVersion = DATABASE_VERSION;
  }
  
  await db.execAsync(`PRAGMA user_version = ${DATABASE_VERSION}`);
}
