import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { Alert, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PickerField } from '@/components/ui/PickerField';
import { Segmented } from '@/components/ui/Segmented';
import type { SegmentOption } from '@/components/ui/Segmented';
import { CURRENCIES } from '@/constants/currencies';
import { radius, spacing, useTheme, useThemePreference } from '@/constants/theme';
import { eraseAllData, exportBackup, importBackup } from '@/features/backup/backup';
import { rebuildNotificationsFromDb, requestNotificationPermission } from '@/features/notifications/notifications';
import { useSettingsManager } from '@/features/settings/hooks';
import type { ReminderDays, ThemePreference } from '@/types';

const REMINDER_OPTIONS = [
  { label: 'Aucun', value: '' },
  { label: 'Le jour même', value: '0' },
  { label: '1 jour avant', value: '1' },
  { label: '3 jours avant', value: '3' },
  { label: '7 jours avant', value: '7' },
];

const THEME_OPTIONS: SegmentOption<ThemePreference>[] = [
  { value: 'system', label: 'Système' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

function SwitchRow({
  label,
  value,
  onValueChange,
}: {
  label: string;
  value: boolean;
  onValueChange: (value: boolean) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.switchRow}>
      <Text style={[styles.rowLabel, { color: colors.text }]}>{label}</Text>
      <Switch value={value} onValueChange={onValueChange} />
    </View>
  );
}

function LinkRow({
  label,
  onPress,
  danger = false,
}: {
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.linkRow, pressed && { opacity: 0.6 }]}
    >
      <Text style={[styles.rowLabel, { color: danger ? colors.danger : colors.text }]}>{label}</Text>
      <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const { setPreference } = useThemePreference();
  const { settings, loaded, update } = useSettingsManager();
  const db = useSQLiteContext();

  if (!loaded) {
    return (
      <View style={[styles.loading, { backgroundColor: colors.background }]}>
        <Text style={{ color: colors.secondaryText }}>Chargement…</Text>
      </View>
    );
  }

  function changeTheme(theme: ThemePreference) {
    setPreference(theme);
    update({ theme });
  }

  async function toggleNotifications(enabled: boolean) {
    if (enabled) {
      const granted = await requestNotificationPermission();
      if (!granted) return;
    }
    update({ notificationsEnabled: enabled });
    await rebuildNotificationsFromDb(db);
  }

  function confirmErase() {
    Alert.alert(
      'Tout effacer ?',
      'Cette action supprimera définitivement tous vos abonnements, catégories, réglages et taux de change. Elle est irréversible.',
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Tout effacer',
          style: 'destructive',
          onPress: () => void eraseAllData(db),
        },
      ],
    );
  }

  const currencyOptions = CURRENCIES.map((currency) => ({
    label: `${currency.code} · ${currency.name}`,
    value: currency.code,
  }));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl * 2 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.title, { color: colors.text }]}>Réglages</Text>

        <Text style={[styles.section, { color: colors.secondaryText }]}>Général</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <PickerField
            label="Devise par défaut"
            value={settings.defaultCurrency}
            options={currencyOptions}
            onChange={(defaultCurrency) => update({ defaultCurrency })}
          />
        </View>

        <Text style={[styles.section, { color: colors.secondaryText }]}>Apparence</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <Segmented options={THEME_OPTIONS} value={settings.theme} onChange={changeTheme} />
        </View>

        <Text style={[styles.section, { color: colors.secondaryText }]}>Notifications</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <SwitchRow
            label="Notifications"
            value={settings.notificationsEnabled}
            onValueChange={toggleNotifications}
          />
          <PickerField
            label="Rappel par défaut"
            value={settings.defaultReminder == null ? '' : String(settings.defaultReminder)}
            options={REMINDER_OPTIONS}
            onChange={(value) =>
              update({
                defaultReminder: value === '' ? null : (Number(value) as ReminderDays),
              })
            }
          />
        </View>

        <Text style={[styles.section, { color: colors.secondaryText }]}>Sécurité</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <SwitchRow
            label="Verrouiller avec Face ID"
            value={settings.appLockEnabled}
            onValueChange={(appLockEnabled) => update({ appLockEnabled })}
          />
        </View>

        <Text style={[styles.section, { color: colors.secondaryText }]}>Données</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <LinkRow label="Catégories" onPress={() => router.push('/settings/categories')} />
        </View>

        <Text style={[styles.section, { color: colors.secondaryText }]}>Sauvegarde</Text>
        <View style={[styles.card, { backgroundColor: colors.card }]}>
          <LinkRow label="Exporter les données" onPress={() => void exportBackup(db)} />
          <LinkRow label="Importer" onPress={() => void importBackup(db)} />
          <LinkRow label="Effacer toutes les données" danger onPress={confirmErase} />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  title: {
    fontSize: 34,
    fontWeight: '700',
    marginBottom: spacing.sm,
  },
  section: {
    fontSize: 13,
    fontWeight: '600',
    textTransform: 'uppercase',
    marginTop: spacing.sm,
    marginLeft: spacing.sm,
  },
  card: {
    borderRadius: radius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
  },
  rowLabel: {
    fontSize: 17,
  },
  chevron: {
    fontSize: 20,
  },
});
