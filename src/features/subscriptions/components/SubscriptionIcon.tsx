import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { useTheme } from '@/constants/theme';
import type { Category, Subscription } from '@/types';
import { iconSource } from '../icons';

function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

interface SubscriptionIconProps {
  subscription: Subscription;
  category?: Category;
  size: number;
}

export function SubscriptionIcon({ subscription, category, size }: SubscriptionIconProps) {
  const { colors } = useTheme();
  const source = iconSource(subscription.iconPath);

  if (source) {
    return (
      <Image
        source={{ uri: source }}
        style={{ width: size, height: size, borderRadius: size / 2 }}
        contentFit="cover"
      />
    );
  }

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: category?.color ?? colors.accent,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text style={{ color: '#FFFFFF', fontSize: size * 0.36, fontWeight: '700' }}>
        {initials(subscription.name)}
      </Text>
    </View>
  );
}
