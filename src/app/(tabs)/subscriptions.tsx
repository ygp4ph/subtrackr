import { router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Segmented } from '@/components/ui/Segmented';
import { SelectField } from '@/components/ui/SelectField';
import { PAYMENT_METHODS } from '@/constants/payment-methods';
import { radius, spacing, useTheme } from '@/constants/theme';
import { SubscriptionIcon } from '@/features/subscriptions/components/SubscriptionIcon';
import { useCategories, useSubscriptions } from '@/features/subscriptions/hooks/use-subscriptions';
import {
  filterSubscriptions,
  nextDueDate,
  sortSubscriptions,
} from '@/features/subscriptions/logic/list';
import type { SortOption, StatusFilter } from '@/features/subscriptions/logic/list';
import { monthlyEquivalentMinor } from '@/features/stats/logic/stats';
import { formatDateOnlyShort, todayLocal } from '@/lib/dates';
import { formatAmount } from '@/lib/money';
import type { Category, DateOnly, PaymentMethod, Subscription } from '@/types';

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'next_due', label: 'Prochaine échéance' },
  { value: 'name', label: 'Nom' },
  { value: 'amount', label: 'Montant' },
];

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'Tous' },
  { value: 'active', label: 'Actifs' },
  { value: 'paused', label: 'En pause' },
];

function SubscriptionRow({
  subscription,
  category,
  today,
}: {
  subscription: Subscription;
  category?: Category;
  today: DateOnly;
}) {
  const { colors } = useTheme();
  const next = nextDueDate(subscription, today);
  const monthly = Math.round(monthlyEquivalentMinor(subscription));
  const secondary = [
    `≈ ${formatAmount(monthly, subscription.currency)}/mois`,
    next ? formatDateOnlyShort(next) : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push(`/subscription/${subscription.id}`)}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.card, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      <SubscriptionIcon subscription={subscription} category={category} size={44} />
      <View style={styles.rowText}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {subscription.name}
        </Text>
        <Text style={[styles.category, { color: colors.secondaryText }]} numberOfLines={1}>
          {category?.name ?? 'Sans catégorie'}
        </Text>
      </View>
      <View style={styles.rowAmount}>
        <Text style={[styles.amount, { color: colors.text }]}>
          {formatAmount(subscription.amountMinor, subscription.currency)}
        </Text>
        <Text style={[styles.secondary, { color: colors.secondaryText }]} numberOfLines={1}>
          {secondary}
        </Text>
      </View>
      <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
    </Pressable>
  );
}

