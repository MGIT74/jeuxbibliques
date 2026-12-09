import { useTheme } from '../contexts/ThemeContext';
import { PressableScale } from './PressableScale';
import { Icon } from './Icon';
export function ThemeToggle({ size = 44 }: { size?: number } = {}) {
  const { colors, mode, toggle } = useTheme();
  return <PressableScale accessibilityRole="button" accessibilityLabel={mode === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'} onPress={toggle}
    style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' }}>
    <Icon name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'} size={size <= 38 ? 20 : 22} color={colors.ink} />
  </PressableScale>;
}
