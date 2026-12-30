import { trUI } from '../lib/i18n';
import { StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../contexts/ThemeContext';
import { useRoundScore } from '../contexts/RoundScoreContext';
import { fonts, type Palette } from '../theme';
import { PressableScale } from './PressableScale';
import { Icon } from './Icon';
import { PlayerStats } from './PlayerStats';

export function GameHeader({ title, onExit }: { title: string; onExit: () => void }) {
  const { colors } = useTheme();
  const round = useRoundScore();
  const s = styles(colors);
  return (
    <View style={s.header}>
      <View style={s.row}>
        <PressableScale accessibilityRole="button" accessibilityLabel={trUI("Retour aux jeux")} onPress={onExit} style={s.back} hitSlop={6}>
          <Icon name="chevron-back" size={23} color={colors.ink} />
        </PressableScale>
        <Text style={s.title} numberOfLines={2}>{title}</Text>
        <PlayerStats compact />
      </View>
      {round && (
        <View style={s.progressRow} accessibilityLabel={`Score de la partie : ${round.score} sur ${round.max}`}>
          <Text style={s.progressLabel}>{trUI("Score de la partie")}</Text>
          <View style={s.track}><View style={[s.fill, { width: `${Math.min(100, Math.max(0, round.score / round.max * 100))}%` }]} /></View>
          <Text style={s.progressValue}>{round.score}/{round.max}</Text>
        </View>
      )}
    </View>
  );
}
const styles = (c: Palette) => StyleSheet.create({
  header: { paddingHorizontal: 12, paddingVertical: 8, gap: 8, backgroundColor: c.parchment, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  back: { width: 40, height: 40, borderRadius: 20, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, alignItems: 'center', justifyContent: 'center' },
  title: { flex: 1, fontFamily: fonts.displayBold, fontSize: 16, color: c.ink, lineHeight: 20 },
  progressRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 4, paddingBottom: 2 },
  progressLabel: { color: c.muted, fontFamily: fonts.body, fontSize: 12 },
  track: { height: 5, flex: 1, backgroundColor: c.parchmentDim, borderRadius: 4, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: c.goldDim, borderRadius: 4 },
  progressValue: { color: c.goldDim, fontFamily: fonts.bodyBold, fontVariant: ['tabular-nums'], fontSize: 13 },
});
