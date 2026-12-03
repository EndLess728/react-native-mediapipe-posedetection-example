import type { Landmark } from 'react-native-mediapipe-posedetection';

import {
  averageVisibility,
  exerciseAngle,
  INITIAL_REP_STATE,
  jointAngle,
  nextRepState,
  type RepState,
} from '../geometry';

jest.mock('react-native-mediapipe-posedetection', () => ({
  KnownPoseLandmarks: {
    leftShoulder: 11,
    rightShoulder: 12,
    leftElbow: 13,
    rightElbow: 14,
    leftWrist: 15,
    rightWrist: 16,
    leftHip: 23,
    rightHip: 24,
    leftKnee: 25,
    rightKnee: 26,
    leftAnkle: 27,
    rightAnkle: 28,
  },
}));

const lm = (x: number, y: number, visibility = 1): Landmark => ({ x, y, z: 0, visibility });

describe('jointAngle', () => {
  it('returns 180 for a straight line', () => {
    expect(jointAngle(lm(0, 0), lm(0, 1), lm(0, 2))).toBeCloseTo(180);
  });

  it('returns 90 for a right angle', () => {
    expect(jointAngle(lm(0, 0), lm(0, 1), lm(1, 1))).toBeCloseTo(90);
  });
});

describe('averageVisibility', () => {
  it('averages visibility and treats missing values as 0', () => {
    expect(averageVisibility([lm(0, 0, 1), { x: 0, y: 0, z: 0 }])).toBe(0.5);
    expect(averageVisibility([])).toBe(0);
  });
});

describe('exerciseAngle', () => {
  const body = (visibility: number) => {
    const points: Landmark[] = Array.from({ length: 33 }, () => lm(0, 0, 0));
    // Left leg bent at 90°.
    points[23] = lm(0, 0, visibility);
    points[25] = lm(0, 1, visibility);
    points[27] = lm(1, 1, visibility);
    return points;
  };

  it('uses the visible side', () => {
    expect(exerciseAngle(body(0.9), 'squat')).toBeCloseTo(90);
  });

  it('returns null when nothing is visible enough', () => {
    expect(exerciseAngle(body(0.2), 'squat')).toBeNull();
  });
});

describe('nextRepState', () => {
  const run = (angles: (number | null)[]): RepState =>
    angles.reduce<RepState>((s, a) => nextRepState(s, a, 'squat'), INITIAL_REP_STATE);

  it('counts a rep on the way back up', () => {
    expect(run([170, 90, 170])).toEqual({ reps: 1, phase: 'up' });
  });

  it('ignores jitter between thresholds', () => {
    expect(run([170, 130, 150, 130, 170])).toEqual({ reps: 0, phase: 'up' });
  });

  it('needs a down phase before a rep counts', () => {
    expect(run([170, 170])).toEqual({ reps: 0, phase: 'up' });
    expect(run([90, 170])).toEqual({ reps: 1, phase: 'up' });
  });

  it('keeps state when the angle is unknown', () => {
    expect(run([170, 90, null])).toEqual({ reps: 0, phase: 'down' });
  });
});
