# RahiSangeet

Offline-first personal music player built with Expo Router. The app imports audio files selected from the device, saves private copies in app storage, and stores library and directory metadata in SQLite.

## Phase 1

- Activity directories: Gym, Running, Study, Relaxed, and Sleep
- 49 bundled offline tracks preassigned as 10 songs per default directory (Tere Sang Yaara appears in both Relaxed and Sleep)
- Import, categorize, play, and remove local audio files
- Background playback and lock-screen controls through `expo-audio`
- Playback queue, seek, shuffle, and repeat controls

On first launch, bundled tracks are copied to app document storage and seeded into SQLite once. The starter audio pack is about 200 MB; installed app size will increase accordingly.

## Run on a phone

For development, start Expo and open the QR code with Expo Go:

```sh
npx @expo/agent-cli dev --android
```

For an installable Android APK, sign in to Expo and run:

```sh
npx eas-cli@latest build --platform android --profile preview
```

The build page provides a download link for the APK. It can be shared directly or attached to a GitHub Release. A GitHub source folder by itself is not an installable app. iOS distribution uses TestFlight, the App Store, or an ad hoc build tied to registered devices.

The web build can be deployed to a web host, but it is a browser app and does not provide the full native background audio experience.
