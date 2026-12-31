import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDuration, formatFileSize, Theme } from '@/constants/theme';
import type { Song } from '@/types/music';

interface SongRowProps {
  song: Song;
  isActive?: boolean;
  isPlaying?: boolean;
  accentColor?: string;
  onPress: () => void;
  onMorePress?: () => void;
}

export function SongRow({
  song,
  isActive = false,
  isPlaying = false,
  accentColor = Theme.accent,
  onPress,
  onMorePress,
}: SongRowProps) {
  const metaParts: string[] = [song.artist];
  if (song.duration > 0) {
    metaParts.push(formatDuration(song.duration));
  } else if (song.fileSize > 0) {
    metaParts.push(formatFileSize(song.fileSize));
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        isActive && { backgroundColor: Theme.surfaceElevated, borderColor: `${accentColor}44` },
        pressed && styles.pressed,
      ]}
    >
      <View
        style={[
          styles.iconBox,
          isActive && { backgroundColor: `${accentColor}26` },
        ]}
      >
        <Ionicons
          name={isActive ? (isPlaying ? 'volume-high' : 'pause') : 'musical-note'}
          size={19}
          color={isActive ? accentColor : Theme.textSecondary}
        />
      </View>

      <View style={styles.textWrap}>
        <Text
          style={[styles.title, isActive && { color: accentColor }]}
          numberOfLines={1}
        >
          {song.title}
        </Text>
        <Text style={styles.subtitle} numberOfLines={1}>
          {metaParts.join(' • ')}
        </Text>
      </View>

      {onMorePress ? (
        <Pressable
          onPress={(e) => {
            e.stopPropagation();
            onMorePress();
          }}
          hitSlop={10}
          style={styles.moreBtn}
          accessibilityLabel={`Options for ${song.title}`}
        >
          <Ionicons name="ellipsis-vertical" size={18} color={Theme.textSecondary} />
        </Pressable>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: Theme.surface,
    borderWidth: 1,
    borderColor: 'transparent',
    gap: 12,
    marginBottom: 8,
  },
  pressed: {
    opacity: 0.8,
  },
  iconBox: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: Theme.surfaceElevated,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textWrap: {
    flex: 1,
    minWidth: 0,
  },
  title: {
    color: Theme.text,
    fontSize: 15,
    fontWeight: '600',
  },
  subtitle: {
    color: Theme.textSecondary,
    fontSize: 12.5,
    marginTop: 2,
  },
  moreBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
