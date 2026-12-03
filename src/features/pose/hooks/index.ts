import { useShallow } from 'zustand/react/shallow';

import { usePoseSettingsStore } from '../store/usePoseSettingsStore';

export { useFpsMeter } from './useFpsMeter';

/** Persisted pose settings (delegate, camera, exercise, FPS limit, overlay). */
export const usePoseSettings = () =>
  usePoseSettingsStore(
    useShallow((s) => ({
      delegate: s.delegate,
      camera: s.camera,
      exercise: s.exercise,
      fpsLimit: s.fpsLimit,
      showSkeleton: s.showSkeleton,
    })),
  );

export const usePoseSettingsActions = () =>
  usePoseSettingsStore(
    useShallow((s) => ({
      setDelegate: s.setDelegate,
      setCamera: s.setCamera,
      toggleCamera: s.toggleCamera,
      setExercise: s.setExercise,
      setFpsLimit: s.setFpsLimit,
      setShowSkeleton: s.setShowSkeleton,
    })),
  );
