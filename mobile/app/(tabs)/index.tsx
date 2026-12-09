import { useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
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
import { getGameArtwork, gameArt } from '../../src/lib/gameArtwork';

export default function HomeScreen() {
  const { colors } = useTheme();
  const s = styles(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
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

  function openGame(game: Game) {
    router.push({ pathname: '/game/[slug]', params: { slug: game.slug } });
  }

  if (loading) return <Loading />;

  return (
    <FlatList
      data={games}
      keyExtractor={(g) => g.id}
      key={`grid-${columns}`}
      numColumns={columns}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, gap: 12 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.gold} />}
      ListHeaderComponent={
        <View>
          <View style={s.header}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>jeuxbibliques.</Text>
              <Text style={s.subtitle}>{user ? `Shalom, ${user.username ?? ''}` : 'Étudie la Bible en jouant'}</Text>
            </View>
            <ThemeToggle />
            {user && (
              <PressableScale onPress={() => router.push('/notifications')} style={s.bell} hitSlop={8}>
                <Icon name="notifications-outline" size={24} color={colors.ink} />
                {unread > 0 && <View style={s.bellBadge}><Text style={s.bellBadgeText}>{unread > 9 ? '9+' : unread}</Text></View>}
              </PressableScale>
            )}
            {user && (
              <View style={s.stats}>
                <View style={s.statRow}><Icon name="trophy" size={15} color={colors.goldDim} /><Text style={s.stat}>{user.total_points}</Text></View>
                <View style={s.statRow}><Icon name="heart" size={15} color={colors.coral} /><Text style={s.stat}>{user.hearts}</Text></View>
              </View>
            )}
          </View>
          <BannerSlider />
          <View style={s.section}>
            <Text style={s.heading}>Choisis ton aventure</Text>
            <Text style={s.subtitle}>À toi de jouer !</Text>
          </View>
          {error && <Text style={s.error}>{error} Tire vers le bas pour réessayer.</Text>}
        </View>
      }
      renderItem={({ item, index }) => {
        const artwork = getGameArtwork(item);
        const accent = gameArt[item.slug]?.accent ?? colors.gold;
        return (
          <FadeIn delay={Math.min(index, 9) * 55} style={{ flex: 1 }}>
            <PressableScale accessibilityRole="button" accessibilityLabel={`Jouer à ${item.name}`} onPress={() => openGame(item)} style={s.tile} scaleTo={0.96}>
              {artwork ? <Image source={artwork} style={s.cover} contentFit="cover" /> : (
                <View style={[s.cover, s.coverFallback, { backgroundColor: accent }]}>
                  <Icon name={GAME_ICONS[item.icon ?? ''] ?? 'book'} size={42} color="#1a2333" />
                </View>
              )}
              <View style={s.details}>
                <Text style={s.tileName} numberOfLines={2}>{item.name}</Text>
                <View style={s.meta}>
                  <Text style={s.age}>{item.min_age}+ ans</Text>
                  <View style={[s.play, {backgroundColor: accent}]}><Icon name="play" size={16} color="#18181c" /></View>
                </View>
              </View>
            </PressableScale>
          </FadeIn>
        );
      }}
    />
  );
}

const styles = (c: Palette) => StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 16, gap: 10 },
  title: { fontFamily: fonts.displayBold, fontSize: 19, color: c.ink, letterSpacing: -1 },
  subtitle: { fontFamily: fonts.body, fontSize: 13, color: c.muted, marginTop: 3 },
  heading: { fontFamily: fonts.displayBold, fontSize: 26, color: c.ink, letterSpacing: -1.1 },
  section: { paddingHorizontal: 16, paddingBottom: 5, paddingTop: 4 },
  stats: { alignItems: 'flex-end', gap: 4 },
  bell: { padding: 5 },
  bellBadge: { position: 'absolute', top: -2, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: c.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  bellBadgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 10 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  stat: { fontFamily: fonts.bodyBold, fontSize: 13, color: c.ink },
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
