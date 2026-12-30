import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Plus, ReceiptText, Store, Zap, Users, Truck, MoreHorizontal, Trash2, Pencil } from 'lucide-react-native';
import { Header } from '../../components/ui/Header';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { AdBanner } from '../../components/ui/AdBanner';
import { Chip } from '../../components/ui/Chip';
import { Sheet } from '../../components/ui/Sheet';
import { TextField } from '../../components/ui/TextField';
import { Button } from '../../components/ui/Button';
import { IconButton } from '../../components/ui/IconButton';
import { EmptyState } from '../../components/ui/EmptyState';
import { useTheme } from '../../theme';
import { useExpenses, useExpenseActions } from '../../hooks/useExpenses';
import { useT, useIsUrdu } from '../../store/languageStore';
import { formatCurrency } from '../../utils/money';
import { showToast } from '../../store/toastStore';
import { showConfirm } from '../../store/confirmStore';
import { DateFilterSection } from '../../components/ui/DateFilterSection';
import { DateFilterSheet } from '../../components/ui/DateFilterSheet';
import { DatePickerField, DatePickerSheet } from '../../components/ui/DatePickerSheet';
import { dateIsInRange, dateRangeForPreset, dateRangeLabel } from '../../utils/dateRanges';

const categories = [
  { key: 'RENT', icon: Store }, { key: 'UTILITIES', icon: Zap },
  { key: 'SALARY', icon: Users }, { key: 'TRANSPORT', icon: Truck },
  { key: 'OTHER', icon: MoreHorizontal },
];

function defaultDraft() {
  const now = new Date();
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return { id: null, category: 'OTHER', amount: '', note: '', date };
}

