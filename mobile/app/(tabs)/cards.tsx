import { CardStoryButton, CardStoryDialog } from '../../src/components/CardStory';
import { useTheme } from '../../src/contexts/ThemeContext';
import type { Palette } from '../../src/theme';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api } from '../../src/lib/api';
import type { Card as CardT } from '../../src/lib/types';
import { useAuth } from '../../src/contexts/AuthContext';
import { Button, Loading } from '../../src/components/ui';
import { Icon } from '../../src/components/Icon';
import { FadeIn } from '../../src/components/PressableScale';
import { useLayout } from '../../src/lib/layout';
import { colors, fonts, radius } from '../../src/theme';

export default function CardsScreen() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { columns } = useLayout();
  const [storyCard, setStoryCard] = useState<CardT | null>(null);
  const [all, setAll] = useState<CardT[]>([]);
  const [mine, setMine] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setAll(await api.get<CardT[]>('/cards'));
      if (user) {
        const res = await api.get<{ cards: CardT[] }>('/my-cards');
        setMine(new Set(res.cards.map((c) => c.id)));
      }
    } catch { /* affiche ce qui est disponible */ }
    setLoading(false);
  }, [user]);

  useEffect(() => { load(); }, [load]);

  if (loading) return <Loading />;

  return (
    <>
    <FlatList
      data={all}
      keyExtractor={(c) => c.id}
      key={`grid-${columns + 1}`}
      numColumns={columns + 1}
      columnWrapperStyle={{ gap: 12, paddingHorizontal: 16 }}
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 24, gap: 12 }}
      ListHeaderComponent={
        <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
          <Text style={s.title}>Ma collection</Text>
          {user ? (
            <Text style={s.sub}>{mine.size} / {all.length} cartes débloquées</Text>
          ) : (
            <View style={{ marginTop: 8 }}>
              <Text style={s.sub}>Connecte-toi pour débloquer des cartes en gagnant des points.</Text>
              <Button title="Se connecter" onPress={() => router.push('/auth')} style={{ marginTop: 12 }} />
            </View>
          )}
        </View>
      }
      renderItem={({ item, index }) => {
        const owned = mine.has(item.id);
        return (
          <FadeIn delay={index * 50} style={{ flex: 1 }}>
          <View style={s.card}>
            {item.image_url ? (
              <Image source={{ uri: item.image_url }} style={[s.img, !owned && { opacity: 0.15 }]} contentFit="cover" />
            ) : (
              <View style={[s.img, { backgroundColor: colors.parchmentDim }]} />
            )}
            {!owned && <View style={s.lock}><Icon name="lock-closed" size={30} color={colors.goldDim} /></View>}
            <CardStoryButton onPress={() => setStoryCard(item)} />
            <Text style={s.name} numberOfLines={2}>{owned ? item.name : '???'}</Text>
            <Text style={s.threshold}>{owned ? 'Débloquée' : `${item.points_threshold} points`}</Text>
          </View>
          </FadeIn>
        );
      }}
    />
    {storyCard && <CardStoryDialog card={storyCard} showImage={mine.has(storyCard.id)} onClose={() => setStoryCard(null)} />}
    </>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  title: { fontFamily: fonts.displayBold, fontSize: 28, color: colors.ink },
  sub: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'a6'), marginTop: 2 },
  card: { flex: 1, backgroundColor: colors.surface, borderRadius: radius.tile, overflow: 'hidden', borderWidth: 1, borderColor: colors.border },
  img: { width: '100%', aspectRatio: 0.75 },
  lock: { position: 'absolute', top: '30%', alignSelf: 'center' },
  name: { fontFamily: fonts.display, fontSize: 14, color: colors.ink, paddingHorizontal: 10, paddingTop: 8 },
  threshold: { fontFamily: fonts.body, fontSize: 12, color: colors.goldDim, paddingHorizontal: 10, paddingBottom: 10, paddingTop: 2 },
});
