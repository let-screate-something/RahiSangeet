import * as Crypto from 'expo-crypto';
import * as DocumentPicker from 'expo-document-picker';
import { Directory, File, Paths } from 'expo-file-system';
import { cleanTitleFromFileName } from '@/constants/theme';
import type { Song } from '@/types/music';

const SONGS_FOLDER_NAME = 'songs';

function getSongsDir(): Directory {
  const dir = new Directory(Paths.document, SONGS_FOLDER_NAME);
  if (!dir.exists) {
    dir.create({ intermediates: true, idempotent: true });
  }
  return dir;
}

function getSafeExtension(fileNameOrUrl: string, mimeType?: string): string {
  const clean = fileNameOrUrl.split('?')[0].split('#')[0];
  const match = clean.match(/\.([a-zA-Z0-9]{2,5})$/);
  if (match) {
    const ext = match[1].toLowerCase();
    if (['mp3', 'm4a', 'wav', 'aac', 'flac', 'ogg', 'opus', 'webm', 'mp4'].includes(ext)) {
      return `.${ext}`;
    }
  }
  if (mimeType) {
    if (mimeType.includes('mpeg') || mimeType.includes('mp3')) return '.mp3';
    if (mimeType.includes('mp4') || mimeType.includes('m4a') || mimeType.includes('aac')) return '.m4a';
    if (mimeType.includes('wav')) return '.wav';
    if (mimeType.includes('flac')) return '.flac';
    if (mimeType.includes('ogg') || mimeType.includes('opus')) return '.ogg';
  }
  return '.mp3';
}

function getMimeFromExtension(ext: string): string {
  switch (ext.toLowerCase()) {
    case '.m4a':
    case '.mp4':
      return 'audio/mp4';
    case '.aac':
      return 'audio/aac';
    case '.wav':
      return 'audio/wav';
    case '.flac':
      return 'audio/flac';
    case '.ogg':
    case '.opus':
      return 'audio/ogg';
    default:
      return 'audio/mpeg';
  }
}

export async function pickLocalAudioFiles(): Promise<Omit<Song, 'createdAt'>[]> {
  const result = await DocumentPicker.getDocumentAsync({
    type: 'audio/*',
    multiple: true,
    copyToCacheDirectory: true,
  });

  if (result.canceled || !result.assets?.length) {
    return [];
  }

  const songsDir = getSongsDir();
  const imported: Omit<Song, 'createdAt'>[] = [];

  for (const asset of result.assets) {
    const id = Crypto.randomUUID();
    const originalName = asset.name || `track-${id.slice(0, 6)}.mp3`;
    const ext = getSafeExtension(originalName, asset.mimeType);
    const storedFileName = `${id}${ext}`;
    const destination = new File(songsDir, storedFileName);

    const source = new File(asset.uri);
    await source.copy(destination, { overwrite: true });

    const { title, artist } = cleanTitleFromFileName(originalName);
    const fileSize = asset.size ?? destination.size ?? 0;

    imported.push({
      id,
      title,
      artist,
      fileUri: destination.uri,
      fileName: originalName,
      fileSize,
      duration: 0,
      mimeType: asset.mimeType || getMimeFromExtension(ext),
    });
  }

  return imported;
}

export async function downloadAudioFromDirectUrl(options: {
  url: string;
  customTitle?: string;
  customArtist?: string;
  onProgress?: (progress: number) => void;
}): Promise<Omit<Song, 'createdAt'>> {
  const trimmedUrl = options.url.trim();
  if (!/^https?:\/\//i.test(trimmedUrl)) {
    throw new Error('Please enter a valid http:// or https:// direct audio URL.');
  }

  const parsedName = (() => {
    try {
      const pathPart = new URL(trimmedUrl).pathname;
      const lastSegment = decodeURIComponent(pathPart.split('/').pop() || '');
      return lastSegment || 'downloaded-track.mp3';
    } catch {
      return 'downloaded-track.mp3';
    }
  })();

  const id = Crypto.randomUUID();
  const ext = getSafeExtension(parsedName);
  const storedFileName = `${id}${ext}`;
  const destination = new File(getSongsDir(), storedFileName);

  try {
    await File.downloadFileAsync(trimmedUrl, destination, {
      idempotent: true,
      onProgress: ({ bytesWritten, totalBytes }) => {
        if (options.onProgress && totalBytes > 0) {
          options.onProgress(Math.min(1, bytesWritten / totalBytes));
        }
      },
    });
  } catch (error) {
    // Clean up any partial file on Android
    try {
      if (destination.exists) {
        destination.delete();
      }
    } catch {
      // ignore cleanup error
    }
    throw error;
  }

  const fileSize = destination.size ?? 0;
  if (fileSize === 0) {
    try {
      if (destination.exists) destination.delete();
    } catch {
      // ignore
    }
    throw new Error('Downloaded file is empty. Make sure the link points directly to an audio file.');
  }

  const cleaned = cleanTitleFromFileName(parsedName);
  return {
    id,
    title: options.customTitle?.trim() || cleaned.title,
    artist: options.customArtist?.trim() || cleaned.artist,
    fileUri: destination.uri,
    fileName: parsedName,
    fileSize,
    duration: 0,
    mimeType: getMimeFromExtension(ext),
  };
}

export function deleteLocalAudioFile(fileUri: string): void {
  try {
    const file = new File(fileUri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // Ignore if already removed
  }
}
