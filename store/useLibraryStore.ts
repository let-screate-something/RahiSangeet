import * as Crypto from 'expo-crypto';
import { create } from 'zustand';
import {
  addSongToDirectoryRecord,
  createDirectoryRecord,
  deleteDirectoryRecord,
  deleteSongRecord,
  getAllDirectories,
  getAllSongs,
  getDirectoryIdsForSong,
  getSongsByDirectory,
  initDatabase,
  insertSongRecord,
  removeSongFromDirectoryRecord,
  setSongDirectoriesRecord,
  updateDirectoryRecord,
  updateSongMetaRecord,
} from '@/db/database';
import { deleteLocalAudioFile } from '@/services/fileService';
import type { Directory, Song } from '@/types/music';

interface LibraryState {
  directories: Directory[];
  songs: Song[];
  isReady: boolean;
  isLoading: boolean;

  bootstrap: () => Promise<void>;
  refresh: () => Promise<void>;
  getSongsInDirectory: (directoryId: string) => Promise<Song[]>;
  getSongDirectories: (songId: string) => Promise<string[]>;

  createDirectory: (input: { name: string; icon: string; color: string }) => Promise<string>;
  updateDirectory: (input: { id: string; name: string; icon: string; color: string }) => Promise<void>;
  deleteDirectory: (id: string) => Promise<void>;

  addSongs: (songs: Omit<Song, 'createdAt'>[], directoryIds?: string[]) => Promise<Song[]>;
  updateSongMeta: (songId: string, title: string, artist: string) => Promise<void>;
  deleteSong: (songId: string) => Promise<void>;
  addSongToDirectory: (directoryId: string, songId: string) => Promise<void>;
  removeSongFromDirectory: (directoryId: string, songId: string) => Promise<void>;
  setSongDirectories: (songId: string, directoryIds: string[]) => Promise<void>;
  patchSongDuration: (songId: string, duration: number) => void;
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  directories: [],
  songs: [],
  isReady: false,
  isLoading: false,

  bootstrap: async () => {
    if (get().isReady) return;
    set({ isLoading: true });
    await initDatabase();
    const [directories, songs] = await Promise.all([getAllDirectories(), getAllSongs()]);
    set({ directories, songs, isReady: true, isLoading: false });
  },

  refresh: async () => {
    const [directories, songs] = await Promise.all([getAllDirectories(), getAllSongs()]);
    set({ directories, songs });
  },

  getSongsInDirectory: async (directoryId) => {
    return getSongsByDirectory(directoryId);
  },

  getSongDirectories: async (songId) => {
    return getDirectoryIdsForSong(songId);
  },

  createDirectory: async ({ name, icon, color }) => {
    const id = `dir-${Crypto.randomUUID()}`;
    await createDirectoryRecord({ id, name, icon, color });
    await get().refresh();
    return id;
  },

  updateDirectory: async (input) => {
    await updateDirectoryRecord(input);
    await get().refresh();
  },

  deleteDirectory: async (id) => {
    await deleteDirectoryRecord(id);
    await get().refresh();
  },

  addSongs: async (newSongs, directoryIds = []) => {
    const saved: Song[] = [];
    for (const s of newSongs) {
      const inserted = await insertSongRecord(s, directoryIds);
      saved.push(inserted);
    }
    await get().refresh();
    return saved;
  },

  updateSongMeta: async (songId, title, artist) => {
    await updateSongMetaRecord(songId, title, artist);
    await get().refresh();
  },

  deleteSong: async (songId) => {
    const fileUri = await deleteSongRecord(songId);
    if (fileUri) {
      deleteLocalAudioFile(fileUri);
    }
    await get().refresh();
  },

  addSongToDirectory: async (directoryId, songId) => {
    await addSongToDirectoryRecord(directoryId, songId);
    await get().refresh();
  },

  removeSongFromDirectory: async (directoryId, songId) => {
    await removeSongFromDirectoryRecord(directoryId, songId);
    await get().refresh();
  },

  setSongDirectories: async (songId, directoryIds) => {
    await setSongDirectoriesRecord(songId, directoryIds);
    await get().refresh();
  },

  patchSongDuration: (songId, duration) => {
    set((s) => ({
      songs: s.songs.map((song) =>
        song.id === songId ? { ...song, duration } : song
      ),
    }));
  },
}));
