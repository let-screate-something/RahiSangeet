import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import { STARTER_TRACKS } from '@/constants/starterLibrary';

const STARTER_FOLDER_NAME = 'songs';

function getSongsDirectory(): Directory {
  const directory = new Directory(Paths.document, STARTER_FOLDER_NAME);
  if (!directory.exists) directory.create({ intermediates: true, idempotent: true });
  return directory;
}

export async function copyStarterTracksToDevice() {
  const songsDirectory = getSongsDirectory();
  const copiedTracks = [];

  for (const track of STARTER_TRACKS) {
    const destination = new File(songsDirectory, track.fileName);
    if (!destination.exists) {
      const asset = Asset.fromModule(track.asset);
      await asset.downloadAsync();
      if (!asset.localUri) {
        throw new Error(`Unable to load bundled song: ${track.title}`);
      }
      await new File(asset.localUri).copy(destination, { overwrite: true });
    }

    copiedTracks.push({
      id: track.id,
      title: track.title,
      artist: track.artist,
      fileUri: destination.uri,
      fileName: track.fileName,
      fileSize: destination.size || track.fileSize,
      duration: track.duration,
      mimeType: 'audio/mpeg',
      directoryIds: track.directoryIds,
    });
  }

  return copiedTracks;
}
