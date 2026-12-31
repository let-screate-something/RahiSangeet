import { Ionicons } from '@expo/vector-icons';
import Slider from '@react-native-community/slider';
import { router } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ScreenBackground } from '@/components/ScreenBackground';
import { formatDuration, Theme } from '@/constants/theme';
import { usePlayerStore } from '@/store/usePlayerStore';

export default function PlayerScreen() {
  const song = usePlayerStore((s) => s.currentSong);
  const playing = usePlayerStore((s) => s.isPlaying);
  const buffering = usePlayerStore((s) => s.isBuffering);
  const position = usePlayerStore((s) => s.position);
  const duration = usePlayerStore((s) => s.duration);
  const toggle = usePlayerStore((s) => s.togglePlayPause);
  const next = usePlayerStore((s) => s.playNext);
  const previous = usePlayerStore((s) => s.playPrevious);
  const seek = usePlayerStore((s) => s.seekTo);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const repeat = usePlayerStore((s) => s.repeatMode);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeatMode);

  if (!song) return <SafeAreaView style={styles.safe}><ScreenBackground /><Pressable style={styles.back} onPress={() => router.back()}><Ionicons name="chevron-down" size={25} color={Theme.text} /></Pressable><View style={styles.blank}><Ionicons name="musical-notes-outline" size={45} color={Theme.textMuted} /><Text style={styles.blankText}>Choose a song to start listening</Text></View></SafeAreaView>;
  return <SafeAreaView style={styles.safe}>
    <ScreenBackground />
    <Pressable style={styles.back} onPress={() => router.back()}><Ionicons name="chevron-down" size={25} color={Theme.text} /></Pressable>
    <View style={styles.body}>
      <View style={styles.art}><View style={styles.artInner}><Ionicons name="musical-notes" size={56} color={Theme.accent} /></View></View>
      <Text style={styles.now}>NOW PLAYING</Text>
      <Text style={styles.title} numberOfLines={2}>{song.title}</Text><Text style={styles.artist} numberOfLines={1}>{song.artist}</Text>
      <Slider style={styles.slider} minimumValue={0} maximumValue={Math.max(duration, 1)} value={position} onSlidingComplete={(value) => void seek(value)} minimumTrackTintColor={Theme.accent} maximumTrackTintColor={Theme.border} thumbTintColor={Theme.accent} />
      <View style={styles.times}><Text style={styles.time}>{formatDuration(position)}</Text><Text style={styles.time}>{formatDuration(duration)}</Text></View>
      <View style={styles.controls}>
        <Pressable onPress={toggleShuffle} style={styles.small}><Ionicons name="shuffle" size={22} color={shuffle ? Theme.accent : Theme.textMuted} /></Pressable>
        <Pressable onPress={() => void previous()} style={styles.skip}><Ionicons name="play-skip-back" size={27} color={Theme.text} /></Pressable>
        <Pressable onPress={toggle} style={styles.play}>{buffering ? <ActivityIndicator color="#fff" size="small" /> : <Ionicons name={playing ? 'pause' : 'play'} size={29} color="#fff" />}</Pressable>
        <Pressable onPress={() => void next(false)} style={styles.skip}><Ionicons name="play-skip-forward" size={27} color={Theme.text} /></Pressable>
        <Pressable onPress={cycleRepeat} style={styles.small}><Ionicons name={repeat === 'one' ? 'repeat' : 'repeat'} size={22} color={repeat === 'off' ? Theme.textMuted : Theme.accent} />{repeat === 'one' && <Text style={styles.one}>1</Text>}</Pressable>
      </View>
      <View style={styles.queue}><Ionicons name="list" size={18} color={Theme.textSecondary} /><Text style={styles.queueText}>{usePlayerStore.getState().queueTitle}</Text></View>
    </View>
  </SafeAreaView>;
}
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "transparent" }, back: { padding: 16 }, body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, paddingBottom: 35 },
  art: { width: '100%', aspectRatio: 1, maxWidth: 330, maxHeight: 330, backgroundColor: Theme.surface, borderRadius: 32, padding: 17, marginBottom: 36 }, artInner: { flex: 1, borderRadius: 23, backgroundColor: Theme.accentSoft, alignItems: 'center', justifyContent: 'center' },
  now: { color: Theme.accent, fontSize: 10, fontWeight: '800', letterSpacing: 2 }, title: { color: Theme.text, fontSize: 23, lineHeight: 29, fontWeight: '800', textAlign: 'center', marginTop: 9 }, artist: { color: Theme.textSecondary, fontSize: 15, marginTop: 5 },
  slider: { width: '100%', height: 34, marginTop: 24 }, times: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', marginTop: -4 }, time: { color: Theme.textMuted, fontSize: 11, fontVariant: ['tabular-nums'] }, controls: { width: '100%', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 18 }, small: { width: 35, height: 48, alignItems: 'center', justifyContent: 'center', position: 'relative' }, skip: { width: 42, height: 48, alignItems: 'center', justifyContent: 'center' }, play: { width: 68, height: 68, borderRadius: 24, backgroundColor: Theme.accent, alignItems: 'center', justifyContent: 'center' }, one: { position: 'absolute', color: Theme.accent, fontSize: 9, fontWeight: '800', top: 27 }, queue: { marginTop: 27, flexDirection: 'row', alignItems: 'center', gap: 8 }, queueText: { color: Theme.textSecondary, fontSize: 12, fontWeight: '600' }, blank: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }, blankText: { color: Theme.textSecondary, fontSize: 14 },
});
