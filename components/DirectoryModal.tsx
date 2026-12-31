import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { DIRECTORY_COLORS, DIRECTORY_ICONS, Theme } from '@/constants/theme';
import type { Directory } from '@/types/music';

interface DirectoryModalProps {
  visible: boolean;
  editingDirectory?: Directory | null;
  onClose: () => void;
  onSave: (data: { name: string; icon: string; color: string }) => Promise<void>;
}

export function DirectoryModal({
  visible,
  editingDirectory,
  onClose,
  onSave,
}: DirectoryModalProps) {
  const [name, setName] = useState(editingDirectory?.name ?? '');
  const [icon, setIcon] = useState<string>(editingDirectory?.icon ?? DIRECTORY_ICONS[0]);
  const [color, setColor] = useState<string>(editingDirectory?.color ?? DIRECTORY_COLORS[6]);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async () => {
    if (!name.trim() || saving) return;
    setSaving(true);
    try {
      await onSave({ name: name.trim(), icon, color });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.handle} />
          <View style={styles.header}>
            <Text style={styles.title}>
              {editingDirectory ? 'Edit Directory' : 'New Directory'}
            </Text>
            <Pressable onPress={onClose} hitSlop={8}>
              <Ionicons name="close" size={24} color={Theme.textSecondary} />
            </Pressable>
          </View>

          <View style={styles.previewRow}>
            <View style={[styles.previewIcon, { backgroundColor: `${color}26`, borderColor: `${color}66` }]}>
              <Ionicons name={icon as keyof typeof Ionicons.glyphMap} size={28} color={color} />
            </View>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="e.g. Road Trip, Focus, Lo-fi..."
              placeholderTextColor={Theme.textMuted}
              style={styles.input}
              autoFocus
              maxLength={32}
              returnKeyType="done"
              onSubmitEditing={handleSubmit}
            />
          </View>

          <Text style={styles.label}>Color</Text>
          <View style={styles.colorRow}>
            {DIRECTORY_COLORS.map((c) => (
              <Pressable
                key={c}
                onPress={() => setColor(c)}
                style={[
                  styles.colorDot,
                  { backgroundColor: c },
                  color === c && styles.colorDotSelected,
                ]}
              >
                {color === c ? <Ionicons name="checkmark" size={16} color="#0A0B0F" /> : null}
              </Pressable>
            ))}
          </View>

          <Text style={styles.label}>Icon</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.iconScroll}
          >
            {DIRECTORY_ICONS.map((ic) => {
              const selected = icon === ic;
              return (
                <Pressable
                  key={ic}
                  onPress={() => setIcon(ic)}
                  style={[
                    styles.iconChoice,
                    selected && { backgroundColor: `${color}28`, borderColor: color },
                  ]}
                >
                  <Ionicons
                    name={ic as keyof typeof Ionicons.glyphMap}
                    size={22}
                    color={selected ? color : Theme.textSecondary}
                  />
                </Pressable>
              );
            })}
          </ScrollView>

          <Pressable
            onPress={handleSubmit}
            disabled={!name.trim() || saving}
            style={[
              styles.saveBtn,
              { backgroundColor: color },
              (!name.trim() || saving) && styles.saveBtnDisabled,
            ]}
          >
            <Text style={styles.saveBtnText}>
              {saving ? 'Saving...' : editingDirectory ? 'Save Changes' : 'Create Directory'}
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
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
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 18,
  },
  title: {
    color: Theme.text,
    fontSize: 19,
    fontWeight: '700',
  },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 20,
  },
  previewIcon: {
    width: 54,
    height: 54,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    backgroundColor: Theme.surfaceElevated,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 14,
    color: Theme.text,
    fontSize: 15,
    borderWidth: 1,
    borderColor: Theme.border,
  },
  label: {
    color: Theme.textSecondary,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 10,
  },
  colorRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  colorDot: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorDotSelected: {
    borderWidth: 2.5,
    borderColor: '#FFFFFF',
  },
  iconScroll: {
    gap: 10,
    paddingBottom: 6,
    marginBottom: 20,
  },
  iconChoice: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Theme.surfaceElevated,
    borderWidth: 1,
    borderColor: Theme.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 15,
    alignItems: 'center',
  },
  saveBtnDisabled: {
    opacity: 0.45,
  },
  saveBtnText: {
    color: '#0A0B0F',
    fontSize: 15,
    fontWeight: '700',
  },
});
