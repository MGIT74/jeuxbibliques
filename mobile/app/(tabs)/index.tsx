import { trUI, useLocale } from '../../src/lib/i18n';
import { LanguagePicker } from '../../src/components/LanguagePicker';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter, useFocusEffect } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/lib/api';
import type { Game } from '../../src/lib/types';
import { useAuth } from '../../src/contexts/AuthContext';
import { BannerSlider } from '../../src/components/BannerSlider';
import { useUnreadNotifications } from '../../src/lib/notifications';
import { useLayout } from '../../src/lib/layout';
import { Loading } from '../../src/components/ui';
import { PressableScale, FadeIn } from '../../src/components/PressableScale';
import { Icon, GAME_ICONS } from '../../src/components/Icon';
import { fonts, radius, type Palette } from '../../src/theme';

import { useTheme } from '../../src/contexts/ThemeContext';
import { ThemeToggle } from '../../src/components/ThemeToggle';
import { PlayerStats } from '../../src/components/PlayerStats';
import { getGameArtwork, gameArt } from '../../src/lib/gameArtwork';

export default function HomeScreen() {
  const locale=useLocale();
  const { colors } = useTheme();
  const s = styles(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, refreshProfile } = useAuth();
  const unread = useUnreadNotifications(!!user);
  const { columns } = useLayout();
  const [games, setGames] = useState<Game[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await api.get<Game[]>('/games');
      setGames(data.sort((a, b) => a.min_age - b.min_age));
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useEffect(() => { load(); }, [load]);
  useFocusEffect(useCallback(() => { void refreshProfile(); }, [refreshProfile]));

  function openGame(game: Game) {
    router.push({ pathname: '/game/[slug]', params: { slug: game.slug } });
  }

  return (
    <View style={{ flex: 1, paddingTop: insets.top }}>
      <View style={s.header}>
        <View style={s.brandRow}>
          <Image source={require('../../assets/icon.png')} style={s.logo} />
          <Text style={s.title} numberOfLines={1}>jeuxbibliques.</Text>
          <ThemeToggle size={38} />
          <PressableScale accessibilityRole="button" accessibilityLabel={trUI("Notifications")} onPress={() => router.push('/notifications')} style={s.bell} hitSlop={4}>
            <Icon name="notifications-outline" size={21} color={colors.ink} />
            {unread > 0 && <View style={s.bellBadge}><Text style={s.bellBadgeText}>{unread > 9 ? '9+' : unread}</Text></View>}
          </PressableScale>
        </View>
        <View style={s.playerRow}>
          <Text style={[s.subtitle, { flex: 1 }]} numberOfLines={1}>{user ? `Shalom, ${user.username ?? ''}` : trUI('Bienvenue')}</Text>
          <PlayerStats />
        </View>
      </View>
      <LanguagePicker />
      {loading ? <Loading /> : <FlatList
      data={games}
      keyExtractor={(g) => g.id}
      key={`grid-${columns}`}
      numColumns={columns}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
      contentContainerStyle={{ paddingTop: 12, paddingBottom: 24, gap: 12 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); void refreshProfile(); }} tintColor={colors.gold} />}
      ListHeaderComponent={
        <View>
          <BannerSlider />
          {locale!=='fr' && <Text style={{color:colors.muted,fontSize:12,paddingHorizontal:16,paddingVertical:6}}>{trUI('Les versets traduits sont des adaptations pédagogiques. Certains contenus personnalisés peuvent rester en français.')}</Text>}
          <PressableScale accessibilityRole="button" accessibilityLabel="Jouer à David, l’aventure du berger" onPress={() => router.push({ pathname: '/game/[slug]', params: { slug: 'david' } })} style={{margin:16, borderRadius:20, overflow:'hidden', backgroundColor:colors.surface, borderWidth:1,borderColor:colors.border}}>
            <Image source={require('../../assets/david/cover.jpg')} style={{width:'100%',aspectRatio:16/9}} contentFit="cover"/>
            <View style={{padding:14,gap:5}}>
              <Text style={{color:'#85b84b',fontWeight:'800',fontSize:12,letterSpacing:1}}>{trUI("NOUVEAU · AVENTURE BIBLIQUE")}</Text>
              <Text style={{color:colors.ink,fontSize:21,fontFamily:fonts.displayBold}}>{trUI("David — L’aventure du berger")}</Text>
              <Text style={{color:colors.muted,fontSize:13}}>{trUI("2 chapitres · 7+ ans · Jouer →")}</Text>
            </View>
          </PressableScale>
          <View style={s.section}>
            <Text style={s.heading}>{trUI("Choisis ton aventure")}</Text>
            <Text style={s.subtitle}>{trUI("À toi de jouer !")}</Text>
          </View>
          {error && <Text style={s.error}>{error} Tire vers le bas pour réessayer.</Text>}
        </View>
      }
      renderItem={({ item, index }) => {
        const artwork = getGameArtwork(item);
        const accent = gameArt[item.slug]?.accent ?? colors.gold;
        return (
          <FadeIn delay={Math.min(index, 9) * 55} style={{ flex: 1 }}>
            <PressableScale accessibilityRole="button" accessibilityLabel={`${trUI('Jouer à')} ${trUI(item.name)}`} onPress={() => openGame(item)} style={s.tile} scaleTo={0.96}>
              {artwork ? <Image source={artwork} style={s.cover} contentFit="cover" /> : (
                <View style={[s.cover, s.coverFallback, { backgroundColor: accent }]}>
                  <Icon name={GAME_ICONS[item.icon ?? ''] ?? 'book'} size={42} color="#1a2333" />
                </View>
              )}
              <View style={s.details}>
                <Text style={s.tileName} numberOfLines={2}>{trUI(item.name)}</Text>
                <View style={s.meta}>
                  <Text style={s.age}>{item.min_age}+ {trUI('ans')}</Text>
                  <View style={[s.play, {backgroundColor: accent}]}><Icon name="play" size={16} color="#18181c" /></View>
                </View>
              </View>
            </PressableScale>
          </FadeIn>
        );
      }}
    />}
    </View>
  );
}

const styles = (c: Palette) => StyleSheet.create({
  header: { paddingHorizontal: 16, paddingTop: 5, paddingBottom: 8, gap: 7, backgroundColor: c.parchment, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  playerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  logo: { width: 33, height: 33, borderRadius: 9 },
  title: { flex: 1, fontFamily: fonts.displayBold, fontSize: 18, color: c.ink, letterSpacing: -.8 },
  subtitle: { fontFamily: fonts.body, fontSize: 13, color: c.muted, marginTop: 3 },
  heading: { fontFamily: fonts.displayBold, fontSize: 26, color: c.ink, letterSpacing: -1.1 },
  section: { paddingHorizontal: 16, paddingBottom: 5, paddingTop: 4 },
  bell: { width: 38, height: 38, borderRadius: 19, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  bellBadge: { position: 'absolute', top: -2, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  bellBadgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 10 },
  error: { color: c.red, fontFamily: fonts.body, marginHorizontal: 16, marginBottom: 12 },
  tile: { flex: 1, backgroundColor: c.surface, borderRadius: radius.tile, overflow: 'hidden', borderWidth: 1, borderColor: c.border },
  cover: { width: '100%', aspectRatio: 0.75 },
  coverFallback: { alignItems: 'center', justifyContent: 'center' },
  details: { flex: 1, padding: 10, gap: 6 },
  tileName: { fontFamily: fonts.displayBold, fontSize: 14, color: c.ink, minHeight: 40 },
  meta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto' },
  age: { color: c.muted, fontFamily: fonts.bodyBold, fontSize: 12 },
  play: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
});
