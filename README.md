# RahiSangeet

Offline-first personal music player built with Expo Router. The app imports audio files selected from the device, saves private copies in app storage, and stores library and directory metadata in SQLite.

## Phase 1

- Activity directories: Gym, Running, Study, Relaxed, and Sleep
- Import, categorize, play, and remove local audio files
- Background playback and lock-screen controls through `expo-audio`
- Playback queue, seek, shuffle, and repeat controls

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
