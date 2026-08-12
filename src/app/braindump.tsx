import { useState, useCallback } from 'react';
import { StyleSheet, TextInput, Pressable, ScrollView, View, Platform, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useSQLiteContext } from 'expo-sqlite';
import { useFocusEffect, router } from 'expo-router';

import { ThemedView } from '@/components/themed-view';
import { ThemedText } from '@/components/themed-text';
import { Colors, Spacing } from '@/constants/theme';

type DumpItem = {
  id: number;
  content: string;
  created_at: string;
};

export default function BrainDumpScreen() {
  const db = useSQLiteContext();
  const [items, setItems] = useState<DumpItem[]>([]);
  const [inputText, setInputText] = useState('');

  const loadItems = async () => {
    try {
      const rows = await db.getAllAsync<DumpItem>('SELECT * FROM brain_dump ORDER BY id DESC');
      setItems(rows);
    } catch (e) {
      console.error(e);
    }
  };

  useFocusEffect(
    useCallback(() => {
      loadItems();
    }, [])
  );

  const handleAdd = async () => {
    if (!inputText.trim()) return;
    try {
      await db.runAsync('INSERT INTO brain_dump (content, created_at) VALUES (?, ?)', [
        inputText.trim(),
        new Date().toISOString()
      ]);
      setInputText('');
      loadItems();
    } catch (e) {
      console.error(e);
    }
  };

  const handleWipe = async () => {
    if (Platform.OS === 'web') {
      if (window.confirm("Wipe all brain dump items?")) {
        await executeWipe();
      }
    } else {
      Alert.alert(
        "Wipe Brain Dump",
        "Clear all your distracting thoughts?",
        [
          { text: "Cancel", style: "cancel" },
          { text: "Wipe", style: "destructive", onPress: executeWipe }
        ]
      );
    }
  };

  const executeWipe = async () => {
    try {
      await db.runAsync('DELETE FROM brain_dump');
      loadItems();
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteItem = async (id: number) => {
    try {
      await db.runAsync('DELETE FROM brain_dump WHERE id = ?', [id]);
      loadItems();
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView edges={['top']} style={styles.safeArea}>
        <View style={styles.headerBar}>
          <Pressable onPress={() => router.back()} style={styles.backButton}>
            <ThemedText style={styles.backButtonText}>← Back</ThemedText>
          </Pressable>
          <ThemedText type="defaultSemibold" style={styles.headerTitle}>Brain Dump</ThemedText>
          {items.length > 0 ? (
            <Pressable onPress={handleWipe} style={styles.wipeButton}>
              <ThemedText style={styles.wipeButtonText}>Wipe</ThemedText>
            </Pressable>
          ) : (
            <View style={{ width: 50 }} /> // Spacer
          )}
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent}>
          <ThemedText style={styles.subtitle}>
            Get it out of your head. This list auto-wipes every Sunday.
          </ThemedText>

          <View style={styles.inputContainer}>
            <TextInput
              style={styles.input}
              placeholder="I need to remember to..."
              placeholderTextColor={Colors.light.textSecondary}
              value={inputText}
              onChangeText={setInputText}
              onSubmitEditing={handleAdd}
              returnKeyType="done"
            />
            <Pressable style={styles.addButton} onPress={handleAdd}>
              <ThemedText style={styles.addButtonText}>+</ThemedText>
            </Pressable>
          </View>

          {items.map(item => (
            <ThemedView key={item.id} type="backgroundElement" style={styles.itemCard}>
              <ThemedText style={styles.itemText}>{item.content}</ThemedText>
              <Pressable onPress={() => handleDeleteItem(item.id)} style={styles.deleteButton}>
                <ThemedText style={styles.deleteText}>×</ThemedText>
              </Pressable>
            </ThemedView>
          ))}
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
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
    paddingVertical: Spacing.three,
    borderBottomWidth: 1,
    borderBottomColor: Colors.light.border,
  },
  backButton: {
    paddingVertical: Spacing.one,
  },
  backButtonText: {
    color: Colors.light.textSecondary,
    fontSize: 16,
  },
  headerTitle: {
    fontSize: 18,
  },
  wipeButton: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.one,
    borderRadius: 100,
  },
  wipeButtonText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 14,
  },
  scrollContent: {
    padding: Spacing.four,
    paddingBottom: Spacing.six,
  },
  subtitle: {
    color: Colors.light.textSecondary,
    marginBottom: Spacing.four,
  },
  inputContainer: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginBottom: Spacing.six,
  },
  input: {
    flex: 1,
    backgroundColor: Colors.light.backgroundElement,
    borderWidth: 1,
    borderColor: Colors.light.border,
    borderRadius: Spacing.three,
    padding: Spacing.three,
    color: Colors.light.text,
    fontSize: 16,
  },
  addButton: {
    backgroundColor: Colors.light.text,
    width: 50,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    color: Colors.light.backgroundElement,
    fontSize: 24,
    fontWeight: '600',
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    borderRadius: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderColor: Colors.light.border,
  },
  itemText: {
    flex: 1,
    fontSize: 16,
    color: Colors.light.text,
  },
  deleteButton: {
    padding: Spacing.two,
  },
  deleteText: {
    fontSize: 24,
    color: Colors.light.textSecondary,
    lineHeight: 24,
  },
});
