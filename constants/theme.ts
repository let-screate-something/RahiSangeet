import type { DirectoryPreset } from '@/types/music';

export const Theme = {
  bg: '#0A0B0F',
  surface: '#14161F',
  surfaceElevated: '#1C1F2C',
  surfaceActive: '#242838',
  border: '#232636',
  text: '#F4F5F9',
  textSecondary: '#A1A6BC',
  textMuted: '#686E87',
  accent: '#7C5CFC',
  accentSoft: 'rgba(124, 92, 252, 0.16)',
  danger: '#FF5C5C',
  dangerSoft: 'rgba(255, 92, 92, 0.14)',
  success: '#2ED573',
  warning: '#FF9F43',
} as const;

export const DEFAULT_DIRECTORIES: DirectoryPreset[] = [
  { id: 'dir-gym', name: 'Gym', icon: 'barbell', color: '#FF5C5C' },
  { id: 'dir-running', name: 'Running', icon: 'flash', color: '#FF9F43' },
  { id: 'dir-study', name: 'Study', icon: 'book', color: '#4FACFE' },
  { id: 'dir-relaxed', name: 'Relaxed', icon: 'leaf', color: '#2ED573' },
  { id: 'dir-sleep', name: 'Sleep', icon: 'moon', color: '#9B72FF' },
];

export const DIRECTORY_COLORS: string[] = [
  '#FF5C5C',
  '#FF9F43',
  '#FECA57',
  '#2ED573',
  '#00D2D3',
  '#4FACFE',
  '#7C5CFC',
  '#FF6B9D',
];

export const DIRECTORY_ICONS: string[] = [
  'barbell',
  'flash',
  'book',
  'leaf',
  'moon',
  'musical-notes',
  'headset',
  'heart',
  'car',
  'cafe',
  'rainy',
  'sunny',
  'flame',
  'sparkles',
];

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function cleanTitleFromFileName(fileName: string): { title: string; artist: string } {
  const withoutExt = fileName.replace(/\.[^/.]+$/, '').replace(/_/g, ' ').trim();
  const dashIndex = withoutExt.indexOf(' - ');
  if (dashIndex > 0 && dashIndex < withoutExt.length - 3) {
    return {
      artist: withoutExt.slice(0, dashIndex).trim(),
      title: withoutExt.slice(dashIndex + 3).trim(),
    };
  }
  return {
    title: withoutExt || 'Untitled Track',
    artist: 'Unknown Artist',
  };
}
