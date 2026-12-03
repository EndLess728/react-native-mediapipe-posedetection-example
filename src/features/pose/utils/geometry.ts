import type { Landmark } from 'react-native-mediapipe-posedetection';

import {
  type Exercise,
  EXERCISE_JOINTS,
  EXERCISE_THRESHOLDS,
  VISIBILITY_THRESHOLD,
} from '../constants';

export type Phase = 'up' | 'down' | 'unknown';

export interface RepState {
  reps: number;
  phase: Phase;
}

export const INITIAL_REP_STATE: RepState = { reps: 0, phase: 'unknown' };

const visibilityOf = (lm: Landmark | undefined): number => lm?.visibility ?? 0;

/** Angle at `b` formed by a→b→c, in degrees (0–180). */
export function jointAngle(a: Landmark, b: Landmark, c: Landmark): number {
  const radians = Math.atan2(c.y - b.y, c.x - b.x) - Math.atan2(a.y - b.y, a.x - b.x);
  let degrees = Math.abs((radians * 180) / Math.PI);
  if (degrees > 180) degrees = 360 - degrees;
  return degrees;
}

/** Mean visibility of all landmarks, as shown in the "Conf" readout. */
export function averageVisibility(landmarks: Landmark[]): number {
  if (landmarks.length === 0) return 0;
  const sum = landmarks.reduce((acc, lm) => acc + visibilityOf(lm), 0);
  return sum / landmarks.length;
}

/**
 * The tracked joint angle for an exercise, taken from whichever body side the
 * camera sees better. Returns `null` when neither side is visible enough.
 */
export function exerciseAngle(landmarks: Landmark[], exercise: Exercise): number | null {
  const { left, right } = EXERCISE_JOINTS[exercise];
  const sideScore = (idx: readonly number[]) =>
    Math.min(...idx.map((i) => visibilityOf(landmarks[i])));

  const leftScore = sideScore(left);
  const rightScore = sideScore(right);
  const best = leftScore >= rightScore ? left : right;
  if (Math.max(leftScore, rightScore) < VISIBILITY_THRESHOLD) return null;

  const [a, b, c] = best.map((i) => landmarks[i]);
  return jointAngle(a, b, c);
}

/**
 * Advances the rep counter state machine with a new angle reading.
 * A rep is counted when the user returns to `up` after reaching `down`.
 */
export function nextRepState(state: RepState, angle: number | null, exercise: Exercise): RepState {
  if (angle === null) return state;
  const { up, down } = EXERCISE_THRESHOLDS[exercise];
  // For a curl the extended arm (large angle) is the resting "up" position,
  // so the comparison direction is the same for every exercise.
  if (angle <= down && state.phase !== 'down') {
    return { ...state, phase: 'down' };
  }
  if (angle >= up && state.phase !== 'up') {
    return {
      phase: 'up',
      reps: state.phase === 'down' ? state.reps + 1 : state.reps,
    };
  }
  return state;
}
