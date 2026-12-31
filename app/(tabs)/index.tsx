import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBackground } from '@/components/ScreenBackground';
import { AssignDirectoriesModal } from '@/components/AssignDirectoriesModal';
import { DirectoryModal } from '@/components/DirectoryModal';
import { MiniPlayer } from '@/components/MiniPlayer';
import { SongRow } from '@/components/SongRow';
import { Theme } from '@/constants/theme';
import { pickLocalAudioFiles } from '@/services/fileService';
import { useLibraryStore } from '@/store/useLibraryStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import type { Song } from '@/types/music';

export default function LibraryScreen() {
  const { directories, songs, isReady, isLoading, bootstrap, addSongs, deleteSong } = useLibraryStore();
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const playSong = usePlayerStore((s) => s.playSong);
  const removeSongFromQueueIfMatches = usePlayerStore((s) => s.removeSongFromQueueIfMatches);
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [assigning, setAssigning] = useState<Song | null>(null);

  useFocusEffect(useCallback(() => { void bootstrap(); }, [bootstrap]));

  const addLocalSongs = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const picked = await pickLocalAudioFiles();
      if (picked.length) await addSongs(picked);
    } catch (error) {
      Alert.alert('Could not add songs', error instanceof Error ? error.message : 'Please try again.');
    } finally { setBusy(false); }
  };

  const showSongActions = (song: Song) => Alert.alert(song.title, 'Manage this song', [
    { text: 'Add to directories', onPress: () => setAssigning(song) },
    { text: 'Remove from library', style: 'destructive', onPress: () => Alert.alert('Remove song?', 'The imported copy will be deleted from this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => { removeSongFromQueueIfMatches(song.id); void deleteSong(song.id); } },
    ]) },
    { text: 'Cancel', style: 'cancel' },
  ]);

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={styles.safe}>
    <ScreenBackground />
      <FlatList
        data={songs}
        keyExtractor={(song) => song.id}
        contentContainerStyle={styles.content}
        ListHeaderComponent={<>
          <View style={styles.topline}>
            <View><Text style={styles.brand}>RAHI SANGEET</Text><Text style={styles.heading}>Your music</Text></View>
            <Pressable style={styles.addButton} onPress={() => void addLocalSongs()} disabled={busy}>
              {busy ? <ActivityIndicator color="#fff" /> : <Ionicons name="add" size={22} color="#fff" />}
              <Text style={styles.addText}>{busy ? 'Adding' : 'Add songs'}</Text>
            </Pressable>
          </View>
          <Text style={styles.subheading}>YOUR DIRECTORIES</Text>
          <View style={styles.directoryGrid}>
            {directories.map((dir) => <Pressable key={dir.id} style={[styles.directoryCard, { borderColor: `${dir.color}3A` }]} onPress={() => router.push({ pathname: '/directory/[id]', params: { id: dir.id } })}>
              <View style={[styles.dirIcon, { backgroundColor: `${dir.color}20` }]}><Ionicons name={dir.icon as keyof typeof Ionicons.glyphMap} size={21} color={dir.color} /></View>
              <Text style={styles.dirName}>{dir.name}</Text><Text style={styles.dirCount}>{dir.songCount} songs</Text>
            </Pressable>)}
            <Pressable style={[styles.directoryCard, styles.createCard]} onPress={() => setCreating(true)}>
              <View style={styles.createIcon}><Ionicons name="add" size={21} color={Theme.accent} /></View><Text style={styles.dirName}>New</Text><Text style={styles.dirCount}>Directory</Text>
            </Pressable>
          </View>
          <View style={styles.sectionHeader}><Text style={styles.subheading}>ALL SONGS</Text><Text style={styles.total}>{songs.length}</Text></View>
          {(!isReady || isLoading) ? <View style={styles.loading}><ActivityIndicator color={Theme.accent} /><Text style={styles.loadingText}>Preparing your offline library…</Text></View> : null}
          {isReady && !isLoading && !songs.length && <View style={styles.empty}><View style={styles.emptyIcon}><Ionicons name="musical-notes" size={27} color={Theme.accent} /></View><Text style={styles.emptyTitle}>Your library starts here</Text><Text style={styles.emptyBody}>Add audio files stored on this device. They’ll be copied into the app for offline playback.</Text><Pressable style={styles.emptyButton} onPress={() => void addLocalSongs()}><Text style={styles.emptyButtonText}>Choose audio files</Text></Pressable></View>}
        </>}
        renderItem={({ item }) => <SongRow song={item} isActive={item.id === currentSong?.id} isPlaying={item.id === currentSong?.id && isPlaying} onPress={() => void playSong(item, songs, 'All Songs')} onMorePress={() => showSongActions(item)} />}
        ListFooterComponent={<View style={{ height: 12 }} />}
        showsVerticalScrollIndicator={false}
      />
      <MiniPlayer />
      <DirectoryModal key={creating ? 'open' : 'closed'} visible={creating} onClose={() => setCreating(false)} onSave={async (input) => { await useLibraryStore.getState().createDirectory(input); }} />
      <AssignDirectoriesModal visible={!!assigning} song={assigning} onClose={() => setAssigning(null)} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" }, content: { paddingHorizontal: 18, paddingTop: 12, paddingBottom: 8 },
  topline: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 28 },
  brand: { color: Theme.accent, fontWeight: '800', letterSpacing: 2.2, fontSize: 10 }, heading: { color: Theme.text, fontSize: 29, fontWeight: '800', marginTop: 4 },
  addButton: { flexDirection: 'row', gap: 5, alignItems: 'center', backgroundColor: Theme.accent, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, minWidth: 106, justifyContent: 'center' }, addText: { color: '#fff', fontWeight: '700', fontSize: 13 },
  subheading: { color: Theme.textSecondary, fontWeight: '700', fontSize: 11, letterSpacing: 1.2, marginBottom: 12 },
  directoryGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 27 }, directoryCard: { width: '31.4%', minHeight: 116, backgroundColor: Theme.surface, borderWidth: 1, borderRadius: 16, padding: 12 },
  dirIcon: { width: 36, height: 36, borderRadius: 11, alignItems: 'center', justifyContent: 'center', marginBottom: 10 }, dirName: { color: Theme.text, fontSize: 13, fontWeight: '700' }, dirCount: { color: Theme.textMuted, fontSize: 11, marginTop: 3 },
  createCard: { borderStyle: 'dashed', alignItems: 'flex-start', justifyContent: 'center' }, createIcon: { width: 36, height: 36, borderRadius: 11, backgroundColor: Theme.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 10 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, total: { color: Theme.textMuted, fontSize: 12, marginBottom: 12 },
  empty: { alignItems: 'center', backgroundColor: Theme.surface, borderWidth: 1, borderColor: Theme.border, borderRadius: 20, padding: 22, marginTop: 3 }, emptyIcon: { width: 56, height: 56, borderRadius: 18, backgroundColor: Theme.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }, emptyTitle: { color: Theme.text, fontSize: 17, fontWeight: '700' }, emptyBody: { color: Theme.textSecondary, fontSize: 13, lineHeight: 19, textAlign: 'center', marginTop: 7, marginBottom: 17 }, emptyButton: { backgroundColor: Theme.surfaceElevated, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 11 }, emptyButtonText: { color: Theme.text, fontSize: 13, fontWeight: '700' },
  loading: { alignItems: 'center', justifyContent: 'center', gap: 10, paddingVertical: 28, backgroundColor: Theme.surface, borderRadius: 16, borderWidth: 1, borderColor: Theme.border }, loadingText: { color: Theme.textSecondary, fontSize: 13 },
});
