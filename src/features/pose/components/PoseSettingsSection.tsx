import React from 'react';
import { Linking, Pressable, Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { useTranslate } from '@/localization/utils';
import { ms } from '@/shared/utils';
import { TextStyles } from '@/theme';

import { EXERCISES } from '../constants';
import { usePoseSettings, usePoseSettingsActions } from '../hooks';
import type { DelegateName, FpsLimit } from '../store/usePoseSettingsStore';
import { SegmentedControl } from './SegmentedControl';

const PACKAGE_URL = 'https://github.com/EndLess728/react-native-mediapipe-posedetection';

export function PoseSettingsSection() {
  const t = useTranslate();
  const { delegate, exercise, fpsLimit } = usePoseSettings();
  const { setDelegate, setExercise, setFpsLimit } = usePoseSettingsActions();

  return (
    <View style={styles.section}>
      <Row hint={t('pose.delegate_hint')} label={t('pose.delegate')}>
        <SegmentedControl<DelegateName>
          options={[
            { value: 'GPU', label: 'GPU' },
            { value: 'CPU', label: 'CPU' },
          ]}
          value={delegate}
          onChange={setDelegate}
        />
      </Row>

      <Row hint={t('pose.fps_limit_hint')} label={t('pose.fps_limit')}>
        <SegmentedControl<FpsLimit>
          options={[
            { value: 'none', label: t('pose.fps_none') },
            { value: 15, label: '15' },
            { value: 10, label: '10' },
          ]}
          value={fpsLimit}
          onChange={setFpsLimit}
        />
      </Row>

      <Row label={t('pose.exercise')}>
        <SegmentedControl
          options={EXERCISES.map((e) => ({ value: e, label: t(`pose.exercises.${e}`) }))}
          value={exercise}
          onChange={setExercise}
        />
      </Row>

      <Pressable accessibilityRole="link" onPress={() => Linking.openURL(PACKAGE_URL)}>
        <Text style={[TextStyles.bodySmall, styles.link]}>{t('pose.package_link')}</Text>
      </Pressable>
    </View>
  );
}

function Row({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.row}>
      <Text style={[TextStyles.bodySemiBold, styles.label]}>{label}</Text>
      {hint ? <Text style={[TextStyles.caption, styles.hint]}>{hint}</Text> : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  section: {
    width: '100%',
    gap: ms(20),
  },
  row: {
    gap: ms(6),
  },
  label: {
    color: theme.colors.typography,
  },
  hint: {
    color: theme.colors.textGray,
    marginBottom: ms(4),
  },
  link: {
    color: theme.colors.primary,
  },
}));
