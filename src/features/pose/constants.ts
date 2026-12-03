import { KnownPoseLandmarks } from 'react-native-mediapipe-posedetection';

// Model files live in `assets/models/` and are copied into the native projects
// by the react-native-mediapipe-posedetection config plugin during prebuild.
// `yarn models` downloads them (it also runs on postinstall).
export const LIVE_MODEL = 'pose_landmarker_lite.task';
export const PHOTO_MODEL = 'pose_landmarker_full.task';

export const LANDMARK_COUNT = 33;

// A landmark counts as "seen" above this visibility score.
export const VISIBILITY_THRESHOLD = 0.5;

export const SKELETON_COLORS = {
  bone: '#a9fef7',
  joint: '#fe428e',
  jointActive: '#62EA9F',
} as const;

const L = KnownPoseLandmarks;

/** Joints whose angle drives each exercise: [first, vertex, last] for each body side. */
export const EXERCISE_JOINTS = {
  squat: {
    left: [L.leftHip, L.leftKnee, L.leftAnkle],
    right: [L.rightHip, L.rightKnee, L.rightAnkle],
  },
  curl: {
    left: [L.leftShoulder, L.leftElbow, L.leftWrist],
    right: [L.rightShoulder, L.rightElbow, L.rightWrist],
  },
  pushup: {
    left: [L.leftShoulder, L.leftElbow, L.leftWrist],
    right: [L.rightShoulder, L.rightElbow, L.rightWrist],
  },
} as const;

export type Exercise = keyof typeof EXERCISE_JOINTS;

export const EXERCISES: Exercise[] = ['squat', 'curl', 'pushup'];

/**
 * Angle thresholds in degrees. A rep is one trip from the `up` phase into the
 * `down` phase and back. For a curl the "down" phase is the flexed arm.
 * The gap between the two thresholds is hysteresis, so jitter around a single
 * value never double-counts.
 */
export const EXERCISE_THRESHOLDS: Record<Exercise, { up: number; down: number }> = {
  squat: { up: 160, down: 100 },
  curl: { up: 150, down: 50 },
  pushup: { up: 155, down: 95 },
};
