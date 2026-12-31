export type RepeatMode = 'off' | 'all' | 'one';

export interface Song {
  id: string;
  title: string;
  artist: string;
  fileUri: string;
  fileName: string;
  fileSize: number;
  duration: number; // seconds
  mimeType: string;
  createdAt: number;
}

export interface Directory {
  id: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  sortOrder: number;
  createdAt: number;
  songCount: number;
}

export interface DirectoryPreset {
  id: string;
  name: string;
  icon: string;
  color: string;
}
