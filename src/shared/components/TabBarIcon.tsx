import React from 'react';
import { Ionicons } from '@react-native-vector-icons/ionicons';

import { NAVIGATION } from '@/shared/constants';
import { ms } from '@/shared/utils';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const tabIcon: Record<string, IconName> = {
  [NAVIGATION.live]: 'body-outline',
  [NAVIGATION.photo]: 'image-outline',
  [NAVIGATION.settings]: 'settings-outline',
};

interface TabBarIconProps {
  color: string;
  routeName: string;
}

export function TabBarIcon({ color, routeName }: TabBarIconProps) {
  return <Ionicons color={color} name={tabIcon[routeName] ?? 'ellipse-outline'} size={ms(24)} />;
}
