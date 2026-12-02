import { useFocusEffect } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { radius, spacing, useTheme } from '@/constants/theme';
import { createCategory, deleteCategory, listCategories } from '@/db/repositories/categories';
import type { Category } from '@/types';

export default function CategoriesScreen() {
  const db = useSQLiteContext();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [categories, setCategories] = useState<Category[]>([]);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#0A84FF');

  const refresh = useCallback(() => {
    listCategories(db).then(setCategories);
  }, [db]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  async function save() {
    const trimmed = name.trim();
    if (!trimmed) return;
    await createCategory(db, { name: trimmed, color, symbol: null });
    setName('');
    setOpen(false);
    refresh();
  }

  function remove(category: Category) {
    void deleteCategory(db, category.id).then(refresh);
  }

  const colorsPool = ['#0A84FF', '#FF9F0A', '#30D158', '#FF375F', '#BF5AF2', '#5E5CE6', '#FFB340', '#64D2FF'];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.md }]}
      >
        {categories.map((category) => (
          <View key={category.id} style={[styles.row, { backgroundColor: colors.card }]}>
            <View style={[styles.dot, { backgroundColor: category.color }]} />
            <Text style={[styles.name, { color: colors.text }]}>{category.name}</Text>
            {category.isCustom ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => remove(category)}
                hitSlop={8}
              >
                <Text style={[styles.remove, { color: colors.danger }]}>Supprimer</Text>
              </Pressable>
            ) : (
              <Text style={[styles.badge, { color: colors.secondaryText }]}>Par défaut</Text>
            )}
          </View>
        ))}

        <Pressable
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          style={[styles.add, { backgroundColor: colors.accent }]}
        >
          <Text style={styles.addText}>+ Ajouter une catégorie</Text>
        </Pressable>
      </ScrollView>

      <Modal
        visible={open}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setOpen(false)}
      >
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Nouvelle catégorie</Text>
            <Pressable accessibilityRole="button" onPress={() => setOpen(false)}>
              <Text style={[styles.close, { color: colors.accent }]}>Fermer</Text>
            </Pressable>
          </View>

          <View style={styles.sheetBody}>
            <Text style={[styles.fieldLabel, { color: colors.secondaryText }]}>Nom</Text>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Ex. Animaux"
              placeholderTextColor={colors.secondaryText}
              style={[styles.input, { backgroundColor: colors.card, color: colors.text }]}
            />

            <Text style={[styles.fieldLabel, { color: colors.secondaryText }]}>Couleur</Text>
            <View style={styles.colorRow}>
              {colorsPool.map((c) => (
                <Pressable
                  key={c}
                  accessibilityRole="button"
                  onPress={() => setColor(c)}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: c },
                    color === c && styles.colorSelected,
                  ]}
                />
              ))}
            </View>

            <Pressable
              accessibilityRole="button"
              onPress={save}
              style={[styles.save, { backgroundColor: colors.accent }]}
            >
              <Text style={styles.saveText}>Enregistrer</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl * 2,
    gap: spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  dot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  name: {
    flex: 1,
    fontSize: 16,
  },
  remove: {
    fontSize: 15,
    fontWeight: '600',
  },
  badge: {
    fontSize: 13,
  },
  add: {
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.sm,
  },
  addText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  sheet: {
    flex: 1,
  },
  sheetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  close: {
    fontSize: 16,
    fontWeight: '600',
  },
  sheetBody: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '600',
    marginTop: spacing.sm,
  },
  input: {
    minHeight: 46,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 17,
  },
  colorRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  colorSwatch: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  colorSelected: {
    borderWidth: 3,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  save: {
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
  },
});
