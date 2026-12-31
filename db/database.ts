import * as SQLite from 'expo-sqlite';
import { DEFAULT_DIRECTORIES } from '@/constants/theme';
import { copyStarterTracksToDevice } from '@/services/starterLibrary';
import type { Directory, Song } from '@/types/music';

const DB_NAME = 'rahi_sangeet.db';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = SQLite.openDatabaseAsync(DB_NAME).then(async (db) => {
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        PRAGMA foreign_keys = ON;

        CREATE TABLE IF NOT EXISTS songs (
          id TEXT PRIMARY KEY NOT NULL,
          title TEXT NOT NULL,
          artist TEXT NOT NULL DEFAULT 'Unknown Artist',
          file_uri TEXT NOT NULL,
          file_name TEXT NOT NULL,
          file_size INTEGER NOT NULL DEFAULT 0,
          duration REAL NOT NULL DEFAULT 0,
          mime_type TEXT NOT NULL DEFAULT 'audio/mpeg',
          created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS directories (
          id TEXT PRIMARY KEY NOT NULL,
          name TEXT NOT NULL,
          icon TEXT NOT NULL DEFAULT 'musical-notes',
          color TEXT NOT NULL DEFAULT '#7C5CFC',
          is_default INTEGER NOT NULL DEFAULT 0,
          sort_order INTEGER NOT NULL DEFAULT 0,
          created_at INTEGER NOT NULL
        );

        CREATE TABLE IF NOT EXISTS directory_songs (
          directory_id TEXT NOT NULL,
          song_id TEXT NOT NULL,
          added_at INTEGER NOT NULL,
          PRIMARY KEY (directory_id, song_id),
          FOREIGN KEY (directory_id) REFERENCES directories(id) ON DELETE CASCADE,
          FOREIGN KEY (song_id) REFERENCES songs(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS app_migrations (
          id TEXT PRIMARY KEY NOT NULL,
          completed_at INTEGER NOT NULL
        );
      `);

      // Seed default directories on first launch
      const existing = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM directories;'
      );
      if (!existing || existing.count === 0) {
        const now = Date.now();
        for (let i = 0; i < DEFAULT_DIRECTORIES.length; i++) {
          const d = DEFAULT_DIRECTORIES[i];
          await db.runAsync(
            `INSERT OR IGNORE INTO directories (id, name, icon, color, is_default, sort_order, created_at)
             VALUES (?, ?, ?, ?, 1, ?, ?);`,
            d.id,
            d.name,
            d.icon,
            d.color,
            i,
            now + i
          );
        }
      }

      const starterMigration = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM app_migrations WHERE id = ?;',
        'starter-library-v1'
      );
      if (!starterMigration) {
        const starterTracks = await copyStarterTracksToDevice();
        await db.withTransactionAsync(async () => {
          for (const track of starterTracks) {
            await db.runAsync(
              `INSERT OR IGNORE INTO songs
                (id, title, artist, file_uri, file_name, file_size, duration, mime_type, created_at)
               VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
              track.id,
              track.title,
              track.artist,
              track.fileUri,
              track.fileName,
              track.fileSize,
              track.duration,
              track.mimeType,
              Date.now()
            );

            for (const directoryId of track.directoryIds) {
              const directory = await db.getFirstAsync<{ id: string }>(
                'SELECT id FROM directories WHERE id = ?;',
                directoryId
              );
              if (!directory) continue;
              await db.runAsync(
                `INSERT OR IGNORE INTO directory_songs (directory_id, song_id, added_at)
                 VALUES (?, ?, ?);`,
                directoryId,
                track.id,
                Date.now()
              );
            }
          }
          await db.runAsync(
            'INSERT INTO app_migrations (id, completed_at) VALUES (?, ?);',
            'starter-library-v1',
            Date.now()
          );
        });
      }

      return db;
    });
  }
  return dbPromise;
}

interface SongRow {
  id: string;
  title: string;
  artist: string;
  file_uri: string;
  file_name: string;
  file_size: number;
  duration: number;
  mime_type: string;
  created_at: number;
}

interface DirectoryRow {
  id: string;
  name: string;
  icon: string;
  color: string;
  is_default: number;
  sort_order: number;
  created_at: number;
  song_count: number;
}

function mapSong(row: SongRow): Song {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    fileUri: row.file_uri,
    fileName: row.file_name,
    fileSize: row.file_size,
    duration: row.duration,
    mimeType: row.mime_type,
    createdAt: row.created_at,
  };
}

function mapDirectory(row: DirectoryRow): Directory {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon,
    color: row.color,
    isDefault: row.is_default === 1,
    sortOrder: row.sort_order,
    createdAt: row.created_at,
    songCount: row.song_count ?? 0,
  };
}

export async function initDatabase(): Promise<void> {
  await getDb();
}

export async function getAllDirectories(): Promise<Directory[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<DirectoryRow>(`
    SELECT d.*, COUNT(ds.song_id) as song_count
    FROM directories d
    LEFT JOIN directory_songs ds ON ds.directory_id = d.id
    GROUP BY d.id
    ORDER BY d.sort_order ASC, d.created_at ASC;
  `);
  return rows.map(mapDirectory);
}

