import { useTheme } from '../src/contexts/ThemeContext';
import type { Palette } from '../src/theme';
import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { api } from '../src/lib/api';
import { getLastSeen, markAllSeen } from '../src/lib/notifications';
import type { AppNotification } from '../src/lib/types';
import { Loading, ScreenHeader } from '../src/components/ui';
import { FadeIn } from '../src/components/PressableScale';
import { Icon, IconName } from '../src/components/Icon';
import { colors, fonts } from '../src/theme';

const TYPE: Record<AppNotification['type'], { icon: IconName; color: string }> = {
  info: { icon: 'information-circle', color: colors.lapis },
  success: { icon: 'checkmark-circle', color: colors.green },
  warning: { icon: 'warning', color: '#d98a1f' },
  urgent: { icon: 'alert-circle', color: colors.red },
};

function ago(iso: string) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return d < 30 ? `il y a ${d} j` : new Date(iso).toLocaleDateString('fr-FR');
}

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [lastSeen, setLastSeen] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      setLastSeen(await getLastSeen());
      try { setItems(await api.get<AppNotification[]>('/notifications')); } catch (e) { setError((e as Error).message); setItems([]); }
      markAllSeen();
    })();
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title="Notifications" />
      {items === null ? <Loading /> : (
        <FlatList
          data={items}
          keyExtractor={(n) => n.id}
          contentContainerStyle={{ padding: 16, gap: 10 }}
          ListEmptyComponent={<Text style={s.empty}>{error ?? 'Aucune notification pour le moment.'}</Text>}
          renderItem={({ item, index }) => {
            const t = TYPE[item.type] ?? TYPE.info;
            const unread = new Date(item.created_at).getTime() > lastSeen;
            return (
              <FadeIn delay={index * 50}>
                <View style={[s.card, unread && { borderColor: colors.gold }]}>
                  <Icon name={t.icon} size={24} color={t.color} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text style={s.title}>{item.title}</Text>
                      {unread && <View style={s.dot} />}
                    </View>
                    <Text style={s.msg}>{item.message}</Text>
                    <Text style={s.date}>{ago(item.created_at)}</Text>
                  </View>
                </View>
              </FadeIn>
            );
          }}
        />
      )}
    </View>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  empty: { fontFamily: fonts.body, fontSize: 15, color: (colors.ink + '99'), textAlign: 'center', marginTop: 40 },
  card: { flexDirection: 'row', gap: 12, backgroundColor: colors.surface, borderRadius: 16, padding: 14, borderWidth: 1.5, borderColor: colors.border },
  title: { fontFamily: fonts.bodyBold, fontSize: 16, color: colors.ink, flexShrink: 1 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.red },
  msg: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + 'cc'), lineHeight: 20 },
  date: { fontFamily: fonts.body, fontSize: 12, color: (colors.ink + '80') },
});
