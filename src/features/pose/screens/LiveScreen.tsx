import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Pressable, Text, View } from 'react-native';
import {
  Delegate,
  type DetectionError,
  MediapipeCamera,
  type PoseDetectionResultBundle,
  RunningMode,
  usePoseDetection,
  type ViewCoordinator,
} from 'react-native-mediapipe-posedetection';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { useCameraPermission } from 'react-native-vision-camera';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import { useFocusEffect } from 'expo-router';

import { useTranslate } from '@/localization/utils';
import Button from '@/shared/components/Button';
import { ms } from '@/shared/utils';
import { TextStyles } from '@/theme';

import { type OverlayPoint, SkeletonOverlay } from '../components/SkeletonOverlay';
import { StatTile } from '../components/StatTile';
import { EXERCISE_JOINTS, EXERCISES, LANDMARK_COUNT, LIVE_MODEL } from '../constants';
import { useFpsMeter, usePoseSettings, usePoseSettingsActions } from '../hooks';
import {
  averageVisibility,
  exerciseAngle,
  INITIAL_REP_STATE,
  nextRepState,
  type RepState,
} from '../utils/geometry';

/** Mounts the camera only while this tab is focused and the app is in the foreground. */
function useCameraActive(): boolean {
  const [focused, setFocused] = useState(false);
  const [foreground, setForeground] = useState(AppState.currentState === 'active');

  useFocusEffect(
    useCallback(() => {
      setFocused(true);
      const sub = AppState.addEventListener('change', (s) => setForeground(s === 'active'));
      return () => {
        setFocused(false);
        sub.remove();
      };
    }, []),
  );

  return focused && foreground;
}

export function LiveScreen() {
  const t = useTranslate();
  const { theme } = useUnistyles();
  const { hasPermission, requestPermission } = useCameraPermission();
  const isActive = useCameraActive();

  const { delegate, camera, exercise, fpsLimit, showSkeleton } = usePoseSettings();
  const { toggleCamera, setExercise, setShowSkeleton } = usePoseSettingsActions();

  const [people, setPeople] = useState<OverlayPoint[][]>([]);
  const [confidence, setConfidence] = useState(0);
  const [repState, setRepState] = useState<RepState>(INITIAL_REP_STATE);
  const [error, setError] = useState<string | null>(null);
  const { fps, tick } = useFpsMeter();

  // The rep state machine runs on every result, so keep the latest values in
  // refs instead of re-creating the callback each frame.
  const repRef = useRef<RepState>(INITIAL_REP_STATE);
  const exerciseRef = useRef(exercise);
  useEffect(() => {
    exerciseRef.current = exercise;
  }, [exercise]);

  const onResults = useCallback(
    (result: PoseDetectionResultBundle, vc: ViewCoordinator) => {
      tick();
      const persons = result.results[0]?.landmarks ?? [];
      const first = persons[0];
      if (!first) {
        setPeople([]);
        setConfidence(0);
        return;
      }
      const frameDims = vc.getFrameDims(result);
      setPeople(
        persons.map((landmarks) =>
          landmarks.map((lm) => ({
            ...vc.convertPoint(frameDims, lm),
            visibility: lm.visibility ?? 1,
          })),
        ),
      );
      setConfidence(averageVisibility(first));

      const next = nextRepState(
        repRef.current,
        exerciseAngle(first, exerciseRef.current),
        exerciseRef.current,
      );
      if (next !== repRef.current) {
        repRef.current = next;
        setRepState(next);
      }
    },
    [tick],
  );

  const onError = useCallback((e: DetectionError) => setError(e.message), []);

  const solution = usePoseDetection({ onResults, onError }, RunningMode.LIVE_STREAM, LIVE_MODEL, {
    numPoses: 1,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
    delegate: delegate === 'GPU' ? Delegate.GPU : Delegate.CPU,
    fpsMode: fpsLimit,
  });

  const resetReps = () => {
    repRef.current = INITIAL_REP_STATE;
    setRepState(INITIAL_REP_STATE);
  };

  const cycleExercise = () => {
    const next = EXERCISES[(EXERCISES.indexOf(exercise) + 1) % EXERCISES.length];
    setExercise(next);
    resetReps();
  };

  if (!hasPermission) {
    return (
      <View style={styles.permission}>
        <Ionicons color={theme.colors.primary} name="body-outline" size={ms(64)} />
        <Text style={[TextStyles.h2, styles.permissionTitle]}>{t('pose.permission_title')}</Text>
        <Text style={[TextStyles.body, styles.permissionBody]}>{t('pose.permission_body')}</Text>
        <Button title={t('pose.grant_permission')} onPress={requestPermission} />
        <Pressable style={styles.settingsLink} onPress={() => Linking.openSettings()}>
          <Text style={[TextStyles.bodySmall, styles.link]}>{t('pose.open_settings')}</Text>
        </Pressable>
      </View>
    );
  }

  const phaseLabel =
    repState.phase === 'unknown' ? '—' : t(repState.phase === 'up' ? 'pose.up' : 'pose.down');
  const tracking = people.length > 0;
  const joints = EXERCISE_JOINTS[exercise];

  return (
    <View style={styles.container}>
      {isActive ? (
        <MediapipeCamera
          activeCamera={camera}
          resizeMode="cover"
          solution={solution}
          style={styles.camera}
        />
      ) : null}

      {showSkeleton && isActive ? (
        <SkeletonOverlay highlight={[...joints.left, ...joints.right]} people={people} />
      ) : null}

      <View style={styles.topBar}>
        <View style={styles.badge}>
          <View style={[styles.dot, tracking ? styles.dotLive : styles.dotIdle]} />
          <Text style={[TextStyles.bodySmallSemiBold, styles.badgeText]}>
            {t('pose.live_badge')}
          </Text>
        </View>
        <Text style={[TextStyles.caption, styles.subtle]}>
          {t('pose.landmarks_info', { count: LANDMARK_COUNT, delegate })}
        </Text>
      </View>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={[TextStyles.bodySmall, styles.errorText]}>{error}</Text>
        </View>
      ) : null}

      <View style={styles.panel}>
        <View style={styles.statsRow}>
          <StatTile accent label={t('pose.reps')} value={String(repState.reps).padStart(2, '0')} />
          <StatTile label={t('pose.phase')} value={phaseLabel} />
          <StatTile label={t('pose.conf')} value={tracking ? confidence.toFixed(2) : '—'} />
          <StatTile label={t('pose.fps')} value={`~${fps}`} />
        </View>

        <View style={styles.controls}>
          <Pressable
            accessibilityLabel={t('pose.exercise')}
            accessibilityRole="button"
            style={styles.chip}
            onPress={cycleExercise}
          >
            <Ionicons color={theme.colors.white} name="barbell-outline" size={ms(18)} />
            <Text style={[TextStyles.bodySmallSemiBold, styles.chipText]}>
              {t(`pose.exercises.${exercise}`)}
            </Text>
          </Pressable>
          <View style={styles.iconRow}>
            <IconButton icon="refresh" label={t('pose.reset')} onPress={resetReps} />
            <IconButton
              icon={showSkeleton ? 'eye-outline' : 'eye-off-outline'}
              label={t('pose.toggle_skeleton')}
              onPress={() => setShowSkeleton(!showSkeleton)}
            />
            <IconButton
              icon="camera-reverse-outline"
              label={t('pose.flip_camera')}
              onPress={toggleCamera}
            />
          </View>
        </View>
      </View>
    </View>
  );
}

