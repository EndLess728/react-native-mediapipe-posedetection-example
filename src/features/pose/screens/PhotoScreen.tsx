import React, { useState } from 'react';
import { ActivityIndicator, Image, type LayoutChangeEvent, Text, View } from 'react-native';
import { Delegate, PoseDetectionOnImage } from 'react-native-mediapipe-posedetection';
import { StyleSheet, useUnistyles } from 'react-native-unistyles';
import { Ionicons } from '@react-native-vector-icons/ionicons';
import * as ImagePicker from 'expo-image-picker';

import { useTranslate } from '@/localization/utils';
import Button from '@/shared/components/Button';
import ScreenWrapper from '@/shared/components/ScreenWrapper';
import { ms } from '@/shared/utils';
import { TextStyles } from '@/theme';

import { type OverlayPoint, SkeletonOverlay } from '../components/SkeletonOverlay';
import { StatTile } from '../components/StatTile';
import { PHOTO_MODEL } from '../constants';
import { usePoseSettings } from '../hooks';

interface Picked {
  uri: string;
  width: number;
  height: number;
}

interface Detection {
  people: { x: number; y: number; visibility: number }[][];
  inferenceTime: number;
}

/** Where an image of `img` size lands inside `box` with resizeMode="contain". */
function containRect(
  img: { width: number; height: number },
  box: { width: number; height: number },
) {
  const scale = Math.min(box.width / img.width, box.height / img.height);
  const width = img.width * scale;
  const height = img.height * scale;
  return { x: (box.width - width) / 2, y: (box.height - height) / 2, width, height };
}

export function PhotoScreen() {
  const t = useTranslate();
  const { theme } = useUnistyles();
  const { delegate } = usePoseSettings();

  const [image, setImage] = useState<Picked | null>(null);
  const [detection, setDetection] = useState<Detection | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  const analyze = async (picked: Picked) => {
    setBusy(true);
    setError(null);
    setDetection(null);
    try {
      const result = await PoseDetectionOnImage(picked.uri, PHOTO_MODEL, {
        numPoses: 3,
        minPoseDetectionConfidence: 0.5,
        delegate: delegate === 'GPU' ? Delegate.GPU : Delegate.CPU,
      });
      setDetection({
        inferenceTime: result.inferenceTime,
        people: (result.results[0]?.landmarks ?? []).map((person) =>
          person.map((lm) => ({ x: lm.x, y: lm.y, visibility: lm.visibility ?? 1 })),
        ),
      });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const pick = async (source: 'library' | 'camera') => {
    const options: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], quality: 1 };
    if (source === 'camera') {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) return;
    }
    const res =
      source === 'camera'
        ? await ImagePicker.launchCameraAsync(options)
        : await ImagePicker.launchImageLibraryAsync(options);
    const asset = res.canceled ? undefined : res.assets[0];
    if (!asset) return;
    const picked = { uri: asset.uri, width: asset.width, height: asset.height };
    setImage(picked);
    await analyze(picked);
  };

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    setBox({ width, height });
  };

  const rect = image && box.width > 0 ? containRect(image, box) : null;
  const overlay: OverlayPoint[][] =
    rect && detection
      ? detection.people.map((person) =>
          person.map((p) => ({
            x: rect.x + p.x * rect.width,
            y: rect.y + p.y * rect.height,
            visibility: p.visibility,
          })),
        )
      : [];

  return (
    <ScreenWrapper style={styles.container}>
      <View style={styles.preview} onLayout={onLayout}>
        {image ? (
          <>
            <Image
              accessibilityIgnoresInvertColors
              resizeMode="contain"
              source={{ uri: image.uri }}
              style={styles.image}
            />
            <SkeletonOverlay jointRadius={4} people={overlay} strokeWidth={2.5} />
          </>
        ) : (
          <View style={styles.empty}>
            <Ionicons color={theme.colors.iconGray} name="image-outline" size={ms(56)} />
            <Text style={[TextStyles.body, styles.emptyText]}>{t('pose.photo_empty')}</Text>
          </View>
        )}
        {busy ? (
          <View style={styles.busy}>
            <ActivityIndicator color={theme.colors.white} size="large" />
          </View>
        ) : null}
      </View>

      {error ? <Text style={[TextStyles.bodySmall, styles.error]}>{error}</Text> : null}

      {detection ? (
        <View style={styles.stats}>
          <StatTile accent label={t('pose.people')} value={String(detection.people.length)} />
          <StatTile
            label={t('pose.inference')}
            value={`${Math.round(detection.inferenceTime)} ms`}
          />
          <StatTile label={t('pose.delegate')} value={delegate} />
        </View>
      ) : null}

      <View style={styles.actions}>
        <Button
          disabled={busy}
          style={styles.action}
          title={t('pose.pick_photo')}
          onPress={() => pick('library')}
        />
        <Button
          disabled={busy}
          style={styles.action}
          title={t('pose.take_photo')}
          type="secondary"
          onPress={() => pick('camera')}
        />
      </View>
    </ScreenWrapper>
  );
}

const styles = StyleSheet.create((theme) => ({
  container: {
    padding: ms(16),
    gap: ms(12),
  },
  preview: {
    flex: 1,
    borderRadius: ms(16),
    overflow: 'hidden',
    backgroundColor: theme.colors.black,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: ms(8),
    padding: ms(24),
  },
  emptyText: {
    color: theme.colors.iconGray,
    textAlign: 'center',
  },
  busy: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  error: {
    color: theme.colors.danger,
  },
  stats: {
    flexDirection: 'row',
    gap: ms(8),
    padding: ms(8),
    borderRadius: ms(14),
    backgroundColor: theme.colors.black,
  },
  actions: {
    flexDirection: 'row',
    gap: ms(12),
  },
  action: {
    flex: 1,
    width: undefined,
  },
}));
