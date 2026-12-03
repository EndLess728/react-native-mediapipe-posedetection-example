# react-native-mediapipe-posedetection example

[![Build](https://github.com/EndLess728/react-native-mediapipe-posedetection-example/actions/workflows/build.yml/badge.svg)](https://github.com/EndLess728/react-native-mediapipe-posedetection-example/actions/workflows/build.yml)
[![npm](https://img.shields.io/npm/v/react-native-mediapipe-posedetection?color=orange&logo=npm)](https://www.npmjs.com/package/react-native-mediapipe-posedetection)

A real Expo app built on [`react-native-mediapipe-posedetection`](https://github.com/EndLess728/react-native-mediapipe-posedetection): live 33-point body tracking from the camera, a skeleton overlay, an on-device rep counter, and pose detection on photos.

**[⬇️ Download the latest APK / IPA](https://github.com/EndLess728/react-native-mediapipe-posedetection-example/releases/latest)**

## What's in the app

| Tab | What it shows | Package API used |
|---|---|---|
| **Live** | Camera feed with skeleton overlay, reps, UP/DOWN phase, average landmark confidence and detection FPS. Squat, bicep curl and push-up counters. Flip camera, hide skeleton, reset reps. | `usePoseDetection` (LIVE_STREAM), `MediapipeCamera`, `ViewCoordinator`, `KnownPoseLandmarks`, `KnownPoseLandmarkConnections` |
| **Photo** | Pick or take a photo and detect up to 3 people with the full model, with inference time. | `PoseDetectionOnImage` |
| **Settings** | GPU / CPU delegate, frame limit (`fpsMode`), exercise, language. Saved between launches. | `Delegate`, `fpsMode` |

Everything runs on-device. Nothing is uploaded.

## Install a test build

Grab the files from [Releases](https://github.com/EndLess728/react-native-mediapipe-posedetection-example/releases/latest):

- **Android:** open the `.apk` on your phone and allow installing unknown apps. It's a release build signed with a debug key.
- **iOS device:** the `.ipa` is unsigned. Install it with [AltStore](https://altstore.io) or [Sideloadly](https://sideloadly.io), which re-sign it with your Apple ID.

## How the builds are made

[`.github/workflows/build.yml`](.github/workflows/build.yml) runs on GitHub-hosted runners, with no signing secrets:

| Trigger | Result |
|---|---|
| PR to `main` | Lint, type-check and tests, then an APK and an unsigned IPA as workflow artifacts |
| Push to `main` | Same, and if `package.json`'s version has no release yet, publishes release `v<version>` with both files |
| Push a `v*` tag | Same builds, attached to that tag's release |
| Manual | Actions → Build → Run workflow |

To publish a new release, bump `version` in `package.json` and push to `main`. The Android job takes about 20 minutes and the iOS archive about 70 (Intel macOS runners).

## Run it locally

Requires Node 22.13+, Xcode 26.4+ and/or Android Studio. Use a real device for the Live tab.

```bash
git clone https://github.com/EndLess728/react-native-mediapipe-posedetection-example.git
cd react-native-mediapipe-posedetection-example
yarn install                 # also downloads the MediaPipe models
yarn android:development     # or: yarn ios:development
```

`yarn install` runs `yarn models`, which downloads `pose_landmarker_lite.task` (live) and `pose_landmarker_full.task` (photos) into `assets/models/`. They're gitignored. The package's Expo config plugin copies them into the native projects at prebuild.

## Using the package in your own app

The pieces that matter are small:

```ts
// app.config.ts
plugins: [
  ['react-native-vision-camera', { cameraPermissionText: '…', enableMicrophonePermission: false }],
  ['react-native-mediapipe-posedetection', { assetsPaths: ['./assets/models/'] }],
];
```

```js
// babel.config.js — worklets-core before Reanimated's worklets plugin
plugins: ['react-native-worklets-core/plugin', 'react-native-worklets/plugin'];
```

```tsx
const solution = usePoseDetection(
  {
    onResults: (result, vc) => {
      const person = result.results[0]?.landmarks[0];
      if (!person) return;
      const frame = vc.getFrameDims(result);
      const points = person.map((lm) => vc.convertPoint(frame, lm)); // view coordinates
    },
    onError: (e) => console.warn(e.message),
  },
  RunningMode.LIVE_STREAM,
  'pose_landmarker_lite.task',
  { delegate: Delegate.GPU, fpsMode: 'none' },
);

return <MediapipeCamera activeCamera="front" solution={solution} style={{ flex: 1 }} />;
```

Code map:

```
src/features/pose/
├── screens/LiveScreen.tsx        # camera + overlay + rep counter
├── screens/PhotoScreen.tsx       # PoseDetectionOnImage
├── components/SkeletonOverlay.tsx
├── utils/geometry.ts             # joint angles + rep state machine (unit tested)
├── constants.ts                  # models, exercise joints, thresholds
└── store/usePoseSettingsStore.ts # persisted settings (Zustand + MMKV)
```

The rep counter takes the hip–knee–ankle angle (squat) or shoulder–elbow–wrist angle (curl, push-up) from whichever side of the body is more visible, and counts a rep each time it goes below the "down" threshold and back above "up". The gap between the thresholds stops jitter from double counting. Tune them in `constants.ts`.

## Stack

Generated with [`create-expo-boilerplate`](https://www.npmjs.com/package/create-expo-boilerplate) ([docs](https://endless728.github.io/react-native-expo-boilerplate/)): Expo SDK 58, React Native 0.88 (New Architecture), Expo Router, Zustand + MMKV, Unistyles, i18next (English, Spanish, Arabic). Camera: `react-native-vision-camera` 4 with `react-native-worklets-core`.

| Task | Command |
|---|---|
| Run on a device | `yarn android:development` · `yarn ios:development` |
| Local release APK | `yarn build:android:production` |
| Quality | `yarn lint` · `yarn type-check` · `yarn test` |
| Re-download models | `yarn models` |

### Patches

React Native 0.88 removed the legacy `RCTCxxBridge` class. `react-native-worklets-core` 1.6 and VisionCamera 4 still cast to it on iOS to reach the JS runtime, so the iOS build fails without a fix. [`patches/`](patches) adds a small shim, applied by `patch-package` on install: in bridgeless mode the module's bridge is an `RCTBridgeProxy`, which still implements `runtime` and `jsCallInvoker`. Android needs no patch.

## License

MIT © [EndLess728](https://github.com/EndLess728)
