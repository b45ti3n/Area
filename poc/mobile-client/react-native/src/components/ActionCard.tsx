import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Action } from '../types';

type Props = {
  action: Action;
  onStart: (id: string) => void;
  onStop: (id: string) => void;
};

export default function ActionCard({ action, onStart, onStop }: Props) {
  const running = action.status === 'running';

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.service}>{action.service}</Text>
        <View style={[styles.badge, running ? styles.badgeRunning : styles.badgeStopped]}>
          <View style={[styles.dot, running ? styles.dotRunning : styles.dotStopped]} />
          <Text style={[styles.badgeText, running ? styles.textRunning : styles.textStopped]}>
            {running ? 'Running' : 'Stopped'}
          </Text>
        </View>
      </View>

      <Text style={styles.name}>{action.name}</Text>
      <Text style={styles.description}>{action.description}</Text>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${running ? 'Stop' : 'Start'} ${action.name}`}
          onPress={() => (running ? onStop(action.id) : onStart(action.id))}
          style={({ pressed }) => [
            styles.button,
            running ? styles.buttonStop : styles.buttonStart,
            pressed && styles.buttonPressed,
          ]}
        >
          <Text style={styles.buttonText}>{running ? 'Stop' : 'Start'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  service: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  badgeRunning: { backgroundColor: '#DCFCE7' },
  badgeStopped: { backgroundColor: '#F3F4F6' },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 6 },
  dotRunning: { backgroundColor: '#16A34A' },
  dotStopped: { backgroundColor: '#9CA3AF' },
  badgeText: { fontSize: 12, fontWeight: '600' },
  textRunning: { color: '#15803D' },
  textStopped: { color: '#4B5563' },
  name: { fontSize: 16, fontWeight: '600', color: '#111827', marginBottom: 4 },
  description: { fontSize: 14, color: '#4B5563', marginBottom: 12 },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  button: {
    paddingHorizontal: 18,
    paddingVertical: 8,
    borderRadius: 8,
    minWidth: 76,
    alignItems: 'center',
  },
  buttonStart: { backgroundColor: '#2563EB' },
  buttonStop: { backgroundColor: '#DC2626' },
  buttonPressed: { opacity: 0.75 },
  buttonText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});
