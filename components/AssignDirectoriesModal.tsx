import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Theme } from '@/constants/theme';
import { useLibraryStore } from '@/store/useLibraryStore';
import type { Song } from '@/types/music';

interface AssignDirectoriesModalProps {
  visible: boolean;
  song: Song | null;
  onClose: () => void;
  onSaved?: () => void;
}

export function AssignDirectoriesModal({
  visible,
  song,
  onClose,
  onSaved,
}: AssignDirectoriesModalProps) {
  const directories = useLibraryStore((s) => s.directories);
  const getSongDirectories = useLibraryStore((s) => s.getSongDirectories);
  const setSongDirectories = useLibraryStore((s) => s.setSongDirectories);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible && song) {
      getSongDirectories(song.id).then((ids) => {
        setSelectedIds(new Set(ids));
      });
    }
  }, [visible, song, getSongDirectories]);

  const toggle = (dirId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(dirId)) next.delete(dirId);
      else next.add(dirId);
      return next;
    });
  };

  const handleSave = async () => {
    if (!song || saving) return;
    setSaving(true);
    try {
      await setSongDirectories(song.id, Array.from(selectedIds));
      onSaved?.();
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Add to Directories</Text>
              {song ? (
                <Text style={styles.subtitle} numberOfLines={1}>
                  {song.title}
                </Text>
              ) : null}
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={24} color={Theme.textSecondary} />
            </Pressable>
          </View>

          <ScrollView style={styles.list} showsVerticalScrollIndicator={false}>
            {directories.map((dir) => {
              const checked = selectedIds.has(dir.id);
              return (
                <Pressable
                  key={dir.id}
                  onPress={() => toggle(dir.id)}
                  style={[
                    styles.item,
                    checked && { backgroundColor: `${dir.color}1C`, borderColor: `${dir.color}66` },
                  ]}
                >
                  <View style={[styles.dirIcon, { backgroundColor: `${dir.color}26` }]}>
                    <Ionicons
                      name={dir.icon as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color={dir.color}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.dirName}>{dir.name}</Text>
                    <Text style={styles.dirCount}>
                      {dir.songCount} {dir.songCount === 1 ? 'song' : 'songs'}
                    </Text>
                  </View>
                  <Ionicons
                    name={checked ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={checked ? dir.color : Theme.textMuted}
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={handleSave}
            disabled={saving}
            style={[styles.saveBtn, saving && { opacity: 0.6 }]}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving...' : 'Save'}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.68)',
  },
  sheet: {
    backgroundColor: Theme.surface,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 20,
    paddingTop: 10,
    paddingBottom: 32,
    maxHeight: '72%',
    borderTopWidth: 1,
    borderColor: Theme.border,
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: Theme.border,
    alignSelf: 'center',
    marginBottom: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
    gap: 10,
  },
  title: {
    color: Theme.text,
    fontSize: 18,
    fontWeight: '700',
  },
  subtitle: {
    color: Theme.textSecondary,
    fontSize: 13,
    marginTop: 2,
  },
  list: {
    marginBottom: 16,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 14,
    backgroundColor: Theme.surfaceElevated,
    borderWidth: 1,
    borderColor: 'transparent',
    marginBottom: 8,
    gap: 12,
  },
  dirIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dirName: {
    color: Theme.text,
    fontSize: 15,
    fontWeight: '600',
  },
  dirCount: {
    color: Theme.textSecondary,
    fontSize: 12,
    marginTop: 1,
  },
  saveBtn: {
    backgroundColor: Theme.accent,
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
});
