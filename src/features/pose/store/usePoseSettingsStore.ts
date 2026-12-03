import type { CameraPosition } from 'react-native-vision-camera';

import { createPersistedStore } from '@/store/createPersistedStore';

import type { Exercise } from '../constants';

export type DelegateName = 'GPU' | 'CPU';
export type FpsLimit = 'none' | 15 | 10;

export interface PoseSettingsState {
  delegate: DelegateName;
  camera: CameraPosition;
  exercise: Exercise;
  fpsLimit: FpsLimit;
  showSkeleton: boolean;
  setDelegate: (delegate: DelegateName) => void;
  setCamera: (camera: CameraPosition) => void;
  toggleCamera: () => void;
  setExercise: (exercise: Exercise) => void;
  setFpsLimit: (fpsLimit: FpsLimit) => void;
  setShowSkeleton: (show: boolean) => void;
}

// Private to the pose feature — everything else goes through `../hooks`.
export const usePoseSettingsStore = createPersistedStore<PoseSettingsState>(
  'pose-settings',
  (set) => ({
    delegate: 'GPU',
    camera: 'front',
    exercise: 'squat',
    fpsLimit: 'none',
    showSkeleton: true,
    setDelegate: (delegate) => set({ delegate }),
    setCamera: (camera) => set({ camera }),
    toggleCamera: () => set((s) => ({ camera: s.camera === 'front' ? 'back' : 'front' })),
    setExercise: (exercise) => set({ exercise }),
    setFpsLimit: (fpsLimit) => set({ fpsLimit }),
    setShowSkeleton: (showSkeleton) => set({ showSkeleton }),
  }),
  {
    // Persist values only, not the setters.
    partialize: ({ delegate, camera, exercise, fpsLimit, showSkeleton }) =>
      ({ delegate, camera, exercise, fpsLimit, showSkeleton }) as PoseSettingsState,
  },
);