export async function getDirectoryById(id: string): Promise<Directory | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<DirectoryRow>(
    `
    SELECT d.*, COUNT(ds.song_id) as song_count
    FROM directories d
    LEFT JOIN directory_songs ds ON ds.directory_id = d.id
    WHERE d.id = ?
    GROUP BY d.id;
    `,
    id
  );
  return row ? mapDirectory(row) : null;
}

export async function createDirectoryRecord(input: {
  id: string;
  name: string;
  icon: string;
  color: string;
}): Promise<void> {
  const db = await getDb();
  const maxOrder = await db.getFirstAsync<{ max_order: number | null }>(
    'SELECT MAX(sort_order) as max_order FROM directories;'
  );
  const sortOrder = (maxOrder?.max_order ?? 0) + 1;
  await db.runAsync(
    `INSERT INTO directories (id, name, icon, color, is_default, sort_order, created_at)
     VALUES (?, ?, ?, ?, 0, ?, ?);`,
    input.id,
    input.name.trim(),
    input.icon,
    input.color,
    sortOrder,
    Date.now()
  );
}

export async function updateDirectoryRecord(input: {
  id: string;
  name: string;
  icon: string;
  color: string;
}): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `UPDATE directories SET name = ?, icon = ?, color = ? WHERE id = ?;`,
    input.name.trim(),
    input.icon,
    input.color,
    input.id
  );
}

export async function deleteDirectoryRecord(id: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM directories WHERE id = ?;', id);
}

export async function getAllSongs(): Promise<Song[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SongRow>(
    'SELECT * FROM songs ORDER BY created_at DESC;'
  );
  return rows.map(mapSong);
}

export async function getSongsByDirectory(directoryId: string): Promise<Song[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<SongRow>(
    `
    SELECT s.*
    FROM songs s
    INNER JOIN directory_songs ds ON ds.song_id = s.id
    WHERE ds.directory_id = ?
    ORDER BY ds.added_at DESC;
    `,
    directoryId
  );
  return rows.map(mapSong);
}

export async function getDirectoryIdsForSong(songId: string): Promise<string[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ directory_id: string }>(
    'SELECT directory_id FROM directory_songs WHERE song_id = ?;',
    songId
  );
  return rows.map((r) => r.directory_id);
}

export async function insertSongRecord(
  song: Omit<Song, 'createdAt'>,
  directoryIds: string[] = []
): Promise<Song> {
  const db = await getDb();
  const createdAt = Date.now();
  await db.runAsync(
    `INSERT INTO songs (id, title, artist, file_uri, file_name, file_size, duration, mime_type, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);`,
    song.id,
    song.title.trim() || 'Untitled Track',
    song.artist.trim() || 'Unknown Artist',
    song.fileUri,
    song.fileName,
    song.fileSize,
    song.duration,
    song.mimeType,
    createdAt
  );

  for (const directoryId of directoryIds) {
    await db.runAsync(
      `INSERT OR IGNORE INTO directory_songs (directory_id, song_id, added_at)
       VALUES (?, ?, ?);`,
      directoryId,
      song.id,
      createdAt
    );
  }

  return { ...song, createdAt };
}

export async function updateSongDurationRecord(songId: string, duration: number): Promise<void> {
  if (!Number.isFinite(duration) || duration <= 0) return;
  const db = await getDb();
  await db.runAsync('UPDATE songs SET duration = ? WHERE id = ?;', duration, songId);
}

export async function updateSongMetaRecord(
  songId: string,
  title: string,
  artist: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'UPDATE songs SET title = ?, artist = ? WHERE id = ?;',
    title.trim() || 'Untitled Track',
    artist.trim() || 'Unknown Artist',
    songId
  );
}

export async function deleteSongRecord(songId: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ file_uri: string }>(
    'SELECT file_uri FROM songs WHERE id = ?;',
    songId
  );
  await db.runAsync('DELETE FROM songs WHERE id = ?;', songId);
  return row?.file_uri ?? null;
}

export async function addSongToDirectoryRecord(
  directoryId: string,
  songId: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR IGNORE INTO directory_songs (directory_id, song_id, added_at)
     VALUES (?, ?, ?);`,
    directoryId,
    songId,
    Date.now()
  );
}

export async function removeSongFromDirectoryRecord(
  directoryId: string,
  songId: string
): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'DELETE FROM directory_songs WHERE directory_id = ? AND song_id = ?;',
    directoryId,
    songId
  );
}

export async function setSongDirectoriesRecord(
  songId: string,
  directoryIds: string[]
): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM directory_songs WHERE song_id = ?;', songId);
  const now = Date.now();
  for (const dirId of directoryIds) {
    await db.runAsync(
      `INSERT OR IGNORE INTO directory_songs (directory_id, song_id, added_at)
       VALUES (?, ?, ?);`,
      dirId,
      songId,
      now
    );
  }
}
