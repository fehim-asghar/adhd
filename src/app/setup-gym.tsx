import { useState } from 'react';
import { StyleSheet, Pressable, ScrollView, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { router } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing } from '@/constants/theme';

export default function SetupGymScreen() {
  const db = useSQLiteContext();
  const [fitnessLevel, setFitnessLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Beginner');
  const [splitType, setSplitType] = useState('Push/Pull/Legs (6-Day)');

  const handleSave = async () => {
    try {
      const goalId = Date.now().toString();

      // 1. Save the Gym Goal
      await db.runAsync(
        `INSERT INTO gym_goal (goal_id, fitness_level, split_type) VALUES (?, ?, ?)`,
        [goalId, fitnessLevel, splitType]
      );

      // 2. Generate the 6-day rotation (Mocked exercises for the MVP slice)
      const rotationDays = [
        { label: 'Push A', exercises: ['Flat Bench Press', 'Incline DB Press', 'Machine Chest Fly', 'Seated DB Shoulder Press', 'Tricep Pushdowns'] },
        { label: 'Pull A', exercises: ['Barbell Row', 'Lat Pulldown', 'Seated Cable Row', 'Face Pulls', 'Barbell Curl'] },
        { label: 'Legs A', exercises: ['Barbell Back Squat', 'Leg Press', 'Walking Lunges', 'Leg Extension', 'Calf Raises'] },
        { label: 'Push B', exercises: ['Standing OHP', 'Incline Barbell Bench', 'Lateral Raises', 'Cable Chest Fly', 'Tricep Extension'] },
        { label: 'Pull B', exercises: ['Pull-ups', 'Single-Arm DB Row', 'Straight-Arm Pulldown', 'Rear Delt Fly', 'Hammer Curls'] },
        { label: 'Legs B', exercises: ['Romanian Deadlift', 'Bulgarian Split Squat', 'Lying Leg Curl', 'Hip Thrust', 'Calf Raises'] }
      ];

      for (let i = 0; i < rotationDays.length; i++) {
        const day = rotationDays[i];
        await db.runAsync(
          `INSERT INTO gym_rotation (goal_id, day_label, day_number, exercises_json, estimated_duration_min) VALUES (?, ?, ?, ?, ?)`,
          [goalId, day.label, i + 1, JSON.stringify(day.exercises), 45]
        );
      }

      router.replace('/');
    } catch (e) {
      console.error(e);
      if (Platform.OS === 'web') alert('Failed to save Gym goal');
      else Alert.alert('Error', 'Failed to save Gym goal');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ThemedText type="title" style={styles.header}>Configure Gym</ThemedText>
          <ThemedText type="default" style={styles.subtitle}>
            Your workout split dictates your rest days.
          </ThemedText>

          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="defaultSemibold" style={styles.label}>Split Type</ThemedText>
            <ThemedText style={styles.valueText}>{splitType}</ThemedText>
            <ThemedText type="small" style={{ color: Colors.light.textSecondary, marginTop: Spacing.one }}>
              Currently locked to the optimal 6-day split for BDNF maximization.
            </ThemedText>

            <ThemedText type="defaultSemibold" style={[styles.label, { marginTop: Spacing.four }]}>Fitness Level</ThemedText>
            <ThemedView style={styles.buttonGroup}>
              {['Beginner', 'Intermediate', 'Advanced'].map((level) => (
                <Pressable
                  key={level}
                  style={[
                    styles.selectableButton,
                    fitnessLevel === level && styles.selectedButton
                  ]}
                  onPress={() => setFitnessLevel(level as any)}
                >
                  <ThemedText style={[
                    styles.selectableButtonText,
                    fitnessLevel === level && styles.selectedButtonText
                  ]}>
                    {level}
                  </ThemedText>
                </Pressable>
              ))}
            </ThemedView>
          </ThemedView>

          <Pressable style={styles.saveButton} onPress={handleSave}>
            <ThemedText style={styles.saveButtonText}>Generate Rotation</ThemedText>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.four,
    gap: Spacing.four,
  },
  header: {
    fontSize: 32,
    fontWeight: '800',
    color: Colors.light.text,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    marginBottom: Spacing.two,
  },
  card: {
    padding: Spacing.four,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  label: {
    fontSize: 16,
  },
  valueText: {
    fontSize: 18,
    marginTop: Spacing.one,
  },
  buttonGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  selectableButton: {
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 100,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  selectedButton: {
    backgroundColor: Colors.light.text,
    borderColor: Colors.light.text,
  },
  selectableButtonText: {
    color: Colors.light.text,
  },
  selectedButtonText: {
    color: Colors.light.backgroundElement,
  },
  saveButton: {
    backgroundColor: Colors.light.text,
    padding: Spacing.four,
    borderRadius: Spacing.three,
    alignItems: 'center',
    marginTop: Spacing.two,
  },
  saveButtonText: {
    color: Colors.light.backgroundElement,
    fontWeight: '700',
    fontSize: 16,
  },
});