export default function SubscriptionsScreen() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { subscriptions, refresh } = useSubscriptions();
  const { categories } = useCategories();

  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('next_due');
  const [categoryId, setCategoryId] = useState<number | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | null>(null);
  const [status, setStatus] = useState<StatusFilter>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const today = todayLocal();

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const categoryById = useMemo(
    () => new Map(categories.map((category) => [category.id, category])),
    [categories],
  );

  const filtered = useMemo(
    () =>
      sortSubscriptions(
        filterSubscriptions(subscriptions, { search, categoryId, paymentMethod, status }),
        sortBy,
        today,
      ),
    [subscriptions, search, categoryId, paymentMethod, status, sortBy, today],
  );

  const activeFilterCount =
    (categoryId != null ? 1 : 0) + (paymentMethod != null ? 1 : 0) + (status !== 'all' ? 1 : 0);

  function resetFilters() {
    setSearch('');
    setSortBy('next_due');
    setCategoryId(null);
    setPaymentMethod(null);
    setStatus('all');
  }

  const categoryOptions = [
    { label: 'Toutes', value: '' },
    ...categories.map((category) => ({
      label: category.name,
      value: String(category.id),
      color: category.color,
    })),
  ];
  const paymentOptions = [
    { label: 'Tous', value: '' },
    ...PAYMENT_METHODS.map((method) => ({ label: method.label, value: method.value })),
  ];

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={filtered}
        keyExtractor={(item) => String(item.id)}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.xl * 2 },
        ]}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.screenTitle, { color: colors.text }]}>Liste</Text>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Rechercher"
              placeholderTextColor={colors.secondaryText}
              style={[
                styles.search,
                { backgroundColor: colors.card, color: colors.text },
              ]}
            />
            <Pressable
              accessibilityRole="button"
              onPress={() => setFiltersOpen(true)}
              style={[styles.filterButton, { backgroundColor: colors.card }]}
            >
              <Text style={[styles.filterLabel, { color: activeFilterCount ? colors.accent : colors.text }]}>
                Filtres et tri{activeFilterCount ? ` (${activeFilterCount})` : ''}
              </Text>
              <Text style={[styles.chevron, { color: colors.secondaryText }]}>›</Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          <Text style={[styles.empty, { color: colors.secondaryText }]}>
            Aucun abonnement. Touchez « + » pour en ajouter un.
          </Text>
        }
        renderItem={({ item }) => (
          <SubscriptionRow
            subscription={item}
            category={item.categoryId != null ? categoryById.get(item.categoryId) : undefined}
            today={today}
          />
        )}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Ajouter un abonnement"
        onPress={() => router.push('/subscription/new')}
        style={({ pressed }) => [
          styles.fab,
          {
            backgroundColor: colors.accent,
            opacity: pressed ? 0.8 : 1,
            bottom: insets.bottom + 64,
          },
        ]}
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>

      <Modal
        visible={filtersOpen}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setFiltersOpen(false)}
      >
        <View style={[styles.sheet, { backgroundColor: colors.background }]}>
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>Filtres et tri</Text>
            <Pressable accessibilityRole="button" onPress={resetFilters}>
              <Text style={[styles.reset, { color: colors.accent }]}>Réinitialiser</Text>
            </Pressable>
          </View>

          <ScrollView contentContainerStyle={styles.sheetBody}>
            <Text style={[styles.section, { color: colors.secondaryText }]}>Tri</Text>
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              {SORT_OPTIONS.map((option) => (
                <Pressable
                  key={option.value}
                  accessibilityRole="button"
                  onPress={() => setSortBy(option.value)}
                  style={[styles.sortRow, { borderBottomColor: colors.separator }]}
                >
                  <Text style={[styles.sortLabel, { color: colors.text }]}>{option.label}</Text>
                  {sortBy === option.value ? (
                    <Text style={[styles.check, { color: colors.accent }]}>✓</Text>
                  ) : null}
                </Pressable>
              ))}
            </View>

            <Text style={[styles.section, { color: colors.secondaryText }]}>Statut</Text>
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <Segmented options={STATUS_OPTIONS} value={status} onChange={setStatus} />
            </View>

            <Text style={[styles.section, { color: colors.secondaryText }]}>Catégorie</Text>
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <SelectField
                label="Catégorie"
                value={categoryId == null ? '' : String(categoryId)}
                options={categoryOptions}
                onChange={(value) => setCategoryId(value === '' ? null : Number(value))}
              />
            </View>

            <Text style={[styles.section, { color: colors.secondaryText }]}>Moyen de paiement</Text>
            <View style={[styles.card, { backgroundColor: colors.card }]}>
              <SelectField
                label="Moyen de paiement"
                value={paymentMethod ?? ''}
                options={paymentOptions}
                onChange={(value) => setPaymentMethod(value === '' ? null : (value as PaymentMethod))}
              />
            </View>
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  header: {
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  screenTitle: {
    fontSize: 34,
    fontWeight: '700',
  },
  search: {
    minHeight: 40,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
  },
  filterButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  filterLabel: {
    fontSize: 15,
    fontWeight: '600',
  },
  chevron: {
    fontSize: 20,
  },
  empty: {
    textAlign: 'center',
    fontSize: 15,
    paddingVertical: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 17,
    fontWeight: '500',
  },
  category: {
    fontSize: 13,
  },
  rowAmount: {
    alignItems: 'flex-end',
    gap: 2,
    flexShrink: 1,
  },
  amount: {
    fontSize: 16,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  secondary: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  fab: {
    position: 'absolute',
    left: '50%',
    marginLeft: -30,
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  fabText: {
    color: '#FFFFFF',
    fontSize: 30,
    lineHeight: 34,
    fontWeight: '400',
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
  reset: {
    fontSize: 15,
    fontWeight: '600',
  },
  sheetBody: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.xl * 2,
    gap: spacing.sm,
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
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sortLabel: {
    fontSize: 17,
  },
  check: {
    fontSize: 17,
    fontWeight: '700',
  },
});
