import { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import { api } from '../lib/api';
import type { Banner } from '../lib/types';
import { colors } from '../theme';

export function BannerSlider() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [index, setIndex] = useState(0);
  const [w, setW] = useState(0); // largeur réelle disponible (téléphone ou iPad)
  const h = Math.round(w / 3);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    api.get<Banner[]>('/banners').then(setBanners).catch(() => {});
  }, []);

  useEffect(() => {
    if (banners.length < 2) return;
    timer.current = setInterval(() => setIndex((i) => (i + 1) % banners.length), 5000);
    return () => { if (timer.current) clearInterval(timer.current); };
  }, [banners.length]);

  if (banners.length === 0) return null;
  const banner = banners[index % banners.length];

  function onPress() {
    // Comptage du clic sans jamais retarder l'ouverture du lien
    api.post(`/banners/${banner.id}/click`).catch(() => {});
    if (banner.link_url) Linking.openURL(banner.link_url).catch(() => {});
  }

  return (
    <View style={{ marginHorizontal: 16, marginBottom: 16 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Pressable onPress={onPress} disabled={!banner.link_url}>
        <Image source={{ uri: banner.image_url }} style={{ width: '100%', height: h || 120, borderRadius: 14 }} contentFit="cover" transition={250} />
      </Pressable>
      {banners.length > 1 && (
        <View style={s.dots}>
          {banners.map((b, i) => (
            <View key={b.id} style={[s.dot, i === index % banners.length && s.dotActive]} />
          ))}
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 8 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: 'rgba(26,35,51,0.2)' },
  dotActive: { backgroundColor: colors.gold, width: 18 },
});
