import {
  createAudioPlayer,
  requestNotificationPermissionsAsync,
  setAudioModeAsync,
  type AudioPlayer,
  type AudioStatus,
} from 'expo-audio';
import { Platform } from 'react-native';
import { create } from 'zustand';
import { updateSongDurationRecord } from '@/db/database';
import { useLibraryStore } from '@/store/useLibraryStore';
import type { RepeatMode, Song } from '@/types/music';

interface PlayerState {
  currentSong: Song | null;
  queue: Song[];
  originalQueue: Song[];
  currentIndex: number;
  queueTitle: string;
  isPlaying: boolean;
  isBuffering: boolean;
  position: number;
  duration: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  error: string | null;
  isInitialized: boolean;

  initAudio: () => Promise<void>;
  playSong: (song: Song, queue?: Song[], queueTitle?: string) => Promise<void>;
  togglePlayPause: () => void;
  playNext: (autoAdvance?: boolean) => Promise<void>;
  playPrevious: () => Promise<void>;
  seekTo: (seconds: number) => Promise<void>;
  toggleShuffle: () => void;
  cycleRepeatMode: () => void;
  removeSongFromQueueIfMatches: (songId: string) => void;
  stopAndClear: () => void;
}

let audioPlayer: AudioPlayer | null = null;
let statusSubscription: { remove: () => void } | null = null;
let lastFinishedSongId: string | null = null;
let didSaveDurationForSongId: string | null = null;

function shuffleWithCurrentFirst(songs: Song[], current: Song): Song[] {
  const rest = songs.filter((s) => s.id !== current.id);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return [current, ...rest];
}

function syncLockScreen(player: AudioPlayer, song: Song, queueTitle: string) {
  if (Platform.OS === 'web') return;
  try {
    player.setActiveForLockScreen(
      true,
      {
        title: song.title,
        artist: song.artist,
        albumTitle: queueTitle || 'RahiSangeet',
      },
      {
        showSeekForward: true,
        showSeekBackward: true,
        showNextTrack: true,
        showPreviousTrack: true,
        seekForwardIntervalSeconds: 10,
        seekBackwardIntervalSeconds: 10,
      }
    );
  } catch {
    // Lock screen controls may not be available in all environments (e.g. Expo Go)
  }
}

