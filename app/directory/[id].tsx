import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBackground } from '@/components/ScreenBackground';
import { AssignDirectoriesModal } from '@/components/AssignDirectoriesModal';
import { MiniPlayer } from '@/components/MiniPlayer';
import { SongRow } from '@/components/SongRow';
import { Theme } from '@/constants/theme';
import { pickLocalAudioFiles } from '@/services/fileService';
import { useLibraryStore } from '@/store/useLibraryStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { Song } from '@/types/music';

export default function DirectoryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const directories = useLibraryStore((s) => s.directories);
  const bootstrap = useLibraryStore((s) => s.bootstrap);
  const getSongsInDirectory = useLibraryStore((s) => s.getSongsInDirectory);
  const addSongs = useLibraryStore((s) => s.addSongs);
  const removeSongFromDirectory = useLibraryStore((s) => s.removeSongFromDirectory);
  const [songs, setSongs] = useState<Song[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [assigning, setAssigning] = useState<Song | null>(null);
  const directory = useMemo(() => directories.find((entry) => entry.id === id), [directories, id]);
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playSong = usePlayerStore((s) => s.playSong);
  const refreshSongs = useCallback(async () => { if (!id) return; setLoading(true); try { setSongs(await getSongsInDirectory(id)); } finally { setLoading(false); } }, [getSongsInDirectory, id]);
  useFocusEffect(useCallback(() => { void (async () => { await bootstrap(); await refreshSongs(); })(); }, [bootstrap, refreshSongs]));

  const importToDirectory = async () => {
    if (busy || !id) return;
    setBusy(true);
    try { const picked = await pickLocalAudioFiles(); if (picked.length) { const added = await addSongs(picked, [id]); setSongs((prior) => [...added, ...prior]); } }
    catch (error) { Alert.alert('Could not add songs', error instanceof Error ? error.message : 'Please try again.'); }
    finally { setBusy(false); }
  };
  const confirmRemove = (song: Song) => Alert.alert('Remove from directory?', `“${song.title}” will stay in your library.`, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: () => { if (!id) return; void removeSongFromDirectory(id, song.id).then(() => setSongs((prior) => prior.filter((item) => item.id !== song.id))); } },
  ]);

  return <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
    <ScreenBackground />
    <FlatList data={songs} keyExtractor={(song) => song.id} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}
      ListHeaderComponent={<>
        <Pressable style={styles.back} onPress={() => router.back()}><Ionicons name="arrow-back" size={21} color={Theme.text} /><Text style={styles.backText}>Directories</Text></Pressable>
        <View style={[styles.hero, { borderColor: `${directory?.color ?? Theme.accent}55` }]}>
          <View style={[styles.heroIcon, { backgroundColor: `${directory?.color ?? Theme.accent}20` }]}><Ionicons name={(directory?.icon ?? 'musical-notes') as keyof typeof Ionicons.glyphMap} size={27} color={directory?.color ?? Theme.accent} /></View>
          <Text style={styles.title}>{directory?.name ?? 'Directory'}</Text><Text style={styles.subtitle}>{songs.length} {songs.length === 1 ? 'song' : 'songs'}</Text>
          <Pressable style={styles.add} onPress={() => void importToDirectory()} disabled={busy}>{busy ? <ActivityIndicator color="#fff" /> : <><Ionicons name="add" size={19} color="#fff" /><Text style={styles.addText}>Add songs</Text></>}</Pressable>
        </View>
        <Text style={styles.section}>TRACKS</Text>
        {songs.length === 0 && <View style={styles.empty}>{loading ? <ActivityIndicator color={Theme.accent} /> : <><Ionicons name="albums-outline" size={25} color={Theme.textMuted} /><Text style={styles.emptyText}>No songs here yet. Add local audio files to get started.</Text></>}</View>}
      </>}
      renderItem={({ item }) => <SongRow song={item} isActive={item.id === currentSong?.id} isPlaying={item.id === currentSong?.id && isPlaying} accentColor={directory?.color} onPress={() => void playSong(item, songs, directory?.name ?? 'Directory')} onMorePress={() => Alert.alert(item.title, 'Directory options', [
        { text: 'Choose directories', onPress: () => setAssigning(item) }, { text: 'Remove from this directory', style: 'destructive', onPress: () => confirmRemove(item) }, { text: 'Cancel', style: 'cancel' },
      ])} />}
    />
    <MiniPlayer />
    <AssignDirectoriesModal visible={!!assigning} song={assigning} onClose={() => setAssigning(null)} onSaved={() => void refreshSongs()} />
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" }, content: { padding: 18, paddingTop: 12 }, back: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 17 }, backText: { color: Theme.textSecondary, fontSize: 13, fontWeight: '600' },
  hero: { backgroundColor: Theme.surface, borderWidth: 1, borderRadius: 22, alignItems: 'center', padding: 22, marginBottom: 25 }, heroIcon: { width: 58, height: 58, borderRadius: 19, justifyContent: 'center', alignItems: 'center', marginBottom: 11 }, title: { color: Theme.text, fontSize: 25, fontWeight: '800' }, subtitle: { color: Theme.textSecondary, fontSize: 13, marginTop: 5 }, add: { marginTop: 17, minHeight: 42, flexDirection: 'row', gap: 5, alignItems: 'center', justifyContent: 'center', backgroundColor: Theme.accent, borderRadius: 13, paddingHorizontal: 16 }, addText: { color: '#fff', fontSize: 13, fontWeight: '700' },
  section: { color: Theme.textSecondary, fontSize: 11, fontWeight: '700', letterSpacing: 1.2, marginBottom: 12 }, empty: { borderRadius: 16, backgroundColor: Theme.surface, alignItems: 'center', padding: 21, gap: 8 }, emptyText: { textAlign: 'center', color: Theme.textMuted, fontSize: 13, lineHeight: 19 },
});
