import React, { useState } from 'react';
import { OnboardingSlide } from './OnboardingSlide';
import { BusinessSwitcherMockup } from './mockups/BusinessSwitcherMockup';
import { useLanguageStore, useT } from '../../store/languageStore';
import { LanguagePreferenceSheet } from './LanguagePreferenceSheet';

export default function Onboarding1() {
  const t = useT();
  const hasChosenLanguage = useLanguageStore((s) => s.hasChosenLanguage);
  const [showLanguageSheet, setShowLanguageSheet] = useState(!hasChosenLanguage);
  return (
    <>
      <OnboardingSlide
        index={0}
        nextRoute="Onboarding2"
        title={t('onboarding.slide1.title')}
        description={t('onboarding.slide1.description')}
        illustration={<BusinessSwitcherMockup />}
      />
      <LanguagePreferenceSheet visible={showLanguageSheet} onClose={() => setShowLanguageSheet(false)} />
    </>
  );
}
