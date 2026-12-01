import { Image } from 'expo-image';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { radius, spacing, useTheme } from '@/constants/theme';

const ICON_SIZE = 88;

interface IconPickerProps {
  uri: string | null;
  onChange: (uri: string | null) => void;
}

export function IconPicker({ uri, onChange }: IconPickerProps) {
  const { colors } = useTheme();

  async function pick() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });
    if (result.canceled) return;

    const asset = result.assets[0];
    const imageRef = await ImageManipulator.manipulate(asset.uri, {
      maxWidth: 256,
      maxHeight: 256,
    })
      .resize({ width: 256 })
      .renderAsync();
    const saved = await imageRef.saveAsync({ format: SaveFormat.PNG, compress: 1 });
    onChange(saved.uri);
  }

  return (
    <View style={styles.container}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choisir une icône"
        onPress={pick}
        style={[
          styles.preview,
          { backgroundColor: colors.muted, borderColor: colors.separator },
        ]}
      >
        {uri ? (
          <Image source={{ uri }} style={styles.image} contentFit="cover" />
        ) : (
          <Text style={[styles.placeholder, { color: colors.secondaryText }]}>+</Text>
        )}
      </Pressable>
      <Pressable accessibilityRole="button" onPress={pick}>
        <Text style={[styles.action, { color: colors.accent }]}>
          {uri ? 'Changer la photo' : 'Choisir une photo'}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  preview: {
    width: ICON_SIZE,
    height: ICON_SIZE,
    borderRadius: radius.full,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  image: {
    width: ICON_SIZE,
    height: ICON_SIZE,
  },
  placeholder: {
    fontSize: 36,
    fontWeight: '300',
  },
  action: {
    fontSize: 15,
    fontWeight: '600',
  },
});
