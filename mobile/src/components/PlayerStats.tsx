import { StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { fonts, type Palette } from '../theme';
import { GameMotion } from './GameMotion';
import { Icon } from './Icon';

/** Shared, reactive wallet display: never owns a separate copy of the balances. */
export function PlayerStats({ compact = false, immersive = false }: { compact?: boolean; immersive?: boolean }) {
  const { user } = useAuth();
  const { colors } = useTheme();
  const s = styles(colors);
  if (!user) return null;
  return (
    <View style={s.row}>
      <View accessible accessibilityLabel={`${user.total_points} points cumulés`} style={[s.chip, compact && s.compact, immersive && {backgroundColor:"#192d3b55",borderColor:"#ffffff88"}]}>
        <Icon name="trophy" size={compact ? 15 : 17} color={colors.goldDim} />
        <GameMotion key={user.total_points} effect="success"><Text style={[s.number,immersive&&{color:"#fff"}]} numberOfLines={1}>{user.total_points}</Text></GameMotion>
      </View>
      <View accessible accessibilityLabel={`${user.hearts} cœurs disponibles`} style={[s.chip, compact && s.compact, immersive && {backgroundColor:"#192d3b55",borderColor:"#ffffff88"}]}>
        <Icon name="heart" size={compact ? 15 : 17} color={colors.coral} />
        <GameMotion key={user.hearts} effect="success"><Text style={[s.number,immersive&&{color:"#fff"}]} numberOfLines={1}>{user.hearts}</Text></GameMotion>
      </View>
    </View>
  );
}

const styles = (c: Palette) => StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 6, flexShrink: 0 },
  chip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5, minHeight: 34, minWidth: 48, paddingHorizontal: 10, borderRadius: 18, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  compact: { minHeight: 30, minWidth: 44, paddingHorizontal: 7 },
  number: { color: c.ink, fontFamily: fonts.bodyBold, fontVariant: ['tabular-nums'], fontSize: 13 },
});
