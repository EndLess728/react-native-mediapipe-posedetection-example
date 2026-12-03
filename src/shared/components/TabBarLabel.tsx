import React from 'react';
import { Text } from 'react-native';

import type { TxKeyPath } from '@/localization/utils';
import { useTranslate } from '@/localization/utils';
import { NAVIGATION } from '@/shared/constants';
import { TextStyles } from '@/theme';

const tabLabel: Record<string, TxKeyPath> = {
  [NAVIGATION.live]: 'tabs.live',
  [NAVIGATION.photo]: 'tabs.photo',
  [NAVIGATION.settings]: 'tabs.settings',
};

interface TabBarLabelProps {
  color: string;
  routeName: string;
}

export function TabBarLabel({ color, routeName }: TabBarLabelProps) {
  const t = useTranslate();

  return <Text style={[TextStyles.caption, { color }]}>{t(tabLabel[routeName])}</Text>;
}
