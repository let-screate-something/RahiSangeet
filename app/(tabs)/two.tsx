import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBackground } from '@/components/ScreenBackground';
import { DirectoryModal } from '@/components/DirectoryModal';
import { MiniPlayer } from '@/components/MiniPlayer';
import { Theme } from '@/constants/theme';
import { useLibraryStore } from '@/store/useLibraryStore';

export default function DirectoriesScreen() {
  const directories = useLibraryStore((s) => s.directories);
  const bootstrap = useLibraryStore((s) => s.bootstrap);
  const [creating, setCreating] = useState(false);
  useFocusEffect(useCallback(() => { void bootstrap(); }, [bootstrap]));
  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
    <ScreenBackground />
    <FlatList data={directories} keyExtractor={(item) => item.id} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
      ListHeaderComponent={<View style={styles.header}><Text style={styles.eyebrow}>YOUR COLLECTION</Text><View style={styles.titleRow}><Text style={styles.title}>Directories</Text><Pressable onPress={() => setCreating(true)} style={styles.add}><Ionicons name="add" size={21} color="#fff" /></Pressable></View><Text style={styles.subtitle}>Keep the right sounds close to every moment.</Text></View>}
      renderItem={({ item }) => <Pressable onPress={() => router.push({ pathname: '/directory/[id]', params: { id: item.id } })} style={({ pressed }) => [styles.card, pressed && { opacity: 0.8 }]}>
        <View style={[styles.icon, { backgroundColor: `${item.color}20` }]}><Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={23} color={item.color} /></View>
        <View style={styles.meta}><Text style={styles.name}>{item.name}</Text><Text style={styles.count}>{item.songCount} {item.songCount === 1 ? 'song' : 'songs'}</Text></View>
        <Ionicons name="chevron-forward" size={19} color={Theme.textMuted} />
      </Pressable>}
      ListFooterComponent={<Pressable style={styles.create} onPress={() => setCreating(true)}><Ionicons name="add-circle-outline" size={20} color={Theme.accent} /><Text style={styles.createText}>Create a directory</Text></Pressable>}
    />
    <MiniPlayer />
    <DirectoryModal key={creating ? 'open' : 'closed'} visible={creating} onClose={() => setCreating(false)} onSave={async (input) => { await useLibraryStore.getState().createDirectory(input); }} />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" }, content: { padding: 18, paddingTop: 20 },
  header: { marginBottom: 20 }, eyebrow: { color: Theme.accent, fontSize: 10, letterSpacing: 2, fontWeight: '800' }, titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 5 }, title: { color: Theme.text, fontSize: 29, fontWeight: '800' }, subtitle: { color: Theme.textSecondary, fontSize: 14, marginTop: 7 },
  add: { width: 40, height: 40, backgroundColor: Theme.accent, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, card: { backgroundColor: Theme.surface, borderRadius: 17, borderWidth: 1, borderColor: Theme.border, padding: 13, flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 9 }, icon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, meta: { flex: 1 }, name: { color: Theme.text, fontSize: 15, fontWeight: '700' }, count: { color: Theme.textMuted, fontSize: 12, marginTop: 4 },
  create: { flexDirection: 'row', gap: 8, justifyContent: 'center', alignItems: 'center', padding: 15, borderColor: Theme.border, borderStyle: 'dashed', borderWidth: 1, borderRadius: 15, marginTop: 4 }, createText: { color: Theme.textSecondary, fontWeight: '600' },
});
