import { useTheme } from '../contexts/ThemeContext';
import type { Palette } from '../theme';
import { ReactNode, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, RefreshControl, ScrollView,
  StyleSheet, Switch, Text, View,
} from 'react-native';
import { Image } from 'expo-image';
import DateTimePicker, { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { Button, ScreenHeader } from '../components/ui';
import { PressableScale } from '../components/PressableScale';
import { Icon, IconName } from '../components/Icon';
import { pickImage } from '../lib/pickImage';
import { tap } from '../lib/feedback';
import { colors, fonts } from '../theme';

/** Écran d'admin : en-tête + contenu défilant avec « tirer pour rafraîchir ». */
export function AdminScreen({ title, children, onRefresh, right }: { title: string; children: ReactNode; onRefresh?: () => Promise<void> | void; right?: ReactNode }) {
  const { colors } = useTheme();
  const [refreshing, setRefreshing] = useState(false);
  return (
    <View style={{ flex: 1 }}>
      <ScreenHeader title={title} />
      {right}
      <ScrollView
        contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? (
          <RefreshControl refreshing={refreshing} tintColor={colors.gold} onRefresh={async () => { setRefreshing(true); await onRefresh(); setRefreshing(false); }} />
        ) : undefined}
      >
        {children}
      </ScrollView>
    </View>
  );
}

export function Centered({ children }: { children: ReactNode }) {
  return <View style={{ alignItems: 'center', justifyContent: 'center', padding: 40, gap: 10 }}>{children}</View>;
}

export function Spinner() {
  const { colors } = useTheme();
  return <Centered><ActivityIndicator size="large" color={colors.gold} /></Centered>;
}

export function Empty({ text }: { text: string }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  return <Centered><Text style={a.muted}>{text}</Text></Centered>;
}

export function StatCard({ label, value, icon, color }: { label: string; value: string | number; icon: IconName; color: string }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  return (
    <View style={a.stat}>
      <View style={[a.statIcon, { backgroundColor: color }]}><Icon name={icon} size={20} color="#fff" /></View>
      <Text style={a.statValue}>{value}</Text>
      <Text style={a.statLabel}>{label}</Text>
    </View>
  );
}

export function StatGrid({ children }: { children: ReactNode }) {
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>{children}</View>;
}

export function Panel({ children, style }: { children: ReactNode; style?: object }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  return <View style={[a.panel, style]}>{children}</View>;
}

export function Badge({ text, color }: { text: string; color: string }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  return <View style={[a.badge, { backgroundColor: color + '22' }]}><Text style={[a.badgeText, { color }]}>{text}</Text></View>;
}

/** Petit bouton icône (modifier, masquer, supprimer…). */
export function IconButton({ icon, color: suppliedColor, onPress, loading, label }: { icon: IconName; color?: string; onPress: () => void; loading?: boolean; label?: string }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  const color = suppliedColor ?? colors.goldDim;
  return (
    <PressableScale onPress={onPress} disabled={loading} style={[a.iconBtn, { backgroundColor: color + '18' }]} accessibilityLabel={label}>
      {loading ? <ActivityIndicator size="small" color={color} /> : <Icon name={icon} size={18} color={color} />}
    </PressableScale>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string }[]; onChange: (v: T) => void }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  return (
    <View style={a.segment}>
      {options.map((o) => (
        <PressableScale key={o.key} onPress={() => onChange(o.key)} style={[a.segItem, value === o.key && a.segOn]} scaleTo={0.97}>
          <Text style={[a.segText, value === o.key && { color: colors.ink }]}>{o.label}</Text>
        </PressableScale>
      ))}
    </View>
  );
}

