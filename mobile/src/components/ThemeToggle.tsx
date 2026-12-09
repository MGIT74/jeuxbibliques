import { useTheme } from '../contexts/ThemeContext';
import { PressableScale } from './PressableScale';
import { Icon } from './Icon';
export function ThemeToggle() {
  const { colors, mode, toggle } = useTheme();
  return <PressableScale accessibilityRole="button" accessibilityLabel={mode === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'} onPress={toggle}
    style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, justifyContent: 'center', alignItems: 'center' }}>
    <Icon name={mode === 'dark' ? 'sunny-outline' : 'moon-outline'} size={22} color={colors.ink} />
  </PressableScale>;
}
