import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../contexts/ThemeContext';
import { useLocale } from '../lib/i18n';
import { getCardStory, getCardStoryLabels } from '../lib/cardStories';
import { fonts } from '../theme';
import { Icon } from './Icon';

type StoryCard = Parameters<typeof getCardStory>[0] & { image_url?: string | null };

export function CardStoryButton({ onPress, overlay = true }: { onPress: () => void; overlay?: boolean }) {
  const { info } = getCardStoryLabels(useLocale());
  return <Pressable accessibilityRole="button" accessibilityLabel={info} onPress={onPress}
    style={({ pressed }) => [s.info, overlay && s.overlay, { opacity: pressed ? 0.7 : 1 }]}>
    <Icon name="information-circle-outline" size={23} color="#fff" />
  </Pressable>;
}

export function CardStoryDialog({ card, showImage, onClose }: { card: StoryCard; showImage: boolean; onClose: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const locale = useLocale();
  const labels = getCardStoryLabels(locale);
  const story = getCardStory(card, locale);
  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <View style={[s.backdrop, { paddingTop: insets.top + 16, paddingBottom: insets.bottom + 16 }]}>
        <Pressable accessibilityLabel={labels.close} onPress={onClose} style={StyleSheet.absoluteFill} />
        <View accessibilityViewIsModal style={[s.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={s.header}>
            <Icon name="book-outline" color={colors.goldDim} size={22} />
            <Text style={{ flex: 1, fontFamily: fonts.body, color: colors.ink, fontSize: 14 }}>{labels.info}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={labels.close} onPress={onClose} style={s.close}>
              <Icon name="close" color={colors.ink} size={24} />
            </Pressable>
          </View>
          <ScrollView style={{ flexShrink: 1 }} contentContainerStyle={{ gap: 14, paddingBottom: 8 }} showsVerticalScrollIndicator>
            {showImage && !!card.image_url && <Image source={{ uri: card.image_url }} style={[s.image, { backgroundColor: colors.parchmentDim }]} contentFit="contain" />}
            <Text accessibilityRole="header" style={{ fontFamily: fonts.displayBold, color: colors.ink, fontSize: 28 }}>{story.title}</Text>
            <Text style={{ fontFamily: fonts.body, color: colors.ink, fontSize: 16, lineHeight: 25 }}>{story.story}</Text>
            {!!story.virtue && <View style={[s.note, { borderColor: colors.border, backgroundColor: colors.parchmentDim }]}>
              <Text style={{ fontFamily: fonts.displayBold, color: colors.ink }}>{labels.virtue}</Text>
              <Text style={{ fontFamily: fonts.body, color: colors.ink, fontSize: 15 }}>{story.virtue}</Text>
            </View>}
            {!!story.reference && <View style={{ gap: 3 }}>
              <Text style={{ fontFamily: fonts.body, color: colors.ink }}>{labels.reference}</Text>
              <Text style={{ fontFamily: fonts.displayBold, color: colors.ink, fontSize: 15 }}>{story.reference}</Text>
            </View>}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const s = StyleSheet.create({
  info: { width: 40, height: 40, borderRadius: 20, borderWidth: 1, borderColor: '#ffffff70', backgroundColor: '#111111cc', alignItems: 'center', justifyContent: 'center' },
  overlay: { position: 'absolute', top: 8, right: 8, zIndex: 5 },
  backdrop: { flex: 1, backgroundColor: '#000000bf', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 16 },
  panel: { width: '100%', maxWidth: 560, maxHeight: '100%', flexShrink: 1, padding: 18, borderRadius: 24, borderWidth: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 9, marginBottom: 10 },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', height: 220, borderRadius: 14 },
  note: { padding: 12, borderWidth: 1, borderRadius: 14, gap: 5 },
});
