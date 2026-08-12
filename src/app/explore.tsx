import { useState, useCallback } from 'react';
import { StyleSheet, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing } from '@/constants/theme';

type HistoryEvent = {
  id: string;
  event_type: string;
  timestamp: string;
  context_name: string;
};

type GroupedEvents = {
  [date: string]: HistoryEvent[];
};

export default function HistoryScreen() {
  const db = useSQLiteContext();
  const [events, setEvents] = useState<GroupedEvents>({});

  const loadHistory = async () => {
    try {
      const rows = await db.getAllAsync<HistoryEvent>(`
        SELECT 
          e.id, 
          e.event_type, 
          e.timestamp,
          COALESCE(sg.goal_name, gg.split_type, e.goal_id) as context_name
        FROM events e
        LEFT JOIN study_goal sg ON e.goal_id = sg.goal_id
        LEFT JOIN gym_goal gg ON e.goal_id = gg.goal_id
        ORDER BY e.timestamp DESC
      `);

      // Group by Date
      const grouped: GroupedEvents = {};
      rows.forEach(row => {
        // We know timestamp is ISO string e.g. "2026-08-09T14:30:00Z"
        const dateStr = row.timestamp.split('T')[0];
        if (!grouped[dateStr]) grouped[dateStr] = [];
        grouped[dateStr].push(row);
      });

      setEvents(grouped);
    } catch (e) {
      console.error('Failed to load history:', e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadHistory();
    }, [])
  );

  const getEventText = (event: HistoryEvent) => {
    switch (event.event_type) {
      case 'COMPLETED_STUDY':
        return `Completed Study: \${event.context_name}`;
      case 'COMPLETED_GYM':
        return `Logged Workout: \${event.context_name}`;
      case 'EARNED_FREEZE_TOKEN':
        return `Earned Freeze Token (5-Day Streak!)`;
      case 'REST_DAY_EARNED':
        return `Claimed Rest Day`;
      default:
        return event.event_type;
    }
  };

  const getEventColor = (type: string) => {
    if (type === 'COMPLETED_STUDY') return Colors.light.text;
    if (type === 'COMPLETED_GYM') return '#EAB308'; // Amber
    if (type.includes('FREEZE')) return '#3B82F6'; // Blue
    if (type.includes('REST')) return '#10B981'; // Green
    return Colors.light.textSecondary;
  };

  const sortedDates = Object.keys(events).sort((a, b) => b.localeCompare(a));

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          
          <ThemedText type="title" style={styles.header}>Past Proof</ThemedText>
          <ThemedText style={styles.subtitle}>
            Your immutable log of undeniable evidence. When you feel like an imposter, look here.
          </ThemedText>

          {sortedDates.length === 0 ? (
            <ThemedView style={styles.emptyState}>
              <ThemedText style={styles.emptyText}>Your history is completely blank.</ThemedText>
              <ThemedText style={styles.emptyText}>Go log your first win.</ThemedText>
            </ThemedView>
          ) : (
            sortedDates.map(date => (
              <View key={date} style={styles.dateGroup}>
                <ThemedView type="backgroundElement" style={styles.dateHeader}>
                  <ThemedText type="defaultSemibold" style={styles.dateHeaderText}>
                    {new Date(date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                  </ThemedText>
                </ThemedView>

                {events[date].map(event => (
                  <View key={event.id} style={styles.eventRow}>
                    <View style={[styles.timelineDot, { backgroundColor: getEventColor(event.event_type) }]} />
                    <View style={styles.eventContent}>
                      <ThemedText style={styles.eventText}>
                        {getEventText(event)}
                      </ThemedText>
                      <ThemedText style={styles.timeText}>
                        {new Date(event.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </ThemedText>
                    </View>
                  </View>
                ))}
              </View>
            ))
          )}

        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.light.background,
  },
  safeArea: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  header: {
    fontSize: 40,
    fontWeight: '800',
    color: Colors.light.text,
    letterSpacing: -1,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    fontSize: 16,
    lineHeight: 24,
    marginTop: Spacing.two,
    marginBottom: Spacing.six,
  },
  emptyState: {
    marginTop: Spacing.six,
    padding: Spacing.six,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.three,
    borderStyle: 'dashed',
  },
  emptyText: {
    color: Colors.light.textSecondary,
    fontSize: 16,
    textAlign: 'center',
  },
  dateGroup: {
    marginBottom: Spacing.six,
  },
  dateHeader: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
    alignSelf: 'flex-start',
    marginBottom: Spacing.three,
  },
  dateHeaderText: {
    color: Colors.light.text,
    fontSize: 14,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: Spacing.four,
    paddingLeft: Spacing.two,
  },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 6,
    marginRight: Spacing.three,
  },
  eventContent: {
    flex: 1,
  },
  eventText: {
    fontSize: 18,
    color: Colors.light.text,
    fontWeight: '500',
  },
  timeText: {
    fontSize: 14,
    color: Colors.light.textSecondary,
    marginTop: 2,
  },
});