export default function Expenses() {
  const { colors, radii, typography, spacing } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const { data: rows = [], isLoading } = useExpenses();
  const actions = useExpenseActions();
  const [dateRange, setDateRange] = useState(() => dateRangeForPreset('allTime'));
  const [dateRangeId, setDateRangeId] = useState('allTime');
  const [dateFilterOpen, setDateFilterOpen] = useState(false);
  const [draft, setDraft] = useState(null);
  const [error, setError] = useState(null);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const visible = useMemo(() => {
    return rows.filter((row) => dateIsInRange(row.occurredAt, dateRange));
  }, [rows, dateRange]);
  const total = visible.reduce((sum, row) => sum + (Number(row.amount) || 0), 0);

  function edit(row) {
    const date = new Date(row.occurredAt);
    setDraft({ id: row.id, category: row.category, amount: String(row.amount), note: row.note || '', date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` });
    setError(null);
  }

  function save() {
    const amount = Number(draft.amount);
    const validFormat = /^\d{4}-\d{2}-\d{2}$/.test(draft.date);
    const [year, month, day] = draft.date.split('-').map(Number);
    const date = validFormat ? new Date(year, month - 1, day, 12) : new Date(NaN);
    if (!Number.isFinite(amount) || amount <= 0 || Number.isNaN(date.getTime()) || date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
      setError(t('expenses.invalidFields'));
      return;
    }
    try {
      const fields = { category: draft.category, amount, note: draft.note.trim() || null, occurredAt: date.toISOString() };
      if (draft.id) actions.update(draft.id, fields);
      else actions.create(fields);
      setDraft(null);
      showToast(t('expenses.saved'), 'success');
    } catch (saveError) {
      setError(saveError.message || t('expenses.saveFailed'));
    }
  }

  async function remove() {
    const confirmed = await showConfirm({ title: t('expenses.deleteTitle'), message: t('expenses.deleteMessage'), confirmLabel: t('expenses.delete'), cancelLabel: t('common.cancel'), isUrgent: true });
    if (confirmed) {
      actions.remove(draft.id);
      setDraft(null);
      showToast(t('expenses.deleted'), 'success');
    }
  }

  return (
    <AnimatedScreen>
      <SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}>
        <Header title={t('nav.expenses')} />
        <View style={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.md }}>
          <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm }}>
            <DateFilterSection compact style={{ flex: 1 }} selectedRange={dateRangeLabel(dateRange, dateRangeId, t)} onPress={() => setDateFilterOpen(true)} />
            <Pressable accessibilityRole="button" accessibilityLabel={t('expenses.add')} onPress={() => setDraft(defaultDraft())} style={({ pressed }) => ({ height: 50, borderRadius: radii.md, borderWidth: 1.5, borderColor: colors.brand.primary, backgroundColor: colors.brand.primary, flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.md, gap: spacing.xs, opacity: pressed ? 0.75 : 1 })}>
              <Plus size={17} color={colors.ink.onBrand} />
              <Text style={[typography.label, { color: colors.ink.onBrand }]}>{t('expenses.add')}</Text>
            </Pressable>
          </View>
          <View style={{ marginTop: spacing.sm, flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'baseline', gap: spacing.sm }}><Text style={[typography.caption, { color: colors.ink.secondary }]}>{t('expenses.total')}</Text><Text style={[typography.bodyMedium, { color: colors.ink.primary }]}>{formatCurrency(total)}</Text><Text style={[typography.caption, { color: colors.ink.secondary }]}>{visible.length} {visible.length === 1 ? t('expenses.entry') : t('expenses.entries')}</Text></View>
        </View>
        <ScrollView style={{ flex: 1, marginHorizontal: spacing.lg }} contentContainerStyle={{ paddingTop: spacing.sm, paddingBottom: spacing.md, gap: spacing.sm }} showsVerticalScrollIndicator={false}>
          {isLoading ? null : visible.length === 0 ? <EmptyState icon={<ReceiptText size={32} color={colors.brand.primary} />} title={t('expenses.empty')} description={t('expenses.emptyDescription')} actionLabel={t('expenses.add')} onAction={() => setDraft(defaultDraft())} /> : visible.map((row) => {
            const meta = categories.find((item) => item.key === row.category) || categories[categories.length - 1];
            const Icon = meta.icon;
            return <Pressable key={row.id} accessibilityRole="button" onPress={() => edit(row)} style={({ pressed }) => ({ minHeight: 76, padding: spacing.md, borderRadius: radii.md, borderWidth: 1, borderColor: colors.surface.border, backgroundColor: colors.surface.card, flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.md, opacity: pressed ? 0.75 : 1 })}>
              <View style={{ width: 42, height: 42, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.raised }}><Icon size={20} color={colors.brand.primary} /></View>
              <View style={{ flex: 1 }}><Text numberOfLines={1} style={[typography.bodyMedium, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{t(`expenses.category.${meta.key}`)}</Text>{row.note ? <Text numberOfLines={1} style={[typography.caption, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left', marginTop: 2 }]}>{row.note}</Text> : null}<Text style={[typography.caption, { color: colors.ink.secondary, marginTop: 3, textAlign: isUrdu ? 'right' : 'left' }]}>{new Date(row.occurredAt).toLocaleDateString()}</Text></View>
              <View style={{ alignItems: isUrdu ? 'flex-start' : 'flex-end', gap: spacing.xs }}><Text style={[typography.bodyMedium, { color: colors.semantic.danger }]}>{formatCurrency(row.amount)}</Text><Pencil size={15} color={colors.ink.secondary} /></View>
            </Pressable>;
          })}
        </ScrollView>
        <AdBanner style={{ marginHorizontal: spacing.md, marginBottom: spacing.xs }} />
      </SafeAreaView>
      <Sheet
        visible={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? t('expenses.edit') : t('expenses.add')}
        placement="bottom"
        keyboardAware
        footer={draft ? <View style={{ gap: spacing.sm }}><Button title={t('common.save')} onPress={save} /><>{draft.id ? <Button title={t('expenses.delete')} variant="danger" icon={<Trash2 size={17} color={colors.semantic.danger} />} onPress={remove} /> : null}</></View> : null}
      >
        {draft ? <View style={{ gap: spacing.md }}>
          <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: spacing.xs }}>
            {categories.map((item) => <Chip key={item.key} label={t(`expenses.category.${item.key}`)} selected={draft.category === item.key} onPress={() => setDraft((value) => ({ ...value, category: item.key }))} />)}
          </View>
          <TextField label={t('expenses.amount')} value={draft.amount} onChangeText={(amount) => setDraft((value) => ({ ...value, amount }))} keyboardType="decimal-pad" />
          <DatePickerField label={t('expenses.date')} value={new Date(`${draft.date}T12:00:00`)} onPress={() => setDatePickerOpen(true)} />
          <TextField label={t('expenses.note')} value={draft.note} onChangeText={(note) => setDraft((value) => ({ ...value, note }))} maxLength={190} multiline />
          {error ? <Text style={[typography.caption, { color: colors.semantic.danger }]}>{error}</Text> : null}
        </View> : null}
      </Sheet>
      <DatePickerSheet
        visible={datePickerOpen}
        onClose={() => setDatePickerOpen(false)}
        value={draft ? new Date(`${draft.date}T12:00:00`) : new Date()}
        title={t('expenses.date')}
        onChange={(date) => setDraft((value) => ({ ...value, date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}` }))}
      />
      <DateFilterSheet
        visible={dateFilterOpen}
        onClose={() => setDateFilterOpen(false)}
        value={dateRange}
        showAllTime
        onSelect={(range, label) => {
          setDateRange(range);
          setDateRangeId(label);
        }}
      />
    </AnimatedScreen>
  );
}

