import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/lib/api';
import type { Game } from '../../src/lib/types';
import { useAuth } from '../../src/contexts/AuthContext';
import { BannerSlider } from '../../src/components/BannerSlider';
import { Loading } from '../../src/components/ui';
import { colors, fonts, radius } from '../../src/theme';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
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
      numColumns={2}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, gap: 12 }}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.gold} />}
      ListHeaderComponent={
        <View>
          <View style={s.header}>
            <View style={{ flex: 1 }}>
              <Text style={s.title}>Jeux Bibliques</Text>
              <Text style={s.subtitle}>{user ? `Shalom, ${user.username ?? ''} 👋` : 'Étudie la Bible en jouant'}</Text>
            </View>
            {user && (
              <View style={s.stats}>
                <Text style={s.stat}>🏆 {user.total_points}</Text>
                <Text style={s.stat}>❤️ {user.hearts}</Text>
              </View>
            )}
          </View>
          <BannerSlider />
          {!user && (
            <Pressable onPress={() => router.push('/auth')} style={s.invite}>
              <Text style={s.inviteText}>Crée ton compte pour jouer gratuitement à vie ✨</Text>
            </Pressable>
          )}
          {error && <Text style={s.error}>{error} Tire vers le bas pour réessayer.</Text>}
        </View>
      }
      renderItem={({ item }) => (
        <Pressable onPress={() => openGame(item)} style={({ pressed }) => [s.tile, pressed && { transform: [{ scale: 0.97 }] }]}>
          {item.cover_image_url ? (
            <Image source={{ uri: item.cover_image_url }} style={s.cover} contentFit="cover" />
          ) : (
            <View style={[s.cover, s.coverFallback]}><Text style={{ fontSize: 40 }}>📖</Text></View>
          )}
          <Text style={s.tileName} numberOfLines={2}>{item.name}</Text>
        </Pressable>
      )}
    />
  );
}

const s = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingBottom: 12 },
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  subtitle: { fontFamily: fonts.body, fontSize: 14, color: 'rgba(26,35,51,0.65)', marginTop: 2 },
  stats: { alignItems: 'flex-end', gap: 2 },
  stat: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.goldDim },
  invite: { marginHorizontal: 16, marginBottom: 16, backgroundColor: colors.ink, borderRadius: 14, padding: 14 },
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
