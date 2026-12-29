import { apiClient } from './apiClient';

export async function getHomePopup() {
  const { data } = await apiClient.get('/engagement/home-popup', {
    headers: { 'Cache-Control': 'no-cache' },
  });
  return data?.popup || null;
}

export async function getHomeCarousel() {
  const { data } = await apiClient.get('/engagement/home-carousel', {
    headers: { 'Cache-Control': 'no-cache' },
  });
  return Array.isArray(data?.items) ? data.items : [];
}

export async function getTutorialVideos(lang) {
  const { data } = await apiClient.get('/engagement/tutorial-videos', {
    params: { lang },
    headers: { 'Cache-Control': 'no-cache' },
  });
  return Array.isArray(data?.videos) ? data.videos : [];
}
