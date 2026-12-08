import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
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
import { Icon, GAME_ICONS, GAME_COLORS } from '../../src/components/Icon';
import { colors, fonts, radius } from '../../src/theme';

export default function HomeScreen() {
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
    if (!user) router.push('/auth');
    else router.push({ pathname: '/game/[slug]', params: { slug: game.slug } });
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
              <Text style={s.title}>Jeux Bibliques</Text>
              <Text style={s.subtitle}>{user ? `Shalom, ${user.username ?? ''}` : 'Étudie la Bible en jouant'}</Text>
            </View>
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
          {!user && (
            <PressableScale onPress={() => router.push('/auth')} style={s.invite}>
              <Icon name="sparkles" size={18} color={colors.goldBright} />
              <Text style={s.inviteText}>Crée ton compte pour jouer gratuitement à vie</Text>
            </PressableScale>
          )}
          {error && <Text style={s.error}>{error} Tire vers le bas pour réessayer.</Text>}
        </View>
      }
      renderItem={({ item, index }) => (
        <FadeIn delay={index * 60} style={{ flex: 1 }}>
        <PressableScale onPress={() => openGame(item)} style={s.tile} scaleTo={0.93}>
          {item.cover_image_url ? (
            <Image source={{ uri: item.cover_image_url }} style={s.cover} contentFit="cover" />
          ) : (
            <View style={[s.cover, s.coverFallback, { backgroundColor: (GAME_COLORS[item.color ?? ''] ?? colors.lapis) + '22' }]}>
              <View style={[s.seal, { backgroundColor: GAME_COLORS[item.color ?? ''] ?? colors.lapis }]}>
                <Icon name={GAME_ICONS[item.icon ?? ''] ?? 'book'} size={34} color="#fff" />
              </View>
            </View>
          )}
          <Text style={s.tileName} numberOfLines={2}>{item.name}</Text>
        </PressableScale>
        </FadeIn>
      )}
    />
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12 },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: 'rgba(26,35,51,0.65)', marginTop: 2 },
  stats: { alignItems: 'flex-end', gap: 4 },
  bell: { marginRight: 14, padding: 4 },
  bellBadge: { position: 'absolute', top: -2, right: -4, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: colors.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  bellBadgeText: { color: '#fff', fontFamily: fonts.bodyBold, fontSize: 10 },
  statRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  seal: { width: 72, height: 72, borderRadius: 36, alignItems: 'center', justifyContent: 'center', borderWidth: 3, borderColor: 'rgba(212,165,55,0.6)' },
  stat: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.goldDim },
  invite: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginHorizontal: 16, marginBottom: 16, backgroundColor: colors.ink, borderRadius: 14, padding: 14 },
  inviteText: { color: colors.goldBright, fontFamily: fonts.bodyBold, textAlign: 'center' },
  error: { color: colors.red, fontFamily: fonts.body, marginHorizontal: 16, marginBottom: 12 },
  tile: {
    flex: 1, backgroundColor: '#fff', borderRadius: radius.tile, overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(212,165,55,0.25)',
    shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 10, shadowOffset: { width: 0, height: 5 }, elevation: 3,
  },
  cover: { width: '100%', aspectRatio: 1 },
  coverFallback: { backgroundColor: colors.parchmentDim, alignItems: 'center', justifyContent: 'center' },
  tileName: { fontFamily: fonts.display, fontSize: 15, color: colors.ink, padding: 10, minHeight: 56 },
});
