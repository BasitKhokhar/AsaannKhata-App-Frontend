import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { CalendarDays, ChevronDown } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useIsUrdu, useT } from '../../store/languageStore';

export function DateFilterSection({ selectedRange, onPress, style, compact = false }) {
  const { colors, radii, typography, spacing } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();
  const direction = isUrdu ? 'row-reverse' : 'row';
  const align = isUrdu ? 'right' : 'left';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t('dateFilter.filterPeriod')}: ${selectedRange}`}
      onPress={onPress}
      style={({ pressed }) => [{
        flexDirection: direction,
        alignItems: 'center',
        gap: compact ? spacing.xs : spacing.md,
        minHeight: compact ? 50 : 62,
        paddingHorizontal: compact ? spacing.sm : spacing.lg,
        paddingVertical: compact ? spacing.xs : spacing.sm,
        borderRadius: compact ? radii.lg : radii.xl,
        borderWidth: 1,
        borderColor: colors.surface.border,
        backgroundColor: colors.surface.card,
        opacity: pressed ? 0.72 : 1,
      }, style]}
    >
      <CalendarDays size={compact ? 17 : 20} color={colors.brand.primary} />
      <View style={{ flex: 1 }}>
        {!compact ? <Text style={[typography.caption, { color: colors.ink.secondary, textTransform: 'uppercase', textAlign: align }]}>{t('dateFilter.filterPeriod')}</Text> : null}
        <Text numberOfLines={1} style={[compact ? typography.label : typography.bodyMedium, { color: colors.ink.primary, textAlign: align }]}>{selectedRange}</Text>
      </View>
      <ChevronDown size={compact ? 15 : 20} color={colors.ink.secondary} />
    </Pressable>
  );
}