function IconButton({
  icon,
  label,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      hitSlop={8}
      style={styles.iconButton}
      onPress={onPress}
    >
      <Ionicons color="#ffffff" name={icon} size={ms(22)} />
    </Pressable>
  );
}

const styles = StyleSheet.create((theme, rt) => ({
  container: {
    flex: 1,
    backgroundColor: theme.colors.black,
  },
  camera: {
    flex: 1,
  },
  permission: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: ms(24),
    gap: ms(12),
    backgroundColor: theme.colors.background,
  },
  permissionTitle: {
    color: theme.colors.typography,
    textAlign: 'center',
  },
  permissionBody: {
    color: theme.colors.textGray,
    textAlign: 'center',
    marginBottom: ms(12),
  },
  settingsLink: {
    padding: ms(8),
  },
  link: {
    color: theme.colors.primary,
  },
  topBar: {
    position: 'absolute',
    top: rt.insets.top + ms(8),
    left: ms(16),
    right: ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    paddingVertical: ms(6),
    paddingHorizontal: ms(12),
    borderRadius: ms(20),
    backgroundColor: 'rgba(0,0,0,0.55)',
  },
  dot: {
    width: ms(8),
    height: ms(8),
    borderRadius: ms(4),
  },
  dotLive: {
    backgroundColor: theme.colors.green,
  },
  dotIdle: {
    backgroundColor: theme.colors.grey,
  },
  badgeText: {
    color: theme.colors.white,
  },
  subtle: {
    color: theme.colors.white,
    paddingVertical: ms(4),
    paddingHorizontal: ms(10),
    borderRadius: ms(12),
    backgroundColor: 'rgba(0,0,0,0.55)',
    overflow: 'hidden',
  },
  errorBox: {
    position: 'absolute',
    top: rt.insets.top + ms(56),
    left: ms(16),
    right: ms(16),
    padding: ms(10),
    borderRadius: ms(10),
    backgroundColor: 'rgba(220,53,69,0.9)',
  },
  errorText: {
    color: theme.colors.white,
  },
  panel: {
    position: 'absolute',
    left: ms(12),
    right: ms(12),
    bottom: ms(12),
    padding: ms(12),
    gap: ms(12),
    borderRadius: ms(18),
    backgroundColor: 'rgba(0,0,0,0.6)',
  },
  statsRow: {
    flexDirection: 'row',
    gap: ms(8),
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: ms(6),
    paddingVertical: ms(8),
    paddingHorizontal: ms(14),
    borderRadius: ms(20),
    backgroundColor: theme.colors.primary,
  },
  chipText: {
    color: theme.colors.onPrimary,
  },
  iconRow: {
    flexDirection: 'row',
    gap: ms(8),
  },
  iconButton: {
    width: ms(40),
    height: ms(40),
    borderRadius: ms(20),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.12)',
  },
}));
