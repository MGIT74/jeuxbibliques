import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { PressableScale } from './PressableScale';
import { colors, fonts, radius } from '../theme';

export function Button({
  title, onPress, loading, disabled, variant = 'primary', style,
}: {
  title: string; onPress: () => void; loading?: boolean; disabled?: boolean;
  variant?: 'primary' | 'ghost' | 'danger'; style?: ViewStyle;
}) {
  const { colors } = useTheme();
  const s = make_s(colors);
  const isPrimary = variant !== 'ghost';
  const textColor = variant === 'danger' ? (colors.parchment === '#0b0b0d' ? '#26120e' : '#fff') : isPrimary ? colors.accentText : colors.goldDim;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled || loading}
      style={[
        s.button,
        variant === 'danger' ? s.danger : isPrimary ? s.primary : s.ghost,
        (disabled || loading) && { opacity: 0.55 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <Text style={[s.buttonText, { color: textColor }]}>{title}</Text>
      )}
    </PressableScale>
  );
}

export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const { colors } = useTheme();
  const s = make_s(colors);
  return <View style={[s.card, style]}>{children}</View>;
}

export function Loading() {
  const { colors } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 40 }}>
      <ActivityIndicator size="large" color={colors.gold} />
    </View>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  button: { paddingVertical: 14, paddingHorizontal: 20, borderRadius: radius.button, alignItems: 'center', justifyContent: 'center', minHeight: 48 },
  primary: { backgroundColor: colors.gold },
  danger: { backgroundColor: colors.red },
  ghost: { borderWidth: 1.5, borderColor: colors.gold, backgroundColor: 'transparent' },
  buttonText: { fontFamily: fonts.bodyBold, fontSize: 16 },
  card: {
    backgroundColor: colors.surface, borderRadius: radius.tile, padding: 16,
    borderWidth: 1, borderColor: colors.border,
    shadowColor: colors.ink, shadowOpacity: 0.12, shadowRadius: 12, shadowOffset: { width: 0, height: 6 }, elevation: 3,
  },
});

// ---- Formulaires et en-têtes d'écran ----
import { TextInput, TextInputProps, Pressable as RNPressable } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from './Icon';

export function Field({ label, ...props }: TextInputProps & { label: string }) {
  const { colors } = useTheme();
  const f = make_f(colors);
  return (
    <View style={{ gap: 6 }}>
      <Text style={f.label}>{label}</Text>
      <TextInput placeholderTextColor={colors.muted} {...props} style={[f.input, props.multiline && { minHeight: 120, textAlignVertical: 'top' }, props.style]} />
    </View>
  );
}

export function Notice({ text, kind }: { text: string; kind: 'error' | 'success' | 'info' }) {
  const { colors } = useTheme();
  const f = make_f(colors);
  const color = kind === 'error' ? colors.red : kind === 'success' ? colors.green : colors.lapis;
  return (
    <View style={[f.notice, { borderColor: color, backgroundColor: color + '18' }]}>
      <Icon name={kind === 'error' ? 'alert-circle' : kind === 'success' ? 'checkmark-circle' : 'information-circle'} size={18} color={color} />
      <Text style={[f.noticeText, { color }]}>{text}</Text>
    </View>
  );
}

export function ScreenHeader({ title }: { title: string }) {
  const { colors } = useTheme();
  const f = make_f(colors);
  const router = useRouter();
  const insets = useSafeAreaInsets();
  return (
    <View style={[f.header, { paddingTop: insets.top + 6 }]}>
      <RNPressable onPress={() => router.back()} hitSlop={12} style={f.back}>
        <Icon name="chevron-back" size={22} color={colors.goldDim} />
        <Text style={f.backText}>Retour</Text>
      </RNPressable>
      <Text style={f.title} numberOfLines={1}>{title}</Text>
      <View style={{ width: 80 }} />
    </View>
  );
}

const make_f = (colors: Palette) => StyleSheet.create({
  label: { fontFamily: fonts.bodyBold, fontSize: 14, color: (colors.ink + 'cc') },
  input: {
    backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: (colors.goldDim + '66'),
    paddingHorizontal: 16, paddingVertical: 14, fontFamily: fonts.body, fontSize: 16, color: colors.ink,
  },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderRadius: 12, padding: 12 },
  noticeText: { flex: 1, fontFamily: fonts.bodyBold, fontSize: 14 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 10 },
  back: { flexDirection: 'row', alignItems: 'center', width: 80 },
  backText: { fontFamily: fonts.bodyBold, color: colors.goldDim, fontSize: 16 },
  title: { fontFamily: fonts.display, fontSize: 18, color: colors.ink, flex: 1, textAlign: 'center' },
});
