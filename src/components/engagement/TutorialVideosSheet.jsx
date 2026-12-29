import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Alert, Linking, Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import NetInfo from '@react-native-community/netinfo';
import { CirclePlay, X, Check } from 'lucide-react-native';
import { getTutorialVideos } from '../../services/engagementApi';
import { youtubeId } from '../../utils/engagement';
import { LEGAL_SITE_ORIGIN } from '../../constants/legalPages';
import { useTheme } from '../../theme';
import { useLanguageStore, useT, useIsUrdu } from '../../store/languageStore';

const localized = (video, lang, field) => video?.[`${field}_${lang}`] || video?.translations?.[lang]?.[field] || video?.[field] || '';

export default function TutorialVideosSheet({ visible, onClose }) {
  const insets = useSafeAreaInsets();
  const { colors, radii, spacing, typography } = useTheme();
  const lang = useLanguageStore((state) => state.lang);
  const t = useT();
  const isUrdu = useIsUrdu();
  const [videos, setVideos] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    if (__DEV__) console.info('[engagement] tutorial-videos load started', { lang });
    try {
      const network = await NetInfo.fetch();
      if (!network.isConnected || network.isInternetReachable === false) {
        Alert.alert(t('common.error'), t('dashboard.couldntLoad'));
        return;
      }
      const list = await getTutorialVideos(lang);
      setVideos(list);
      setSelected((current) => list.find((item) => String(item.id) === String(current?.id)) || list[0] || null);
      if (__DEV__) console.info('[engagement] tutorial-videos ready', { lang, count: list.length, firstVideoId: list[0]?.id });
    } catch (error) {
      if (__DEV__) console.warn('[engagement] tutorial-videos load failed', { lang, message: error.message, status: error.response?.status });
      setVideos([]); setSelected(null);
    }
    finally { setLoading(false); }
  }, [lang, t]);
  useEffect(() => { if (visible) load(); }, [visible, load]);
  const videoUrl = selected?.youtubeUrl || selected?.videoUrl || selected?.url || '';
  const id = youtubeId(videoUrl);
  const selectVideo = async (video) => {
    const network = await NetInfo.fetch();
    if (!network.isConnected || network.isInternetReachable === false) {
      Alert.alert(t('common.error'), t('dashboard.couldntLoad'));
      return;
    }
    setFailed(false);
    setSelected(video);
  };
  useEffect(() => {
    if (__DEV__ && selected) console.info('[engagement] tutorial selected', { id: selected.id, hasVideoUrl: Boolean(videoUrl), recognizedYoutubeId: Boolean(id) });
  }, [selected?.id, videoUrl, id]);
  const source = useMemo(() => ({
    baseUrl: `${LEGAL_SITE_ORIGIN}/`,
    html: `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="strict-origin-when-cross-origin"><style>html,body,iframe{margin:0;background:#000;width:100%;height:100%;border:0}</style></head><body>${id ? `<iframe src="https://www.youtube.com/embed/${id}?playsinline=1&autoplay=1&mute=1&origin=${encodeURIComponent(LEGAL_SITE_ORIGIN)}" allow="autoplay; encrypted-media; fullscreen; picture-in-picture" allowfullscreen></iframe>` : ''}</body></html>`,
  }), [id]);
  return <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
    <Pressable onPress={onClose} style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: colors.surface.overlay }}>
      <Pressable onPress={(event) => event.stopPropagation()} style={{ height: '91%', overflow: 'hidden', paddingBottom: Math.max(insets.bottom, spacing.md), backgroundColor: colors.surface.card, borderTopLeftRadius: radii.xl, borderTopRightRadius: radii.xl }}>
        <View style={{ width: 40, height: 5, borderRadius: 3, backgroundColor: colors.surface.border, alignSelf: 'center', marginTop: spacing.sm, marginBottom: spacing.md }} />
        <View style={{ flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderColor: colors.surface.border }}>
          <View style={{ width: 44, height: 44, borderRadius: radii.lg, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.semantic.dangerBg }}><CirclePlay size={24} color={colors.semantic.danger} /></View>
          <View style={{ flex: 1 }}><Text style={[typography.h2, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('engagement.tutorials')}</Text><Text style={[typography.caption, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]}>{t('engagement.tutorialsSubtitle')}</Text></View>
          <Pressable onPress={onClose} hitSlop={10} accessibilityRole="button" accessibilityLabel={t('common.close')} style={{ width: 38, height: 38, alignItems: 'center', justifyContent: 'center' }}><X size={21} color={colors.ink.secondary} /></Pressable>
        </View>
        <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }} showsVerticalScrollIndicator={false}>
          {loading && !selected ? <ActivityIndicator color={colors.brand.primary} style={{ marginTop: 40 }} /> : selected ? <>
            <View style={{ width: '100%', aspectRatio: 16 / 9, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: '#000' }}>{id && !failed ? <WebView key={id} source={source} originWhitelist={['https://*']} allowsInlineMediaPlayback allowsFullscreenVideo mediaPlaybackRequiresUserAction={false} javaScriptEnabled setSupportMultipleWindows={false} onError={(event) => { if (__DEV__) console.warn('[engagement] tutorial WebView failed', { videoId: id, message: event.nativeEvent?.description }); setFailed(true); }} onHttpError={(event) => { if (__DEV__) console.warn('[engagement] tutorial WebView HTTP error', { videoId: id, status: event.nativeEvent?.statusCode }); setFailed(true); }} style={{ flex: 1, backgroundColor: '#000' }} /> : <Pressable onPress={() => Linking.openURL(videoUrl).catch((error) => { if (__DEV__) console.warn('[engagement] cannot open tutorial URL', error.message); })} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}><CirclePlay size={64} color="#e11d2e" /><Text style={[typography.label, { color: '#fff' }]}>{t('engagement.playOnYoutube')}</Text></Pressable>}</View>
            <Text style={[typography.h2, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left', marginTop: spacing.sm }]}>{localized(selected, lang, 'title') || t('engagement.tutorialVideo')}</Text>
            {!!localized(selected, lang, 'description') && <Text style={[typography.body, { color: colors.ink.secondary, textAlign: isUrdu ? 'right' : 'left' }]}>{localized(selected, lang, 'description')}</Text>}
            <Text style={[typography.h3, { color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left', marginTop: spacing.md }]}>{t('engagement.moreVideos')}</Text>
            {videos.map((video) => <Pressable key={video.id} onPress={() => selectVideo(video)} accessibilityRole="button" accessibilityState={{ selected: String(video.id) === String(selected.id) }} style={{ minHeight: 58, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, borderRadius: radii.md, borderWidth: String(video.id) === String(selected.id) ? 2 : 1, borderColor: String(video.id) === String(selected.id) ? colors.brand.primary : colors.surface.border, backgroundColor: colors.surface.raised, flexDirection: isUrdu ? 'row-reverse' : 'row', alignItems: 'center', gap: spacing.sm }}><CirclePlay size={20} color={colors.brand.primary} /><Text style={[typography.bodyMedium, { flex: 1, color: colors.ink.primary, textAlign: isUrdu ? 'right' : 'left' }]}>{localized(video, lang, 'title') || t('engagement.tutorialVideo')}</Text>{String(video.id) === String(selected.id) && <Check size={18} color={colors.brand.primary} />}</Pressable>)}
          </> : <View style={{ alignItems: 'center', gap: spacing.md, padding: spacing.xl }}><CirclePlay size={36} color={colors.ink.secondary} /><Text style={[typography.body, { color: colors.ink.secondary, textAlign: 'center' }]}>{t('engagement.noTutorials')}</Text></View>}
          {loading && selected ? <ActivityIndicator color={colors.brand.primary} style={{ marginTop: spacing.sm }} /> : null}
        </ScrollView>
      </Pressable>
    </Pressable>
  </Modal>;
}
