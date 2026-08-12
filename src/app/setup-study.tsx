import { useState } from 'react';
import { StyleSheet, TextInput, ScrollView, Pressable, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { router } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing } from '@/constants/theme';

export default function SetupStudyScreen() {
  const db = useSQLiteContext();
  
  const [goalName, setGoalName] = useState('');
  const [totalDays, setTotalDays] = useState('60');
  
  // We need exactly 7 days for the progressive fill requirement
  const [tasks, setTasks] = useState(
    Array.from({ length: 7 }, () => ({ title: '', description: '' }))
  );

  const updateTask = (index: number, field: 'title' | 'description', value: string) => {
    const newTasks = [...tasks];
    newTasks[index] = { ...newTasks[index], [field]: value };
    setTasks(newTasks);
  };

  const handleSave = async () => {
    if (!goalName.trim()) {
      if (Platform.OS === 'web') alert('Goal Name is required');
      else Alert.alert('Missing Info', 'Please enter a goal name.');
      return;
    }

    const daysCount = parseInt(totalDays, 10);
    if (isNaN(daysCount) || daysCount < 7) {
      if (Platform.OS === 'web') alert('Total days must be at least 7');
      else Alert.alert('Invalid Days', 'Total days must be at least 7.');
      return;
    }

    // Validate that at least the first 7 days have a title
    const missingTitles = tasks.some(t => !t.title.trim());
    if (missingTitles) {
      if (Platform.OS === 'web') alert('Please fill in the title for all 7 initial days.');
      else Alert.alert('Progressive Fill', 'Please fill in the title for all 7 initial days.');
      return;
    }

    try {
      const goalId = Date.now().toString(); // simple UUID for MVP

      // Insert Study Goal
      await db.runAsync(
        `INSERT INTO study_goal (goal_id, goal_name, total_days, start_date, priority) VALUES (?, ?, ?, ?, ?)`,
        [goalId, goalName, daysCount, new Date().toISOString(), 1]
      );

      // Insert the 7 filled days
      for (let i = 0; i < 7; i++) {
        await db.runAsync(
          `INSERT INTO study_schedule (goal_id, day_index, task_title, task_description, status) VALUES (?, ?, ?, ?, ?)`,
          [goalId, i + 1, tasks[i].title, tasks[i].description, 'pending']
        );
      }

      // Insert the remaining unfilled days
      for (let i = 7; i < daysCount; i++) {
        await db.runAsync(
          `INSERT INTO study_schedule (goal_id, day_index, task_title, task_description, status) VALUES (?, ?, ?, ?, ?)`,
          [goalId, i + 1, '', '', 'unfilled']
        );
      }

      // Navigate back home
      router.replace('/');
      
    } catch (error) {
      console.error('Error saving study goal:', error);
      if (Platform.OS === 'web') alert('Failed to save goal.');
      else Alert.alert('Error', 'Failed to save goal.');
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ThemedText type="title" style={styles.header}>New Study Goal</ThemedText>
          <ThemedText type="default" style={styles.subtitle}>
            Progressive Fill: Just plan your first 7 days to get started.
          </ThemedText>

          <ThemedView type="backgroundElement" style={styles.card}>
            <ThemedText type="defaultSemibold">Goal Name</ThemedText>
            <TextInput
              style={styles.input}
              placeholder="e.g., Master React Native"
              placeholderTextColor={Colors.light.textSecondary}
              value={goalName}
              onChangeText={setGoalName}
              maxLength={40}
            />

            <ThemedText type="defaultSemibold" style={styles.labelSpacing}>Total Days</ThemedText>
            <TextInput
              style={styles.input}
              keyboardType="number-pad"
              value={totalDays}
              onChangeText={setTotalDays}
            />
          </ThemedView>

          <ThemedText type="defaultSemibold" style={styles.sectionHeader}>First 7 Days</ThemedText>

          {tasks.map((task, index) => (
            <ThemedView key={index} type="backgroundElement" style={styles.taskCard}>
              <ThemedText type="defaultSemibold">Day {index + 1}</ThemedText>
              <TextInput
                style={styles.input}
                placeholder="Task Title (max 40 chars)"
                placeholderTextColor={Colors.light.textSecondary}
                value={task.title}
                onChangeText={(text) => updateTask(index, 'title', text)}
                maxLength={40}
              />
              <TextInput
                style={styles.input}
                placeholder="Description (Optional)"
                placeholderTextColor={Colors.light.textSecondary}
                value={task.description}
                onChangeText={(text) => updateTask(index, 'description', text)}
                maxLength={150}
              />
            </ThemedView>
          ))}

          <Pressable style={styles.saveButton} onPress={handleSave}>
            <ThemedText style={styles.saveButtonText}>Save Goal & Start</ThemedText>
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
    paddingBottom: Spacing.six,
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
  taskCard: {
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    borderColor: Colors.light.border,
    gap: Spacing.two,
  },
  input: {
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.two,
    padding: Spacing.three,
    marginTop: Spacing.two,
    color: Colors.light.text,
    backgroundColor: Colors.light.background,
  },
  labelSpacing: {
    marginTop: Spacing.four,
  },
  sectionHeader: {
    marginTop: Spacing.two,
    fontSize: 20,
  },
  saveButton: {
    backgroundColor: Colors.light.text,
    padding: Spacing.four,
    borderRadius: Spacing.three,
    alignItems: 'center',
    marginTop: Spacing.four,
  },
  saveButtonText: {
    color: Colors.light.backgroundElement,
    fontWeight: '700',
    fontSize: 16,
  },
});
