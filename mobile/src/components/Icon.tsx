import Ionicons from '@expo/vector-icons/Ionicons';
import type { ComponentProps } from 'react';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Icon({ name, size = 20, color }: { name: IconName; size?: number; color: string }) {
  return <Ionicons name={name} size={size} color={color} />;
}

// Icônes des jeux (mêmes que sur le site, équivalents Ionicons)
export const GAME_ICONS: Record<string, IconName> = {
  Search: 'search',
  HelpCircle: 'help-circle',
  BookOpen: 'book',
  MessageCircle: 'chatbubble-ellipses',
  CheckCircle: 'checkmark-circle',
  ArrowUpDown: 'swap-vertical',
  Grid3x3: 'grid',
  Users: 'people',
  PenTool: 'create',
  Gem: 'diamond',
};

export const GAME_COLORS: Record<string, string> = {
  emerald: '#10b981', blue: '#3b82f6', amber: '#f59e0b', rose: '#f43f5e', teal: '#14b8a6',
  orange: '#f97316', sky: '#0ea5e9', cyan: '#06b6d4', lime: '#65a30d', violet: '#8b5cf6',
};
