import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/theme';

export default function NotFoundScreen() {
  return <>
    <Stack.Screen options={{ title: 'Not found' }} />
    <View style={styles.container}>
      <Text style={styles.title}>Page not found</Text>
      <Link href="/" style={styles.link}><Text style={styles.linkText}>Back to your library</Text></Link>
    </View>
  </>;
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 20, backgroundColor: Theme.bg },
  title: { color: Theme.text, fontSize: 20, fontWeight: 'bold' },
  link: { marginTop: 15, paddingVertical: 15 },
  linkText: { color: Theme.accent, fontSize: 14 },
});
