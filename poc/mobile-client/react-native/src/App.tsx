import { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import ActionCard from './components/ActionCard';
import { FAKE_ACTIONS } from './data';
import { Action } from './types';

export default function App() {
  const [actions, setActions] = useState<Action[]>(FAKE_ACTIONS);

  const startAction = (id: string) =>
    setActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'running' } : a)),
    );

  const stopAction = (id: string) =>
    setActions((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'stopped' } : a)),
    );

  const runningCount = actions.filter((a) => a.status === 'running').length;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Actions</Text>
          <Text style={styles.subtitle}>
            {runningCount} of {actions.length} running
          </Text>
        </View>

        <FlatList
          data={actions}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <ActionCard action={item} onStart={startAction} onStop={stopAction} />
          )}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          contentContainerStyle={styles.list}
        />

        <StatusBar style="dark" />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F9FAFB' },
  header: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 8 },
  title: { fontSize: 28, fontWeight: '700', color: '#111827' },
  subtitle: { fontSize: 14, color: '#6B7280', marginTop: 2 },
  list: { padding: 16 },
  separator: { height: 12 },
});
