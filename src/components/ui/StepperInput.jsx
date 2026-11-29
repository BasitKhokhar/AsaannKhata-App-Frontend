import React from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useTheme } from '../../theme';

export function StepperInput({ label, value, onChangeText, step = 1, min = 0, max, placeholder, style }) {
  const { colors, radii, typography, spacing } = useTheme();
  const numericValue = Number(value);
  const change = (direction) => {
    const current = Number.isFinite(numericValue) ? numericValue : 0;
    const next = current + direction * step;
    if (next < min || (max !== undefined && next > max)) return;
    onChangeText(String(next));
  };
  return <View style={style}>
    {label ? <Text style={[typography.caption, { color: colors.ink.secondary, marginBottom: spacing.xs }]}>{label}</Text> : null}
    <View style={{ minHeight: 52, borderWidth: 1, borderColor: colors.surface.border, borderRadius: radii.md, backgroundColor: colors.surface.raised, flexDirection: 'row', alignItems: 'center', overflow: 'hidden' }}>
      <TextInput value={String(value ?? '')} onChangeText={(text) => onChangeText(text.replace(/[^0-9.-]/g, ''))} placeholder={placeholder} placeholderTextColor={colors.ink.secondary} keyboardType="numeric" style={[typography.body, { flex: 1, color: colors.ink.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.sm }]} />
      <View style={{ width: 34, alignSelf: 'stretch', borderLeftWidth: 1, borderLeftColor: colors.surface.border }}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${label || 'value'} increase`} onPress={() => change(1)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ChevronUp size={16} color={colors.ink.secondary} /></Pressable>
        <View style={{ height: 1, backgroundColor: colors.surface.border }} />
        <Pressable accessibilityRole="button" accessibilityLabel={`${label || 'value'} decrease`} onPress={() => change(-1)} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><ChevronDown size={16} color={colors.ink.secondary} /></Pressable>
      </View>
    </View>
  </View>;
}
