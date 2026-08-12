import { useState, useCallback, useEffect, useRef } from 'react';
import { StyleSheet, Pressable, ScrollView, Animated } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect, router } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing } from '@/constants/theme';

type ActiveGoal = {
  goal_id: string;
  goal_name: string;
  current_day_pointer: number;
  total_days: number;
};

type CurrentTask = {
  id: number;
  task_title: string;
  task_description: string;
  status: string;
};

type GymGoal = {
  goal_id: string;
  split_type: string;
  rotation_index: number;
  total_gym_days_completed: number;
};

type GymRotation = {
  id: number;
  day_label: string;
  day_number: number;
  exercises_json: string;
  estimated_duration_min: number;
};

export default function HomeScreen() {
  const db = useSQLiteContext();
  
  // Study State
  const [activeGoal, setActiveGoal] = useState<ActiveGoal | null>(null);
  const [currentTask, setCurrentTask] = useState<CurrentTask | null>(null);
  const [studyCompletedToday, setStudyCompletedToday] = useState(false);

  // Gym State
  const [gymGoal, setGymGoal] = useState<GymGoal | null>(null);
  const [gymRotation, setGymRotation] = useState<GymRotation | null>(null);
  const [gymCompletedToday, setGymCompletedToday] = useState(false);
  const [isRestDay, setIsRestDay] = useState(false);

  // Undo Toast State
  const [pendingAction, setPendingAction] = useState<'STUDY' | 'GYM' | 'REST' | null>(null);
  const [countdown, setCountdown] = useState(5);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Simple helper to get the "App Day" (rolls over at 4:00 AM)
  const getAppDateString = () => {
    const d = new Date();
    d.setHours(d.getHours() - 4); // Shift back 4 hours
    return d.toISOString().split('T')[0];
  };

  const loadData = async () => {
    try {
      const appDateStr = getAppDateString();

      // --- STUDY FETCH ---
      const goal = await db.getFirstAsync<ActiveGoal>(
        `SELECT goal_id, goal_name, current_day_pointer, total_days FROM study_goal WHERE is_active = 1 AND priority = 1 LIMIT 1`
      );
      setActiveGoal(goal || null);

      if (goal) {
        const task = await db.getFirstAsync<CurrentTask>(
          `SELECT id, task_title, task_description, status FROM study_schedule WHERE goal_id = ? AND day_index = ? LIMIT 1`,
          [goal.goal_id, goal.current_day_pointer]
        );
        setCurrentTask(task || null);

        // Check if pacing lock applies (already completed today)
        const studyEvent = await db.getFirstAsync(
          `SELECT id FROM events WHERE goal_id = ? AND event_type = 'COMPLETED_STUDY' AND timestamp LIKE ? LIMIT 1`,
          [goal.goal_id, `\${appDateStr}%`]
        );
        setStudyCompletedToday(!!studyEvent);
      } else {
        setCurrentTask(null);
        setStudyCompletedToday(false);
      }

      // --- GYM FETCH ---
      const gGoal = await db.getFirstAsync<GymGoal>(
        `SELECT goal_id, split_type, rotation_index, total_gym_days_completed FROM gym_goal LIMIT 1`
      );
      setGymGoal(gGoal || null);

      if (gGoal) {
        // Check if gym pacing lock applies (completed today)
        const gymEvent = await db.getFirstAsync(
          `SELECT id FROM events WHERE goal_id = ? AND event_type IN ('COMPLETED_GYM', 'REST_DAY_EARNED') AND timestamp LIKE ? LIMIT 1`,
          [gGoal.goal_id, `\${appDateStr}%`]
        );
        setGymCompletedToday(!!gymEvent);

        // Earned Rest Day Logic
        if (gGoal.total_gym_days_completed > 0 && gGoal.total_gym_days_completed % 6 === 0) {
          // Check if they already claimed this rest day (we can tell if the last event was REST_DAY)
          const lastEvent = await db.getFirstAsync<{event_type: string}>(
            `SELECT event_type FROM events WHERE goal_id = ? AND event_type IN ('COMPLETED_GYM', 'REST_DAY_EARNED') ORDER BY timestamp DESC LIMIT 1`,
            [gGoal.goal_id]
          );
          
          if (lastEvent && lastEvent.event_type !== 'REST_DAY_EARNED') {
            setIsRestDay(true);
            setGymRotation(null);
            return;
          }
        }
        
        setIsRestDay(false);
        const nextDayNumber = (gGoal.rotation_index % 6) + 1;
        const gRotation = await db.getFirstAsync<GymRotation>(
          `SELECT id, day_label, day_number, exercises_json, estimated_duration_min FROM gym_rotation WHERE goal_id = ? AND day_number = ? LIMIT 1`,
          [gGoal.goal_id, nextDayNumber]
        );
        setGymRotation(gRotation || null);
      } else {
        setGymRotation(null);
        setGymCompletedToday(false);
        setIsRestDay(false);
      }
    } catch (e) {
      console.error('Failed to load home screen data:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [])
  );

  // --- UNDO TOAST LOGIC ---

  const triggerCompletion = (type: 'STUDY' | 'GYM' | 'REST') => {
    setPendingAction(type);
    setCountdown(5);
    
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 300,
      useNativeDriver: true,
    }).start();

    timerRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          commitCompletion(type);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  };

  const handleUndo = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPendingAction(null);
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const commitCompletion = async (type: 'STUDY' | 'GYM' | 'REST') => {
    if (timerRef.current) clearInterval(timerRef.current);
    
    try {
      const eventId = Date.now().toString();
      // Using app date str for event tracking to respect 4:00 AM rollover easily
      const timestamp = getAppDateString() + 'T' + new Date().toISOString().split('T')[1];

      if (type === 'STUDY' && activeGoal) {
        await db.runAsync(
          `INSERT INTO events (id, goal_id, event_type, timestamp) VALUES (?, ?, ?, ?)`,
          [eventId, activeGoal.goal_id, 'COMPLETED_STUDY', timestamp]
        );
        await db.runAsync(
          `UPDATE study_schedule SET status = 'completed' WHERE goal_id = ? AND day_index = ?`,
          [activeGoal.goal_id, activeGoal.current_day_pointer]
        );
        await db.runAsync(
          `UPDATE study_goal SET current_day_pointer = current_day_pointer + 1 WHERE goal_id = ?`,
          [activeGoal.goal_id]
        );
        
        // Momentum / Freeze Token Earn Logic
        const appState = await db.getFirstAsync<{consecutive_full_days: number, available_freeze_tokens: number}>(
          `SELECT consecutive_full_days, available_freeze_tokens FROM app_state WHERE id = 1`
        );
        if (appState) {
          let newConsecutive = appState.consecutive_full_days + 1;
          let newTokens = appState.available_freeze_tokens;
          
          if (newConsecutive >= 5) {
            newTokens += 1;
            newConsecutive = 0;
            // Record that a token was earned
            await db.runAsync(
              `INSERT INTO events (id, goal_id, event_type, timestamp) VALUES (?, ?, ?, ?)`,
              [Date.now().toString() + '_token', 'GLOBAL', 'EARNED_FREEZE_TOKEN', timestamp]
            );
          }
          await db.runAsync(
            `UPDATE app_state SET consecutive_full_days = ?, available_freeze_tokens = ? WHERE id = 1`,
            [newConsecutive, newTokens]
          );
        }
      } else if (type === 'GYM' && gymGoal) {
        await db.runAsync(
          `INSERT INTO events (id, goal_id, event_type, timestamp) VALUES (?, ?, ?, ?)`,
          [eventId, gymGoal.goal_id, 'COMPLETED_GYM', timestamp]
        );
        await db.runAsync(
          `UPDATE gym_goal SET total_gym_days_completed = total_gym_days_completed + 1, rotation_index = rotation_index + 1 WHERE goal_id = ?`,
          [gymGoal.goal_id]
        );
      } else if (type === 'REST' && gymGoal) {
        // Claim the earned rest day
        await db.runAsync(
          `INSERT INTO events (id, goal_id, event_type, timestamp) VALUES (?, ?, ?, ?)`,
          [eventId, gymGoal.goal_id, 'REST_DAY_EARNED', timestamp]
        );
      }
    } catch (e) {
      console.error('Failed to commit completion:', e);
    }

    setPendingAction(null);
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
    
    loadData();
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          {/* STUDY ANCHOR HERO SECTION */}
          {activeGoal && currentTask ? (
            <ThemedView style={styles.heroAnchor}>
              <ThemedView style={styles.heroTopBar}>
                <ThemedText type="defaultSemibold" style={styles.goalLabel}>
                  {activeGoal.goal_name.toUpperCase()}
                </ThemedText>
                <ThemedText style={styles.dayBadge}>
                  Day {activeGoal.current_day_pointer} / {activeGoal.total_days}
                </ThemedText>
              </ThemedView>

              <ThemedText style={styles.taskTitle}>
                {currentTask.task_title || 'No Title'}
              </ThemedText>

              {currentTask.task_description ? (
                <ThemedText style={styles.taskDescription}>
                  {currentTask.task_description}
                </ThemedText>
              ) : null}

              {studyCompletedToday ? (
                <ThemedView style={[styles.checkButton, styles.checkButtonDisabled]}>
                  <ThemedText style={styles.checkButtonText}>Done for Today. Rest.</ThemedText>
                </ThemedView>
              ) : pendingAction === 'STUDY' ? (
                <ThemedView style={[styles.checkButton, styles.checkButtonDisabled]}>
                  <ThemedText style={styles.checkButtonText}>Completing...</ThemedText>
                </ThemedView>
              ) : (
                <Pressable style={styles.checkButton} onPress={() => triggerCompletion('STUDY')}>
                  <ThemedText style={styles.checkButtonText}>Complete Day {activeGoal.current_day_pointer}</ThemedText>
                </Pressable>
              )}
            </ThemedView>
          ) : (
            <ThemedView style={styles.emptyState}>
              <ThemedText type="title" style={styles.emptyTitle}>Blank Canvas</ThemedText>
              <ThemedText style={styles.emptySubtitle}>You don't have an active study goal.</ThemedText>
              <Pressable style={styles.createButton} onPress={() => router.push('/setup-study')}>
                <ThemedText style={styles.createButtonText}>Create Goal →</ThemedText>
              </Pressable>
            </ThemedView>
          )}

          {/* GYM MODULE */}
          {activeGoal && currentTask && (
            <ThemedView style={styles.gymContainer}>
              {gymGoal ? (
                gymCompletedToday ? (
                  <ThemedView style={[styles.gymCard, { borderColor: Colors.light.border, borderStyle: 'dashed' }]}>
                     <ThemedText type="defaultSemibold" style={styles.gymTitle}>Muscles Recovering</ThemedText>
                     <ThemedText style={styles.gymExercises}>You already logged a session today. Let your muscles rebuild.</ThemedText>
                  </ThemedView>
                ) : isRestDay ? (
                  <ThemedView style={[styles.gymCard, { backgroundColor: '#E0F2FE' }]}>
                    <ThemedView style={styles.gymHeader}>
                      <ThemedText type="defaultSemibold" style={styles.gymTitle}>Earned Rest Day</ThemedText>
                      <ThemedText style={styles.gymDuration}>Recovery</ThemedText>
                    </ThemedView>
                    <ThemedText style={styles.gymExercises}>
                      You survived the 6-day split. Claim your rest day. Your muscles grow while you recover.
                    </ThemedText>
                    {pendingAction === 'REST' ? (
                      <ThemedView style={[styles.gymCheckButton, styles.gymCheckButtonDisabled]}>
                        <ThemedText style={styles.gymCheckButtonText}>Claiming...</ThemedText>
                      </ThemedView>
                    ) : (
                      <Pressable style={[styles.gymCheckButton, { backgroundColor: '#38BDF8' }]} onPress={() => triggerCompletion('REST')}>
                        <ThemedText style={[styles.gymCheckButtonText, { color: '#FFF' }]}>Claim Rest Day</ThemedText>
                      </Pressable>
                    )}
                  </ThemedView>
                ) : gymRotation ? (
                  <ThemedView style={styles.gymCard}>
                    <ThemedView style={styles.gymHeader}>
                      <ThemedText type="defaultSemibold" style={styles.gymTitle}>
                        {gymRotation.day_label}
                      </ThemedText>
                      <ThemedText style={styles.gymDuration}>
                        ~{gymRotation.estimated_duration_min} min
                      </ThemedText>
                    </ThemedView>
                    <ThemedText style={styles.gymExercises} numberOfLines={2}>
                      {JSON.parse(gymRotation.exercises_json).join(' • ')}
                    </ThemedText>
                    
                    {pendingAction === 'GYM' ? (
                      <ThemedView style={[styles.gymCheckButton, styles.gymCheckButtonDisabled]}>
                        <ThemedText style={styles.gymCheckButtonText}>Logging...</ThemedText>
                      </ThemedView>
                    ) : (
                      <Pressable style={styles.gymCheckButton} onPress={() => triggerCompletion('GYM')}>
                        <ThemedText style={styles.gymCheckButtonText}>Complete Workout</ThemedText>
                      </Pressable>
                    )}
                  </ThemedView>
                ) : null
              ) : (
                <ThemedView style={styles.gymEmptyState}>
                  <ThemedText style={styles.gymEmptySubtitle}>No gym routine configured.</ThemedText>
                  <Pressable style={styles.gymCreateButton} onPress={() => router.push('/setup-gym')}>
                    <ThemedText style={styles.gymCreateButtonText}>Setup Gym Split →</ThemedText>
                  </Pressable>
                </ThemedView>
              )}
            </ThemedView>
          )}

          {/* BRAIN DUMP ENTRY */}
          <ThemedView style={styles.brainDumpContainer}>
            <Pressable style={styles.brainDumpButton} onPress={() => router.push('/braindump')}>
              <ThemedText style={styles.brainDumpButtonText}>🧠 Open Brain Dump</ThemedText>
            </Pressable>
          </ThemedView>

        </ScrollView>

        {/* 5-SECOND UNDO TOAST */}
        {pendingAction && (
          <Animated.View style={[styles.toastContainer, { opacity: fadeAnim }]}>
            <ThemedView style={styles.toastContent}>
              <ThemedText style={styles.toastText}>
                Marking {pendingAction === 'STUDY' ? 'Day' : pendingAction === 'REST' ? 'Rest Day' : 'Workout'} complete...
              </ThemedText>
              <Pressable style={styles.undoButton} onPress={handleUndo}>
                <ThemedText style={styles.undoButtonText}>Undo ({countdown}s)</ThemedText>
              </Pressable>
            </ThemedView>
          </Animated.View>
        )}

      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.light.background },
  safeArea: { flex: 1 },
  scrollContent: { padding: Spacing.four, paddingBottom: Spacing.six },
  
  heroAnchor: { marginTop: Spacing.three, gap: Spacing.three },
  heroTopBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.two },
  goalLabel: { color: Colors.light.textSecondary, letterSpacing: 1.2, fontSize: 12 },
  dayBadge: { backgroundColor: Colors.light.backgroundSelected, color: Colors.light.text, paddingHorizontal: Spacing.two, paddingVertical: 4, borderRadius: 12, fontSize: 12, overflow: 'hidden', fontWeight: '600' },
  taskTitle: { fontSize: 48, fontWeight: '800', color: Colors.light.text, lineHeight: 52, letterSpacing: -1.5 },
  taskDescription: { fontSize: 18, color: Colors.light.textSecondary, marginTop: Spacing.two, lineHeight: 26 },
  
  checkButton: { backgroundColor: Colors.light.text, paddingVertical: Spacing.four, borderRadius: 100, alignItems: 'center', marginTop: Spacing.four },
  checkButtonDisabled: { opacity: 0.5 },
  checkButtonText: { color: Colors.light.backgroundElement, fontWeight: '700', fontSize: 18 },

  gymContainer: { marginTop: Spacing.six, borderTopWidth: 1, borderTopColor: Colors.light.border, paddingTop: Spacing.six },
  gymCard: { backgroundColor: Colors.light.backgroundElement, padding: Spacing.four, borderRadius: Spacing.three, borderWidth: 1, borderColor: Colors.light.border },
  gymHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.two },
  gymTitle: { fontSize: 20, color: Colors.light.text, fontWeight: '700' },
  gymDuration: { color: Colors.light.textSecondary, fontSize: 14 },
  gymExercises: { color: Colors.light.textSecondary, fontSize: 14, lineHeight: 20, marginTop: Spacing.one },
  gymCheckButton: { backgroundColor: Colors.light.backgroundSelected, paddingVertical: Spacing.three, borderRadius: 100, alignItems: 'center', marginTop: Spacing.four },
  gymCheckButtonDisabled: { opacity: 0.5 },
  gymCheckButtonText: { color: Colors.light.text, fontWeight: '600' },

  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', gap: Spacing.three, marginTop: 100 },
  emptyTitle: { fontSize: 32, color: Colors.light.text },
  emptySubtitle: { color: Colors.light.textSecondary, fontSize: 16 },
  createButton: { marginTop: Spacing.three, paddingHorizontal: Spacing.four, paddingVertical: Spacing.three, backgroundColor: Colors.light.text, borderRadius: 100 },
  createButtonText: { color: Colors.light.background, fontWeight: '700' },
  
  gymEmptyState: { alignItems: 'center', padding: Spacing.four, backgroundColor: Colors.light.backgroundElement, borderRadius: Spacing.three, borderWidth: 1, borderColor: Colors.light.border, borderStyle: 'dashed' },
  gymEmptySubtitle: { color: Colors.light.textSecondary, marginBottom: Spacing.three },
  gymCreateButton: { paddingHorizontal: Spacing.four, paddingVertical: Spacing.two, backgroundColor: Colors.light.backgroundSelected, borderRadius: 100 },
  gymCreateButtonText: { color: Colors.light.text, fontWeight: '600' },

  toastContainer: { position: 'absolute', bottom: Spacing.four, left: Spacing.four, right: Spacing.four },
  toastContent: { backgroundColor: Colors.light.text, padding: Spacing.three, borderRadius: Spacing.three, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 12, elevation: 8 },
  toastText: { color: Colors.light.backgroundElement, fontWeight: '500', marginLeft: Spacing.two },
  undoButton: { backgroundColor: Colors.light.backgroundSelected, paddingHorizontal: Spacing.three, paddingVertical: Spacing.two, borderRadius: 100 },
  undoButtonText: { color: Colors.light.text, fontWeight: '700' },

  brainDumpContainer: { marginTop: Spacing.six, alignItems: 'center' },
  brainDumpButton: { paddingVertical: Spacing.three, paddingHorizontal: Spacing.four, borderRadius: 100, backgroundColor: Colors.light.backgroundElement, borderWidth: 1, borderColor: Colors.light.border },
  brainDumpButtonText: { color: Colors.light.text, fontWeight: '600' },
});