export function SwitchRow({ label, value, onChange, hint }: { label: string; value: boolean; onChange: (v: boolean) => void; hint?: string }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  return (
    <View style={a.switchRow}>
      <View style={{ flex: 1 }}>
        <Text style={a.switchLabel}>{label}</Text>
        {hint ? <Text style={a.hint}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={(v) => { tap(); onChange(v); }} trackColor={{ true: colors.gold }} />
    </View>
  );
}

/** Fenêtre plein écran pour un formulaire de création / modification. */
export function FormModal({ visible, title, onClose, onSave, saving, saveLabel = 'Enregistrer', children }: {
  visible: boolean; title: string; onClose: () => void; onSave: () => void; saving?: boolean; saveLabel?: string; children: ReactNode;
}) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.parchment }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={a.modalHeader}>
          <PressableScale onPress={onClose} hitSlop={10}><Icon name="close" size={26} color={colors.ink} /></PressableScale>
          <Text style={a.modalTitle} numberOfLines={1}>{title}</Text>
          <View style={{ width: 26 }} />
        </View>
        <ScrollView contentContainerStyle={{ padding: 16, gap: 14, paddingBottom: 48 }} keyboardShouldPersistTaps="handled">
          {children}
          <Button title={saveLabel} onPress={onSave} loading={saving} style={{ marginTop: 6 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Champ image : choisir (compressée automatiquement), remplacer, retirer. */
export function ImageField({ label, value, onChange, maxWidth = 1600, aspectRatio = 16 / 9 }: {
  label: string; value: string; onChange: (v: string) => void; maxWidth?: number; aspectRatio?: number;
}) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  const [busy, setBusy] = useState(false);
  async function choose() {
    setBusy(true);
    try {
      const uri = await pickImage({ maxWidth });
      if (uri) onChange(uri);
    } catch (e) {
      Alert.alert('Image', (e as Error).message);
    }
    setBusy(false);
  }
  return (
    <View style={{ gap: 6 }}>
      <Text style={a.label}>{label}</Text>
      <PressableScale onPress={choose} style={[a.imageBox, { aspectRatio }]} scaleTo={0.98}>
        {busy ? <ActivityIndicator color={colors.gold} /> : value ? (
          <Image source={{ uri: value }} style={StyleSheet.absoluteFill} contentFit="cover" />
        ) : (
          <View style={{ alignItems: 'center', gap: 6 }}>
            <Icon name="image-outline" size={30} color={colors.goldDim} />
            <Text style={a.imageHint}>Choisir une image</Text>
          </View>
        )}
      </PressableScale>
      {value ? (
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <Button title="Remplacer" variant="ghost" onPress={choose} style={{ flex: 1, minHeight: 40, paddingVertical: 8 }} />
          <Button title="Retirer" variant="ghost" onPress={() => onChange('')} style={{ flex: 1, minHeight: 40, paddingVertical: 8 }} />
        </View>
      ) : null}
    </View>
  );
}

function fmtDate(d: Date) {
  return d.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
}

/** Sélecteur date + heure (natif iOS / Android), vide = aucune limite. */
export function DateTimeField({ label, value, onChange }: { label: string; value: Date | null; onChange: (d: Date | null) => void }) {
  const { colors } = useTheme();
  const a = makeAdminStyles(colors);
  const [iosOpen, setIosOpen] = useState(false);
  const [draft, setDraft] = useState<Date>(value ?? new Date());

  function open() {
    const base = value ?? new Date();
    if (Platform.OS === 'android') {
      DateTimePickerAndroid.open({
        value: base, mode: 'date',
        onChange: (e, date) => {
          if (e.type !== 'set' || !date) return;
          DateTimePickerAndroid.open({
            value: date, mode: 'time', is24Hour: true,
            onChange: (e2, time) => {
              if (e2.type !== 'set' || !time) return;
              const d = new Date(date); d.setHours(time.getHours(), time.getMinutes(), 0, 0);
              onChange(d);
            },
          });
        },
      });
    } else {
      setDraft(base);
      setIosOpen(true);
    }
  }

  return (
    <View style={{ gap: 6 }}>
      <Text style={a.label}>{label}</Text>
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <PressableScale onPress={open} style={[a.dateBtn, { flex: 1 }]} scaleTo={0.98}>
          <Icon name="calendar-outline" size={18} color={colors.goldDim} />
          <Text style={[a.dateText, !value && { color: '#8a8f9a' }]}>{value ? fmtDate(value) : 'Aucune'}</Text>
        </PressableScale>
        {value && <IconButton icon="close" color={colors.red} onPress={() => onChange(null)} label="Effacer" />}
      </View>
      {Platform.OS === 'ios' && (
        <Modal visible={iosOpen} transparent animationType="fade" onRequestClose={() => setIosOpen(false)}>
          <View style={a.dateBackdrop}>
            <View style={a.dateSheet}>
              <DateTimePicker value={draft} mode="datetime" display="inline" locale="fr-FR" onChange={(_, d) => d && setDraft(d)} themeVariant={colors.parchment === "#0b0b0d" ? "dark" : "light"} accentColor={colors.goldDim} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Button title="Annuler" variant="ghost" onPress={() => setIosOpen(false)} style={{ flex: 1 }} />
                <Button title="Valider" onPress={() => { onChange(draft); setIosOpen(false); }} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

/** Confirmation avant une action destructive. */
export function confirmDestructive(title: string, message: string, onConfirm: () => void, confirmLabel = 'Supprimer') {
  Alert.alert(title, message, [
    { text: 'Annuler', style: 'cancel' },
    { text: confirmLabel, style: 'destructive', onPress: onConfirm },
  ]);
}

export function errorAlert(e: unknown) {
  Alert.alert('Erreur', e instanceof Error ? e.message : 'Une erreur est survenue.');
}

export const makeAdminStyles = (colors: Palette) => StyleSheet.create({
  muted: { fontFamily: fonts.body, fontSize: 14, color: (colors.ink + '8c'), textAlign: 'center' },
  label: { fontFamily: fonts.bodyBold, fontSize: 14, color: (colors.ink + 'cc') },
  hint: { fontFamily: fonts.body, fontSize: 12, color: (colors.ink + '8c'), marginTop: 2 },
  h2: { fontFamily: fonts.displayBold, fontSize: 18, color: colors.ink },
  text: { fontFamily: fonts.body, fontSize: 14, color: colors.ink, lineHeight: 20 },
  bold: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  small: { fontFamily: fonts.body, fontSize: 12, color: (colors.ink + '8c') },
  stat: { flexBasis: '47%', flexGrow: 1, backgroundColor: colors.surface, borderRadius: 18, padding: 14, gap: 4, borderWidth: 1, borderColor: colors.border },
  statIcon: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginBottom: 4 },
  statValue: { fontFamily: fonts.displayBold, fontSize: 26, color: colors.ink },
  statLabel: { fontFamily: fonts.body, fontSize: 13, color: (colors.ink + '99') },
  panel: { backgroundColor: colors.surface, borderRadius: 18, padding: 14, gap: 10, borderWidth: 1, borderColor: colors.border },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 999, alignSelf: 'flex-start' },
  badgeText: { fontFamily: fonts.bodyBold, fontSize: 11 },
  iconBtn: { width: 38, height: 38, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  segment: { flexDirection: 'row', backgroundColor: colors.parchmentDim, borderRadius: 14, padding: 4, gap: 4 },
  segItem: { flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center' },
  segOn: { backgroundColor: colors.surface, shadowColor: colors.ink, shadowOpacity: 0.1, shadowRadius: 4, shadowOffset: { width: 0, height: 2 }, elevation: 1 },
  segText: { fontFamily: fonts.bodyBold, fontSize: 13, color: (colors.ink + '8c') },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.surface, borderRadius: 14, padding: 12, borderWidth: 1, borderColor: colors.border },
  switchLabel: { fontFamily: fonts.bodyBold, fontSize: 15, color: colors.ink },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: (colors.ink + '1f') },
  modalTitle: { fontFamily: fonts.displayBold, fontSize: 19, color: colors.ink, flex: 1, textAlign: 'center' },
  imageBox: { width: '100%', backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: colors.gold, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  imageHint: { fontFamily: fonts.bodyBold, fontSize: 14, color: colors.goldDim },
  dateBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: (colors.goldDim + '66'), paddingHorizontal: 14, paddingVertical: 13 },
  dateText: { fontFamily: fonts.body, fontSize: 15, color: colors.ink },
  dateBackdrop: { flex: 1, backgroundColor: 'rgba(16,23,37,0.6)', justifyContent: 'flex-end' },
  dateSheet: { backgroundColor: colors.parchment, borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: 16, paddingBottom: 34, gap: 12 },
});

export function useAdminStyles() { const { colors } = useTheme(); return makeAdminStyles(colors); }
