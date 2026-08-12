import { useEffect, useState } from 'react';
import { useSQLiteContext } from 'expo-sqlite';

type AppState = {
  last_opened_timestamp: string;
  global_momentum_score: number;
  available_freeze_tokens: number;
  consecutive_full_days: number;
};

export function useMountEngine() {
  const db = useSQLiteContext();
  const [engineFinished, setEngineFinished] = useState(false);

  useEffect(() => {
    async function runEngine() {
      try {
        // 1. Get the current App Time (Shifted back 4 hours)
        const now = new Date();
        const appDateObj = new Date(now.getTime() - 4 * 60 * 60 * 1000);
        const currentAppDateStr = appDateObj.toISOString().split('T')[0];

        // 2. Fetch App State
        const state = await db.getFirstAsync<AppState>(
          `SELECT last_opened_timestamp, global_momentum_score, available_freeze_tokens, consecutive_full_days FROM app_state WHERE id = 1`
        );

        if (!state) {
          console.error("App state missing.");
          setEngineFinished(true);
          return;
        }

        // 3. If first time opening, initialize and return
        if (!state.last_opened_timestamp) {
          await db.runAsync(
            `UPDATE app_state SET last_opened_timestamp = ? WHERE id = 1`,
            [currentAppDateStr]
          );
          setEngineFinished(true);
          return;
        }

        // 4. Calculate Days Passed
        const lastOpenedDateObj = new Date(state.last_opened_timestamp);
        const currentAppDateObjForMath = new Date(currentAppDateStr);
        
        // Reset times to absolute zero for pure date-math
        lastOpenedDateObj.setUTCHours(0,0,0,0);
        currentAppDateObjForMath.setUTCHours(0,0,0,0);

        const diffTime = currentAppDateObjForMath.getTime() - lastOpenedDateObj.getTime();
        const daysPassed = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (daysPassed > 1) {
          const daysMissed = daysPassed - 1; // 1 day passed = opened yesterday = 0 missed.
          console.log(`[Mount Engine] User missed \${daysMissed} days.`);

          let newTokens = state.available_freeze_tokens;
          let newScore = state.global_momentum_score;
          let newConsecutive = state.consecutive_full_days;

          for (let i = 0; i < daysMissed; i++) {
            if (newTokens > 0) {
              newTokens -= 1;
              console.log(`[Mount Engine] Freeze token consumed. Remaining: \${newTokens}`);
            } else {
              // Penalty: Decay 10% of the current score, floor at 50.
              const penalty = newScore * 0.10;
              newScore = Math.max(50, newScore - penalty);
              newConsecutive = 0; // Streak broken
              console.log(`[Mount Engine] Unprotected missed day! Score dropped to \${newScore.toFixed(1)}`);
            }
          }

          // 5. Update state with decayed momentum and today's timestamp
          await db.runAsync(
            `UPDATE app_state SET last_opened_timestamp = ?, available_freeze_tokens = ?, global_momentum_score = ?, consecutive_full_days = ? WHERE id = 1`,
            [currentAppDateStr, newTokens, newScore, newConsecutive]
          );
        } else if (daysPassed === 1) {
          console.log(`[Mount Engine] Opened yesterday. No days missed. Proceeding.`);
          await db.runAsync(
            `UPDATE app_state SET last_opened_timestamp = ? WHERE id = 1`,
            [currentAppDateStr]
          );
        } else {
          console.log(`[Mount Engine] Opened on the same app-day. No rollover needed.`);
        }

      } catch (e) {
        console.error("Mount engine error:", e);
      } finally {
        setEngineFinished(true);
      }
    }

    runEngine();
  }, [db]);

  return engineFinished;
}
