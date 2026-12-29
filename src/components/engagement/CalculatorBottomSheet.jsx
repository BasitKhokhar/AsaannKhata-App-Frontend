import React, { useState } from 'react';
import { Modal, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Delete, X } from 'lucide-react-native';
import { useTheme } from '../../theme';
import { useT, useIsUrdu } from '../../store/languageStore';

const rows = [[['AC', 'action'], ['DEL', 'action'], ['%', 'action'], ['÷', 'operator']], [['7', 'number'], ['8', 'number'], ['9', 'number'], ['×', 'operator']], [['4', 'number'], ['5', 'number'], ['6', 'number'], ['−', 'operator']], [['1', 'number'], ['2', 'number'], ['3', 'number'], ['+', 'operator']], [['0', 'number', 2], ['.', 'number'], ['=', 'equals']]];
const priority = { '+': 1, '−': 1, '×': 2, '÷': 2 };
function evaluate(input) {
  const tokens = input.replace(/\s/g, '').match(/(?:\d+(?:\.\d*)?|\.\d+|[+−×÷])/g) || [];
  const source = input.replace(/\s/g, '');
  if (!tokens.length || tokens.join('') !== source || !/^(?:\d|\.)/.test(tokens[0]) || !/\d$/.test(tokens.at(-1))) return null;
  const values = []; const operators = [];
  const apply = () => { const operator = operators.pop(); const right = values.pop(); const left = values.pop(); if (left === undefined || right === undefined || (operator === '÷' && right === 0)) return false; const result = operator === '+' ? left + right : operator === '−' ? left - right : operator === '×' ? left * right : left / right; if (!Number.isFinite(result)) return false; values.push(result); return true; };
  for (const token of tokens) { if (/^(?:\d|\.)/.test(token)) values.push(Number(token)); else { while (operators.length && priority[operators.at(-1)] >= priority[token]) if (!apply()) return null; operators.push(token); } }
  while (operators.length) if (!apply()) return null;
  return values.length === 1 ? values[0] : null;
}
const format = (number) => { if (!Number.isFinite(number)) return 'Error'; const rounded = Math.round((number + Number.EPSILON) * 1e10) / 1e10; return String(Object.is(rounded, -0) ? 0 : rounded); };

export default function CalculatorBottomSheet({ visible, onClose }) {
  const { colors, typography, spacing, radii, elevation } = useTheme(); const t = useT(); const isUrdu = useIsUrdu();
  const insets = useSafeAreaInsets(); const { width, height } = useWindowDimensions();
  const [display, setDisplay] = useState('0'); const [expression, setExpression] = useState(''); const [waiting, setWaiting] = useState(false);
  const clear = () => { setDisplay('0'); setExpression(''); setWaiting(false); };
  const press = (key) => {
    if (/^\d$/.test(key)) { if (display === 'Error' || waiting) { setDisplay(key); setWaiting(false); } else if (display === '0') setDisplay(key); else if (display.length < 14) setDisplay(display + key); return; }
    if (key === '.') { if (display === 'Error' || waiting) { setDisplay('0.'); setWaiting(false); } else if (!display.includes('.')) setDisplay(display + '.'); return; }
    if (key === 'AC') return clear();
    if (key === 'DEL') { if (display === 'Error' || waiting) return clear(); setDisplay(display.length > 1 ? display.slice(0, -1) : '0'); return; }
    if (key === '%') { if (display !== 'Error') setDisplay(format(Number(display) / 100)); setWaiting(false); return; }
    if (key === '=') { const full = `${expression}${display}`; const result = evaluate(full); setDisplay(result === null ? 'Error' : format(result)); setExpression(`${full} =`); setWaiting(true); return; }
    if (Object.hasOwn(priority, key) && display !== 'Error') { if (expression.endsWith('=')) setExpression(`${display} ${key} `); else if (waiting) setExpression(expression.replace(/[+−×÷]\s*$/, `${key} `)); else setExpression(`${expression}${display} ${key} `); setWaiting(true); }
  };
  const keyHeight = Math.max(40, Math.min(64, (height * 0.9 - 286 - Math.max(insets.bottom, spacing.md)) / 5));
  return <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}><View style={{ flex: 1, justifyContent: 'flex-end' }}><Pressable onPress={onClose} style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: colors.surface.overlay }} /><View style={{ maxHeight: '92%', paddingTop: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: Math.max(insets.bottom, spacing.md) + spacing.sm, backgroundColor: colors.surface.card, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl, borderWidth: 1, borderColor: colors.surface.border }}>
    <View style={{ width: 38, height: 4, borderRadius: 2, backgroundColor: colors.surface.border, alignSelf: 'center', marginBottom: spacing.md }} />
    <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md }}><Text style={[typography.h2, { color: colors.ink.primary }]}>{t('calculator.title')}</Text><Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.close')} style={{ width: 38, height: 38, borderRadius: radii.md, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.raised }}><X size={20} color={colors.ink.secondary} /></Pressable></View>
    <View style={{ borderRadius: radii.xl, padding: spacing.md, marginBottom: spacing.md, minHeight: 108, justifyContent: 'space-between', backgroundColor: colors.brand.primary, ...elevation.md }}><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.onBrand, opacity: 0.7, textAlign: isUrdu ? 'right' : 'left' }]}>{expression}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={[typography.h1, { color: colors.ink.onBrand, textAlign: isUrdu ? 'right' : 'left', fontSize: 34 }]}>{display}</Text></View>
    <View style={{ width: '100%', maxWidth: width >= 600 ? 480 : undefined, alignSelf: width >= 600 ? 'center' : 'stretch', gap: spacing.xs }}>{rows.map((row, rowIndex) => <View key={rowIndex} style={{ flexDirection: 'row', gap: spacing.xs }}>{row.map(([label, kind, span = 1]) => { const operator = kind === 'operator' || kind === 'equals'; return <Pressable key={label} onPress={() => press(label)} accessibilityRole="button" accessibilityLabel={label === 'DEL' ? t('calculator.delete') : label} style={({ pressed }) => ({ flex: span, height: keyHeight, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: kind === 'equals' ? colors.brand.primary : operator ? colors.brand.accentLight : colors.surface.raised, borderWidth: kind === 'number' || kind === 'action' ? 1 : 0, borderColor: colors.surface.border, opacity: pressed ? 0.7 : 1, ...elevation.xs })}>{label === 'DEL' ? <Delete size={21} color={colors.ink.secondary} /> : <Text style={[typography.h2, { color: kind === 'equals' ? colors.ink.onBrand : operator ? colors.brand.primary : colors.ink.primary, fontSize: label === 'AC' ? 17 : 25 }]}>{label}</Text>}</Pressable>; })}</View>)}</View>
  </View></View></Modal>;
}
