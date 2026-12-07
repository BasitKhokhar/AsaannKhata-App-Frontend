import React from 'react';
import { View, Text } from 'react-native';
import { MotiView } from 'moti';
import { GlassMockCard } from '../../../components/motion/GlassMockCard';
import { AmbientGlow } from '../../../components/motion/AmbientGlow';
import { Shimmer } from '../../../components/motion/Shimmer';
import { StaggerIn } from '../../../components/motion/StaggerIn';
import { CountUpText } from '../../../components/motion/CountUpText';
import { useTheme } from '../../../theme';
import { useT, useIsUrdu } from '../../../store/languageStore';

const CARD_WIDTH = 252;

const BUSINESS_TYPES = [
  { key: 'general', highlight: true },
  { key: 'pharmacy' },
  { key: 'hardware' },
  { key: 'boutique' },
];

// Slide 1 — "any kind of shop, one app": a business-type switcher card so the
// headline claim is shown, not just stated, plus a live sales stat beneath
// it to establish this is a real working app, not a generic illustration.
export function BusinessSwitcherMockup() {
  const { colors, radii, typography, spacing } = useTheme();
  const t = useT();
  const isUrdu = useIsUrdu();

  return (
    <View style={{ width: CARD_WIDTH, alignItems: 'center', justifyContent: 'center' }}>
      <AmbientGlow color={colors.brand.accent} size={CARD_WIDTH - 20} />
      <GlassMockCard width={CARD_WIDTH} glowColor={colors.brand.accent}>
        <Text style={[typography.label, { color: colors.ink.secondary, marginBottom: spacing.sm }]}>
          {t('onboarding.mock.business.heading')}
        </Text>

        <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', flexWrap: 'wrap', gap: spacing.xs }}>
          {BUSINESS_TYPES.map((biz, i) => (
            <StaggerIn key={biz.key} delay={i * 90} style={{ width: '48%' }}>
              <Pill label={t(`onboarding.mock.business.${biz.key}`)} highlight={biz.highlight} isUrdu={isUrdu} />
            </StaggerIn>
          ))}
        </View>

        <View
          style={{
            marginTop: spacing.md,
            paddingTop: spacing.sm,
            borderTopWidth: 1,
            borderTopColor: colors.surface.border,
            borderStyle: 'dashed',
            flexDirection: isUrdu ? 'row-reverse' : 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
          }}
        >
          <View>
            <Text style={[typography.caption, { color: colors.ink.secondary }]}>{t('onboarding.mock.business.sales')}</Text>
            <CountUpText
              toValue={12400}
              prefix="Rs "
              style={[typography.numericLarge, { color: colors.ink.primary }]}
            />
          </View>
          <View
            style={{
              backgroundColor: colors.semantic.successBg,
              borderRadius: radii.pill,
              paddingHorizontal: spacing.sm,
              paddingVertical: 3,
            }}
          >
            <Text style={[typography.label, { color: colors.semantic.success }]}>+12%</Text>
          </View>
        </View>

        <Shimmer parentWidth={CARD_WIDTH} />
      </GlassMockCard>
    </View>
  );
}

function Pill({ label, highlight, isUrdu }) {
  const { colors, radii, typography, spacing } = useTheme();
  const bg = highlight ? colors.brand.accent : colors.brand.primary + '1A';
  // Highlighted pill's background is always the flat brand.accent gold
  // (a light/warm hue in both themes, unlike the app's brand-surface
  // gradients) — so its text needs a color that stays dark regardless of
  // theme mode, not `ink.primary` which flips to near-white in dark mode
  // and would go invisible against the gold fill.
  const fg = highlight ? colors.brand.primaryDark : colors.ink.secondary;
  const dot = highlight ? colors.brand.primary : colors.brand.primary + '80';

  return (
    <MotiView
      animate={{ scale: highlight ? [1, 1.04, 1] : 1 }}
      transition={{ type: 'timing', duration: 1800, loop: !!highlight }}
      style={{
        flexDirection: isUrdu ? 'row-reverse' : 'row',
        alignItems: 'center',
        gap: spacing.xs,
        backgroundColor: bg,
        borderRadius: radii.pill,
        paddingVertical: 6,
        paddingHorizontal: spacing.sm,
        shadowColor: highlight ? colors.brand.accent : 'transparent',
        shadowOpacity: highlight ? 0.5 : 0,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 3 },
      }}
    >
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dot }} />
      <Text style={[typography.caption, { color: fg, fontSize: 11 }]} numberOfLines={1}>
        {label}
      </Text>
    </MotiView>
  );
}
