import React from 'react';
import { Text, View } from 'react-native';
import { StyleSheet } from 'react-native-unistyles';

import { ms } from '@/shared/utils';
import { TextStyles } from '@/theme';

interface StatTileProps {
  label: string;
  value: string;
  accent?: boolean;
}

export function StatTile({ label, value, accent = false }: StatTileProps) {
  return (
    <View style={styles.tile}>
      <Text style={[TextStyles.caption, styles.label]}>{label}</Text>
      <Text style={[TextStyles.h3, styles.value, accent && styles.accent]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create((theme) => ({
  tile: {
    flex: 1,
    paddingVertical: ms(8),
    paddingHorizontal: ms(10),
    borderRadius: ms(12),
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  label: {
    color: 'rgba(255,255,255,0.6)',
  },
  value: {
    color: theme.colors.white,
    fontVariant: ['tabular-nums'],
  },
  accent: {
    color: theme.colors.green,
  },
}));
