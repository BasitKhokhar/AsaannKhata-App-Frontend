import React, { useState } from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Delete, Calculator as CalculatorIcon, History } from 'lucide-react-native';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Header } from '../../components/ui/Header';
import { useTheme } from '../../theme';
import { useT, useIsUrdu } from '../../store/languageStore';

const buttonRows = [
  [['AC', 'action'], ['DEL', 'action'], ['%', 'action'], ['÷', 'operator']],
  [['7', 'number'], ['8', 'number'], ['9', 'number'], ['×', 'operator']],
  [['4', 'number'], ['5', 'number'], ['6', 'number'], ['−', 'operator']],
  [['1', 'number'], ['2', 'number'], ['3', 'number'], ['+', 'operator']],
  [['0', 'number', 2], ['.', 'number'], ['=', 'equals']],
];

const precedence = { '+': 1, '−': 1, '×': 2, '÷': 2 };

function evaluateExpression(input) {
  const normalizedInput = input.replace(/\s/g, '');
  const tokens = normalizedInput.match(/(?:\d+(?:\.\d*)?|\.\d+|[+−×÷])/g) || [];
  // Do not let a partial regex match turn malformed input into a valid result.
  // This is especially important for division because values such as `12..5`
  // must never be silently interpreted as `12 ÷ 5`.
  if (!tokens.length || tokens.join('') !== normalizedInput || !/^\d|^\./.test(tokens[0]) || !/\d$/.test(tokens[tokens.length - 1])) return null;
  const values = [];
  const operators = [];
  const applyTopOperator = () => {
    const operator = operators.pop();
    const right = values.pop();
    const left = values.pop();
    if (left === undefined || right === undefined || (operator === '÷' && right === 0)) return false;
    const result = operator === '+' ? left + right : operator === '−' ? left - right : operator === '×' ? left * right : left / right;
    if (!Number.isFinite(result)) return false;
    values.push(result);
    return true;
  };
  for (const token of tokens) {
    if (/^(?:\d|\.)/.test(token)) values.push(Number(token));
    else {
      while (operators.length && precedence[operators[operators.length - 1]] >= precedence[token]) {
        if (!applyTopOperator()) return null;
      }
      operators.push(token);
    }
  }
  while (operators.length) if (!applyTopOperator()) return null;
  return values.length === 1 ? values[0] : null;
}

const formatValue = (value) => {
  if (!Number.isFinite(value)) return 'Error';
  const rounded = Math.round((value + Number.EPSILON) * 1e10) / 1e10;
  return String(Object.is(rounded, -0) ? 0 : rounded);
};

export default function Calculator() {
  const { colors, typography, spacing, radii, elevation } = useTheme();
  const t = useT(); const isUrdu = useIsUrdu();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isTablet = width >= 600;
  const [display, setDisplay] = useState('0');
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [expression, setExpression] = useState('');

  const clear = () => { setDisplay('0'); setWaitingForOperand(false); setExpression(''); };
  const press = (value) => {
    if (/^\d$/.test(value)) {
      if (display === 'Error' || (waitingForOperand && expression.endsWith('='))) { setDisplay(value); setExpression(''); setWaitingForOperand(false); }
      else if (waitingForOperand) { setDisplay(value); setWaitingForOperand(false); }
      else if (display === '0') setDisplay(value);
      else if (display.length < 14) setDisplay(display + value);
      return;
    }
    if (value === '.') {
      if (display === 'Error' || waitingForOperand) { setDisplay('0.'); setWaitingForOperand(false); }
      else if (!display.includes('.')) setDisplay(display + '.');
      return;
    }
    if (value === 'AC') return clear();
    if (value === 'DEL') { if (display === 'Error' || waitingForOperand) return clear(); setDisplay(display.length > 1 ? display.slice(0, -1) : '0'); return; }
    if (value === '%') {
      if (display === 'Error') return clear();
      setDisplay(formatValue(Number(display) / 100));
      setWaitingForOperand(false);
      return;
    }
    if (value === '=') {
      const fullExpression = `${expression}${display}`;
      const result = evaluateExpression(fullExpression);
      if (result === null) { setDisplay('Error'); setExpression(`${fullExpression} =`); setWaitingForOperand(true); return; }
      setDisplay(result === null ? 'Error' : formatValue(result));
      setExpression(`${fullExpression} =`);
      setWaitingForOperand(true); return;
    }
    if (['+', '−', '×', '÷'].includes(value)) {
      if (display === 'Error') return clear();
      if (expression.endsWith('=')) {
        setExpression(`${display} ${value} `);
      } else if (waitingForOperand) {
        setExpression(expression.replace(/[+−×÷]\s*$/, `${value} `));
      } else {
        setExpression(`${expression}${display} ${value} `);
      }
      setWaitingForOperand(true);
    }
  };

  return (
    <AnimatedScreen>
      <Header title={t('calculator.title')} subtitle={t('calculator.subtitle')} />
      <View style={{ flex: 1, paddingHorizontal: spacing.lg, paddingBottom: Math.max(spacing.lg, insets.bottom + spacing.sm) }}>
        <LinearGradient colors={colors.gradient.header} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: radii.xl, padding: spacing.lg, marginBottom: spacing.md, minHeight: 150, justifyContent: 'space-between', ...elevation.md }}>
          <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm }}><View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}><CalculatorIcon size={21} color={colors.ink.onBrand} /></View><Text style={[typography.label, { color: colors.ink.onBrand, opacity: 0.78 }]}>{t('calculator.quickTool')}</Text></View>
            <History size={19} color={colors.ink.onBrand} opacity={0.65} />
          </View>
          <View><Text numberOfLines={1} style={[typography.caption, { color: colors.ink.onBrand, opacity: 0.65, textAlign: isUrdu ? 'right' : 'left', minHeight: 20 }]}>{expression}</Text><Text numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.55} style={[typography.h1, { color: colors.ink.onBrand, fontSize: 42, textAlign: isUrdu ? 'right' : 'left' }]}>{display}</Text></View>
        </LinearGradient>
        <View style={{ flex: 1, justifyContent: 'flex-end', alignItems: isTablet ? 'center' : 'stretch' }}>
          <View style={{ width: '100%', maxWidth: isTablet ? 480 : undefined, gap: spacing.xs }}>
            {buttonRows.map((row, rowIndex) => <View key={rowIndex} style={{ flexDirection: 'row', gap: spacing.xs }}>
              {row.map(([label, kind, span = 1]) => {
                const isOperator = kind === 'operator' || kind === 'equals';
                const accessibilityLabel = label === 'DEL' ? t('calculator.delete') : label === '÷' ? 'Divide' : label === '%' ? 'Percentage' : label;
                return <Pressable key={label} accessibilityRole="button" accessibilityLabel={accessibilityLabel} onPress={() => press(label)} style={({ pressed }) => ({ flex: span, height: 62, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: kind === 'equals' ? colors.brand.primary : isOperator ? colors.brand.accentLight : kind === 'action' ? colors.surface.card : colors.surface.raised, borderWidth: kind === 'number' || kind === 'action' ? 1 : 0, borderColor: colors.surface.border, opacity: pressed ? 0.68 : 1, ...elevation.xs })}>{label === 'DEL' ? <Delete size={21} color={colors.ink.secondary} /> : <Text style={[typography.h2, { color: kind === 'equals' ? colors.ink.onBrand : isOperator ? colors.brand.primary : colors.ink.primary, fontSize: label === 'AC' ? 17 : 26 }]}>{label}</Text>}</Pressable>;
              })}
            </View>)}
          </View>
        </View>
      </View>
    </AnimatedScreen>
  );
}
