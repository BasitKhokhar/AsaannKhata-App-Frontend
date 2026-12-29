import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ExternalLink, FileWarning } from 'lucide-react-native';
import { WebView } from 'react-native-webview';
import { AnimatedScreen } from '../../components/motion/AnimatedScreen';
import { Button } from '../../components/ui/Button';
import { Header } from '../../components/ui/Header';
import { IconButton } from '../../components/ui/IconButton';
import { useTheme } from '../../theme';
import { useT } from '../../store/languageStore';
import { httpsUrl } from '../../utils/engagement';

export default function CampaignWebPage({ route }) {
  const t = useT();
  const { colors, typography, spacing } = useTheme();
  const candidate = route?.params?.url;
  const url = useMemo(() => httpsUrl(candidate), [candidate]);
  const title = typeof route?.params?.title === 'string' ? route.params.title.slice(0, 100) : t('engagement.openLink');
  const [loading, setLoading] = useState(Boolean(url));
  const [failed, setFailed] = useState(!url);

  function handleNavigation(request) {
    if (request.url === url || request.url === 'about:blank') return true;
    if (/^(https:|mailto:|tel:)/i.test(request.url)) Linking.openURL(request.url).catch(() => {});
    return false;
  }

  return <AnimatedScreen><SafeAreaView edges={['bottom', 'left', 'right']} style={{ flex: 1 }}>
    <Header title={title} right={url ? <IconButton icon={ExternalLink} onPress={() => Linking.openURL(url).catch(() => {})} accessibilityLabel={t('settings.legal.openBrowser')} /> : null} />
    <View style={{ flex: 1, backgroundColor: colors.surface.card }}>
      {failed ? <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.md }}><FileWarning size={42} color={colors.semantic.warning} /><Text style={[typography.body, { color: colors.ink.secondary, textAlign: 'center' }]}>{t('settings.legal.loadFailed')}</Text><Button title={t('settings.legal.openBrowser')} variant="outline" onPress={() => url && Linking.openURL(url).catch(() => {})} disabled={!url} /></View> : <>
        <WebView source={{ uri: url }} originWhitelist={['https://*']} onShouldStartLoadWithRequest={handleNavigation} onLoadStart={() => setLoading(true)} onLoadEnd={() => setLoading(false)} onError={() => { setLoading(false); setFailed(true); }} onHttpError={() => { setLoading(false); setFailed(true); }} javaScriptEnabled domStorageEnabled setSupportMultipleWindows={false} javaScriptCanOpenWindowsAutomatically={false} style={{ flex: 1, backgroundColor: colors.surface.card }} />
        {loading && <View style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surface.card }}><ActivityIndicator color={colors.brand.primary} /><Text style={[typography.caption, { color: colors.ink.secondary, marginTop: spacing.sm }]}>{t('common.loading')}</Text></View>}
      </>}
    </View>
  </SafeAreaView></AnimatedScreen>;
}