export const usePlayerStore = create<PlayerState>((set, get) => {
  const ensurePlayer = (): AudioPlayer => {
    if (!audioPlayer) {
      audioPlayer = createAudioPlayer(null, {
        updateInterval: 250,
        keepAudioSessionActive: true,
      });

      statusSubscription = audioPlayer.addListener(
        'playbackStatusUpdate',
        (status: AudioStatus) => {
          const state = get();
          const currentSong = state.currentSong;

          const effectiveDuration =
            status.duration > 0 ? status.duration : currentSong?.duration ?? 0;

          set({
            isPlaying: status.playing,
            isBuffering: status.isBuffering,
            position: status.currentTime,
            duration: effectiveDuration,
            error: status.error,
          });

          // Persist real duration into SQLite once known
          if (
            currentSong &&
            status.duration > 0 &&
            currentSong.duration <= 0 &&
            didSaveDurationForSongId !== currentSong.id
          ) {
            didSaveDurationForSongId = currentSong.id;
            const rounded = Math.round(status.duration * 10) / 10;
            updateSongDurationRecord(currentSong.id, rounded).catch(() => {});
            useLibraryStore.getState().patchSongDuration(currentSong.id, rounded);
            set((s) =>
              s.currentSong?.id === currentSong.id
                ? { currentSong: { ...s.currentSong, duration: rounded } }
                : s
            );
          }

          if (status.didJustFinish && currentSong) {
            if (lastFinishedSongId === currentSong.id && status.currentTime >= effectiveDuration - 0.5) {
              return;
            }
            lastFinishedSongId = currentSong.id;
            if (state.repeatMode === 'one') {
              lastFinishedSongId = null;
              audioPlayer?.seekTo(0).then(() => {
                audioPlayer?.play();
              });
            } else {
              void get().playNext(true);
            }
          } else if (status.playing && lastFinishedSongId === currentSong?.id && status.currentTime < 2) {
            lastFinishedSongId = null;
          }
        }
      );
    }
    return audioPlayer;
  };

  return {
    currentSong: null,
    queue: [],
    originalQueue: [],
    currentIndex: -1,
    queueTitle: 'RahiSangeet',
    isPlaying: false,
    isBuffering: false,
    position: 0,
    duration: 0,
    shuffle: false,
    repeatMode: 'all',
    error: null,
    isInitialized: false,

    initAudio: async () => {
      if (get().isInitialized) return;
      try {
        await setAudioModeAsync({
          playsInSilentMode: true,
          shouldPlayInBackground: true,
          interruptionMode: 'doNotMixPersistent',
          allowsRecording: false,
          shouldRouteThroughEarpiece: false,
        });
        if (Platform.OS === 'android') {
          await requestNotificationPermissionsAsync().catch(() => {});
        }
      } catch {
        // Safe fallback on web/emulators without notification support
      }
      ensurePlayer();
      set({ isInitialized: true });
    },

    playSong: async (song, newQueue, queueTitle) => {
      await get().initAudio();
      const player = ensurePlayer();

      const state = get();
      const titleLabel = queueTitle ?? state.queueTitle ?? 'RahiSangeet';
      const baseQueue = newQueue && newQueue.length > 0 ? newQueue : state.originalQueue.length > 0 ? state.originalQueue : [song];
      const activeQueue = state.shuffle
        ? shuffleWithCurrentFirst(baseQueue, song)
        : baseQueue;
      const idx = Math.max(
        0,
        activeQueue.findIndex((s) => s.id === song.id)
      );

      lastFinishedSongId = null;
      didSaveDurationForSongId = null;

      set({
        currentSong: song,
        originalQueue: baseQueue,
        queue: activeQueue,
        currentIndex: idx,
        queueTitle: titleLabel,
        position: 0,
        duration: song.duration || 0,
        error: null,
        isBuffering: true,
      });

      try {
        player.replace({ uri: song.fileUri, name: song.title });
        syncLockScreen(player, song, titleLabel);
        player.play();
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Unable to play this audio file.',
          isPlaying: false,
          isBuffering: false,
        });
      }
    },

    togglePlayPause: () => {
      const state = get();
      if (!state.currentSong) return;
      const player = ensurePlayer();
      if (state.isPlaying) {
        player.pause();
        set({ isPlaying: false });
      } else {
        syncLockScreen(player, state.currentSong, state.queueTitle);
        player.play();
        set({ isPlaying: true });
      }
    },

    playNext: async (autoAdvance = false) => {
      const state = get();
      if (state.queue.length === 0) return;

      let nextIndex = state.currentIndex + 1;
      if (nextIndex >= state.queue.length) {
        if (state.repeatMode === 'all' || !autoAdvance) {
          nextIndex = 0;
        } else {
          audioPlayer?.pause();
          set({ isPlaying: false, position: 0 });
          return;
        }
      }

      const nextSong = state.queue[nextIndex];
      if (!nextSong) return;

      const player = ensurePlayer();
      lastFinishedSongId = null;
      didSaveDurationForSongId = null;

      set({
        currentSong: nextSong,
        currentIndex: nextIndex,
        position: 0,
        duration: nextSong.duration || 0,
        error: null,
        isBuffering: true,
      });

      try {
        player.replace({ uri: nextSong.fileUri, name: nextSong.title });
        syncLockScreen(player, nextSong, state.queueTitle);
        player.play();
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to load next track.',
          isPlaying: false,
          isBuffering: false,
        });
      }
    },

    playPrevious: async () => {
      const state = get();
      if (state.queue.length === 0) return;

      if (state.position > 3) {
        await get().seekTo(0);
        return;
      }

      let prevIndex = state.currentIndex - 1;
      if (prevIndex < 0) {
        prevIndex = state.queue.length - 1;
      }

      const prevSong = state.queue[prevIndex];
      if (!prevSong) return;

      const player = ensurePlayer();
      lastFinishedSongId = null;
      didSaveDurationForSongId = null;

      set({
        currentSong: prevSong,
        currentIndex: prevIndex,
        position: 0,
        duration: prevSong.duration || 0,
        error: null,
        isBuffering: true,
      });

      try {
        player.replace({ uri: prevSong.fileUri, name: prevSong.title });
        syncLockScreen(player, prevSong, state.queueTitle);
        player.play();
      } catch (err) {
        set({
          error: err instanceof Error ? err.message : 'Failed to load previous track.',
          isPlaying: false,
          isBuffering: false,
        });
      }
    },

    seekTo: async (seconds) => {
      if (!audioPlayer) return;
      const clamped = Math.max(0, Math.min(seconds, get().duration || seconds));
      lastFinishedSongId = null;
      set({ position: clamped });
      await audioPlayer.seekTo(clamped).catch(() => {});
    },

    toggleShuffle: () => {
      const state = get();
      const nextShuffle = !state.shuffle;
      if (!state.currentSong || state.originalQueue.length === 0) {
        set({ shuffle: nextShuffle });
        return;
      }

      if (nextShuffle) {
        const shuffled = shuffleWithCurrentFirst(state.originalQueue, state.currentSong);
        set({ shuffle: true, queue: shuffled, currentIndex: 0 });
      } else {
        const idx = Math.max(
          0,
          state.originalQueue.findIndex((s) => s.id === state.currentSong?.id)
        );
        set({ shuffle: false, queue: state.originalQueue, currentIndex: idx });
      }
    },

    cycleRepeatMode: () => {
      const current = get().repeatMode;
      const next: RepeatMode = current === 'all' ? 'one' : current === 'one' ? 'off' : 'all';
      set({ repeatMode: next });
    },

    removeSongFromQueueIfMatches: (songId) => {
      const state = get();
      const nextOriginal = state.originalQueue.filter((s) => s.id !== songId);
      const nextQueue = state.queue.filter((s) => s.id !== songId);

      if (state.currentSong?.id === songId) {
        get().stopAndClear();
        set({ originalQueue: nextOriginal, queue: nextQueue });
        return;
      }

      const nextIndex = state.currentSong
        ? nextQueue.findIndex((s) => s.id === state.currentSong?.id)
        : -1;
      set({
        originalQueue: nextOriginal,
        queue: nextQueue,
        currentIndex: nextIndex,
      });
    },

    stopAndClear: () => {
      if (audioPlayer) {
        try {
          audioPlayer.pause();
          audioPlayer.clearLockScreenControls();
        } catch {
          // ignore
        }
      }
      lastFinishedSongId = null;
      set({
        currentSong: null,
        isPlaying: false,
        isBuffering: false,
        position: 0,
        duration: 0,
        currentIndex: -1,
        error: null,
      });
    },
  };
});

export function cleanupAudioPlayer() {
  statusSubscription?.remove();
  statusSubscription = null;
  audioPlayer?.remove();
  audioPlayer = null;
}
