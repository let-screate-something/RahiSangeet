import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Theme } from '@/constants/theme';
import { usePlayerStore } from '@/store/usePlayerStore';

export function MiniPlayer() {
  const currentSong = usePlayerStore((s) => s.currentSong);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const position = usePlayerStore((s) => s.position);
  const duration = usePlayerStore((s) => s.duration);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const playNext = usePlayerStore((s) => s.playNext);

  if (!currentSong) return null;

  const progress = duration > 0 ? Math.min(1, Math.max(0, position / duration)) : 0;

  return (
    <Pressable
      style={styles.container}
      onPress={() => router.push('/player')}
      accessibilityRole="button"
      accessibilityLabel={`Now playing ${currentSong.title}`}
    >
      <View style={styles.progressTrack}>
        <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
      </View>

      <View style={styles.row}>
        <View style={styles.artwork}>
          <Ionicons name="musical-notes" size={20} color={Theme.text} />
        </View>

        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>
            {currentSong.title}
          </Text>
          <Text style={styles.artist} numberOfLines={1}>
            {currentSong.artist}
          </Text>
        </View>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            togglePlayPause();
          }}
          hitSlop={10}
          style={styles.iconBtn}
          accessibilityLabel={isPlaying ? 'Pause' : 'Play'}
        >
          {isBuffering ? (
            <ActivityIndicator size="small" color={Theme.text} />
          ) : (
            <Ionicons
              name={isPlaying ? 'pause' : 'play'}
              size={22}
              color={Theme.text}
            />
          )}
        </Pressable>

        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            void playNext(false);
          }}
          hitSlop={10}
          style={styles.iconBtn}
          accessibilityLabel="Next track"
        >
          <Ionicons name="play-skip-forward" size={20} color={Theme.textSecondary} />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 12,
    marginBottom: 8,
    backgroundColor: Theme.surfaceElevated,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Theme.border,
  },
  progressTrack: {
    height: 2.5,
    backgroundColor: 'rgba(255,255,255,0.08)',
    width: '100%',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Theme.accent,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 12,
  },
  artwork: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: Theme.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: Theme.text,
    fontSize: 14,
    fontWeight: '600',
  },
  artist: {
    color: Theme.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  iconBtn: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
  },
});
