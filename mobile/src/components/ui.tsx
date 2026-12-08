import { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { colors, fonts, radius } from '../theme';

export function Button({
  title, onPress, loading, disabled, variant = 'primary', style,
}: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'primary' | 'ghost'; style?: ViewStyle;
}) {
  const isPrimary = variant === 'primary';
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        s.button,
        isPrimary ? s.primary : s.ghost,
        (disabled || loading) && { opacity: 0.55 },
        pressed && { transform: [{ scale: 0.98 }] },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? colors.ink : colors.gold} />
      ) : (
        <Text style={[s.buttonText, { color: isPrimary ? colors.ink : colors.goldDim }]}>{title}</Text>
      )}
    </Pressable>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return <View style={[s.card, style]}>{children}</View>;
}

export function Loading() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator size="large" color={colors.gold} />
    </View>
  );
}

const s = StyleSheet.create({
  button: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  primary: { backgroundColor: colors.gold },
  ghost: { borderWidth: 1.5, borderColor: colors.gold, backgroundColor: 'transparent' },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 16 },
  card: {
    backgroundColor: '#fff', borderRadius: radius.tile, padding: 16,
    borderWidth: 1, borderColor: 'rgba(212,165,55,0.2)',
    shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
});
