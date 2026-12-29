import { apiClient } from './apiClient';

export async function getHomePopup() {
  const { data } = await apiClient.get('/engagement/home-popup', {
    headers: { 'Cache-Control': 'no-cache' },
  });
  return data?.popup || null;
}

export async function getHomeCarousel() {
  try {
    const response = await apiClient.get('/engagement/home-carousel', {
      headers: { 'Cache-Control': 'no-cache' },
    });
    const items = Array.isArray(response.data?.items) ? response.data.items : [];
    if (__DEV__) console.info('[engagement] home-carousel response', { status: response.status, keys: Object.keys(response.data || {}), itemCount: items.length, sampleFields: items[0] ? Object.keys(items[0]) : [] });
    return items;
  } catch (error) {
    if (__DEV__) console.warn('[engagement] home-carousel request failed', { baseURL: error.config?.baseURL, path: error.config?.url, status: error.response?.status, code: error.code, message: error.message, responseBody: typeof error.response?.data === 'string' ? error.response.data.slice(0, 240) : error.response?.data });
    throw error;
  }
}

export async function getTutorialVideos(lang) {
  try {
    const response = await apiClient.get('/engagement/tutorial-videos', {
      params: { lang },
      headers: { 'Cache-Control': 'no-cache' },
    });
    const videos = Array.isArray(response.data?.videos) ? response.data.videos : [];
    if (__DEV__) console.info('[engagement] tutorial-videos response', { status: response.status, lang, keys: Object.keys(response.data || {}), videoCount: videos.length, sampleFields: videos[0] ? Object.keys(videos[0]) : [] });
    return videos;
  } catch (error) {
    if (__DEV__) console.warn('[engagement] tutorial-videos request failed', { baseURL: error.config?.baseURL, path: error.config?.url, status: error.response?.status, lang, code: error.code, message: error.message, responseBody: typeof error.response?.data === 'string' ? error.response.data.slice(0, 240) : error.response?.data });
    throw error;
  }
}
