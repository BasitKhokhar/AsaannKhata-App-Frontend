import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, FlatList, Image, Linking, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import NetInfo from '@react-native-community/netinfo';
import { ArrowUpRight } from 'lucide-react-native';
import { getHomeCarousel } from '../../services/engagementApi';
import { httpsUrl } from '../../utils/engagement';
import { useTheme } from '../../theme';

const CACHE_KEY = 'asaankhata.home-carousel.v1';
const hash = (value) => [...value].reduce((result, char) => ((result << 5) - result + char.charCodeAt(0)) | 0, 0).toString(36).replace('-', 'n');

function normalize(item) {
  if (!item || item.active !== true || item.id == null) return null;
  const imageUrl = httpsUrl(item.imageUrl);
  if (!imageUrl) return null;
  const buttonLabel = typeof item.buttonLabel === 'string' ? item.buttonLabel.trim().slice(0, 32) : '';
  return { id: String(item.id), imageUrl, imageUri: imageUrl, title: String(item.title || '').slice(0, 100), buttonLabel, actionType: item.actionType === 'internal' ? 'internal' : 'external', actionUrl: httpsUrl(item.actionUrl) };
}

async function cacheImages(items) {
  const directory = `${FileSystem.documentDirectory}home-carousel/`;
  try {
    await FileSystem.makeDirectoryAsync(directory, { intermediates: true });
    return await Promise.all(items.map(async (item) => {
      const extension = item.imageUrl.split(/[?#]/)[0].match(/\.(png|webp|jpg|jpeg)$/i)?.[1] || 'jpg';
      const uri = `${directory}${encodeURIComponent(item.id)}-${hash(item.imageUrl)}.${extension}`;
      try {
        const info = await FileSystem.getInfoAsync(uri);
        if (!info.exists || !info.size) await FileSystem.downloadAsync(item.imageUrl, uri);
        const downloaded = await FileSystem.getInfoAsync(uri);
        return downloaded.exists && downloaded.size > 0 ? { ...item, imageUri: uri } : item;
      } catch { return item; }
    }));
  } catch { return items; }
}

export default function HomeCarousel({ navigation, refreshKey = 0 }) {
  const focused = useIsFocused();
  const { width } = useWindowDimensions();
  const { colors, radii, spacing, typography } = useTheme();
  const listRef = useRef(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const [items, setItems] = useState([]);
  const [index, setIndex] = useState(0);
  const [imageFallback, setImageFallback] = useState({});
  const slideWidth = containerWidth || width - spacing.md * 2;
  const slideHeight = slideWidth * 0.375;

  const load = useCallback(async () => {
    if (__DEV__) console.info('[engagement] home-carousel load started', { focused, refreshKey });
    try {
      const cached = await AsyncStorage.getItem(CACHE_KEY);
      const previous = cached ? JSON.parse(cached) : [];
      if (Array.isArray(previous)) {
        if (__DEV__) console.info('[engagement] home-carousel cache', { itemCount: previous.length });
        setItems(previous);
      }
    } catch (error) { if (__DEV__) console.warn('[engagement] home-carousel cache read failed', error.message); }
    try {
      const network = await NetInfo.fetch();
      if (__DEV__) console.info('[engagement] home-carousel connectivity', { connected: network.isConnected, reachable: network.isInternetReachable });
      if (!network.isConnected || network.isInternetReachable === false) return;
      const responseItems = await getHomeCarousel();
      const fresh = responseItems.map((item) => {
        const normalized = normalize(item);
        if (__DEV__ && !normalized) console.warn('[engagement] home-carousel item skipped', { id: item?.id, active: item?.active, hasImageUrl: Boolean(item?.imageUrl), secureImageUrl: Boolean(httpsUrl(item?.imageUrl)) });
        return normalized;
      }).filter(Boolean).slice(0, 5);
      if (__DEV__) console.info('[engagement] home-carousel items ready', { apiCount: responseItems.length, displayCount: fresh.length });
      const resolved = await cacheImages(fresh);
      await AsyncStorage.setItem(CACHE_KEY, JSON.stringify(resolved));
      setItems(resolved);
      setImageFallback({});
      setIndex(0);
    } catch (error) { if (__DEV__) console.warn('[engagement] home-carousel refresh failed; keeping cached items', { message: error.message, status: error.response?.status }); }
  }, [focused, refreshKey]);

  useEffect(() => { if (focused) load(); }, [focused, load, refreshKey]);
  useEffect(() => {
    if (!focused) return undefined;
    return NetInfo.addEventListener((state) => {
      if (state.isConnected && state.isInternetReachable !== false) load();
    });
  }, [focused, load]);
  useEffect(() => {
    if (!focused || items.length < 2) return undefined;
    const timer = setInterval(() => setIndex((current) => {
      const next = (current + 1) % items.length;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      return next;
    }), 6000);
    return () => clearInterval(timer);
  }, [focused, items.length]);

  const open = async (item) => {
    if (!item.buttonLabel || !item.actionUrl) return;
    const network = await NetInfo.fetch();
    if (!network.isConnected || network.isInternetReachable === false) {
      Alert.alert('Internet required', 'Connect to the internet to open this content.');
      return;
    }
    if (item.actionType === 'internal') {
      navigation?.navigate('SettingsStack', { screen: 'CampaignWebPage', params: { url: item.actionUrl, title: item.title || item.buttonLabel } });
      return;
    }
    Linking.openURL(item.actionUrl).catch(() => Alert.alert('Unable to open link', 'Please try again in a moment.'));
  };
  if (!items.length) return null;
  return <View onLayout={(event) => setContainerWidth(Math.round(event.nativeEvent.layout.width))} style={{ width: '100%' }}>
    <FlatList ref={listRef} data={items} horizontal pagingEnabled showsHorizontalScrollIndicator={false} keyExtractor={(item) => item.id}
      onMomentumScrollEnd={(event) => setIndex(Math.round(event.nativeEvent.contentOffset.x / Math.max(1, event.nativeEvent.layoutMeasurement.width)))}
      renderItem={({ item }) => {
        const canOpen = Boolean(item.buttonLabel && item.actionUrl);
        return <Pressable disabled={!canOpen} onPress={() => open(item)} accessibilityRole={canOpen ? 'button' : undefined} accessibilityLabel={canOpen ? item.buttonLabel : item.title || 'Home promotion'} style={{ width: slideWidth, height: slideHeight, borderRadius: radii.lg, overflow: 'hidden', backgroundColor: colors.surface.raised, elevation: 2 }}>
          <Image source={{ uri: imageFallback[item.id] ? item.imageUrl : item.imageUri }} resizeMode="cover" style={{ width: '100%', height: '100%' }} onLoad={() => { if (__DEV__) console.info('[engagement] carousel image loaded', { id: item.id, cached: !imageFallback[item.id] }); }} onError={(event) => { if (__DEV__) console.warn('[engagement] carousel image failed', { id: item.id, cached: !imageFallback[item.id], message: event.nativeEvent?.error }); setImageFallback((current) => ({ ...current, [item.id]: true })); }} />
          {canOpen && <View style={{ position: 'absolute', right: spacing.sm, bottom: spacing.sm, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radii.pill, backgroundColor: 'rgba(0,0,0,0.58)', flexDirection: 'row', alignItems: 'center', gap: 4 }}><Text style={[typography.label, { color: '#fff', fontSize: 11 }]}>{item.buttonLabel}</Text><ArrowUpRight size={13} color="#fff" /></View>}
        </Pressable>;
      }} />
    {items.length > 1 && <View accessibilityLabel={`${index + 1} of ${items.length}`} style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: 6, marginTop: spacing.sm }}>{items.map((item, dotIndex) => <View key={item.id} style={{ width: dotIndex === index ? 17 : 6, height: 6, borderRadius: 4, backgroundColor: dotIndex === index ? colors.brand.primary : colors.surface.border }} />)}</View>}
  </View>;
}
