import { useTheme } from '../../src/contexts/ThemeContext';
import type { Palette } from '../../src/theme';
import { useMemo, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { api } from '../../src/lib/api';
import { COUNTRIES } from '../../src/lib/countries';
import type { Profile } from '../../src/lib/types';
import { useAuth } from '../../src/contexts/AuthContext';
import { Button, Field, Notice, ScreenHeader } from '../../src/components/ui';
import { PressableScale } from '../../src/components/PressableScale';
import { Icon } from '../../src/components/Icon';
import { tap } from '../../src/lib/feedback';
import { colors, fonts } from '../../src/theme';

const AGES: { key: 'child' | 'teen' | 'adult'; label: string }[] = [
  { key: 'child', label: 'Enfant\n(- de 12 ans)' },
  { key: 'teen', label: 'Ado\n(12-17 ans)' },
  { key: 'adult', label: 'Adulte\n(18 ans +)' },
];

export default function EditProfileScreen() {
  const { colors } = useTheme();
  const s = make_s(colors);
  const { user, setUser } = useAuth();
  const [username, setUsername] = useState(user?.username ?? '');
  const [fullName, setFullName] = useState(user?.full_name ?? '');
  const [churchName, setChurchName] = useState(user?.church_name ?? '');
  const [ageGroup, setAgeGroup] = useState<'child' | 'teen' | 'adult'>(user?.age_group ?? 'adult');
  const [country, setCountry] = useState(user?.country ?? '');
  const [newsletter, setNewsletter] = useState(!!user?.newsletter_consent);
  const [marketing, setMarketing] = useState(!!user?.marketing_consent);
  const [picker, setPicker] = useState(false);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ text: string; kind: 'success' | 'error' } | null>(null);

  const countryName = COUNTRIES.find((c) => c.code === country)?.name;
  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    return q ? COUNTRIES.filter((c) => c.name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').includes(q)) : COUNTRIES;
  }, [search]);

  async function save() {
    setMsg(null);
    if (!username.trim()) { setMsg({ text: "Le nom d'utilisateur est obligatoire.", kind: 'error' }); return; }
    setSaving(true);
    try {
      const updated = await api.put<Profile>('/me', {
        username: username.trim(),
        full_name: fullName.trim() || null,
        church_name: churchName.trim() || null,
        age_group: ageGroup,
        country: country || null,
        newsletter_consent: newsletter,
        marketing_consent: marketing,
      });
      setUser(updated);
      tap('success');
      setMsg({ text: 'Profil mis à jour !', kind: 'success' });
    } catch (e) {
      setMsg({ text: (e as Error).message, kind: 'error' });
    }
    setSaving(false);
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScreenHeader title="Modifier mon profil" />
      <ScrollView contentContainerStyle={{ padding: 16, gap: 16, paddingBottom: 40 }} keyboardShouldPersistTaps="handled">
        <Field label="Nom d'utilisateur" value={username} onChangeText={setUsername} autoCapitalize="none" />
        <Field label="Nom complet" value={fullName} onChangeText={setFullName} placeholder="Optionnel" />
        <Field label="Église" value={churchName} onChangeText={setChurchName} placeholder="Optionnel" />

        <View style={{ gap: 6 }}>
          <Text style={s.label}>Tranche d'âge</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {AGES.map((a) => (
              <PressableScale key={a.key} onPress={() => setAgeGroup(a.key)} style={[s.age, ageGroup === a.key && s.ageOn]}>
                <Text style={[s.ageText, ageGroup === a.key && { color: colors.accentText }]}>{a.label}</Text>
              </PressableScale>
            ))}
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text style={s.label}>Pays</Text>
          <PressableScale onPress={() => setPicker(true)} style={s.select} scaleTo={0.98}>
            <Icon name="location-outline" size={18} color={colors.goldDim} />
            <Text style={[s.selectText, !countryName && { color: '#8a8f9a' }]}>{countryName ?? 'Sélectionne ton pays'}</Text>
            <Icon name="chevron-down" size={18} color={colors.ink + '66'} />
          </PressableScale>
        </View>

        <View style={s.prefs}>
          <Text style={s.label}>Préférences de communication</Text>
          <View style={s.switchRow}>
            <Text style={s.switchText}>Recevoir des nouvelles et mises à jour sur les jeux bibliques</Text>
            <Switch value={newsletter} onValueChange={(v) => { tap(); setNewsletter(v); }} trackColor={{ true: colors.gold }} />
          </View>
          <View style={s.switchRow}>
            <Text style={s.switchText}>Recevoir des offres spéciales et recommandations personnalisées</Text>
            <Switch value={marketing} onValueChange={(v) => { tap(); setMarketing(v); }} trackColor={{ true: colors.gold }} />
          </View>
        </View>

        {msg && <Notice kind={msg.kind} text={msg.text} />}
        <Button title="Enregistrer" onPress={save} loading={saving} />
      </ScrollView>

      <Modal visible={picker} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setPicker(false)}>
        <View style={{ flex: 1, backgroundColor: colors.parchment, padding: 16, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={s.modalTitle}>Choisis ton pays</Text>
            <PressableScale onPress={() => setPicker(false)} hitSlop={10}><Icon name="close" size={26} color={colors.ink} /></PressableScale>
          </View>
          <TextInput placeholder="Rechercher…" placeholderTextColor="#8a8f9a" value={search} onChangeText={setSearch} style={s.search} autoCorrect={false} />
          <FlatList
            data={filtered}
            keyExtractor={(c) => c.code}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <PressableScale onPress={() => { setCountry(item.code); setPicker(false); setSearch(''); }} style={s.countryRow} scaleTo={0.98}>
                <Text style={s.countryText}>{item.name}</Text>
                {country === item.code && <Icon name="checkmark" size={20} color={colors.green} />}
              </PressableScale>
            )}
          />
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const make_s = (colors: Palette) => StyleSheet.create({
  label: { fontFamily: fonts.bodyBold, fontSize: 14, color: (colors.ink + 'cc') },
  age: { flex: 1, borderWidth: 1.5, borderColor: (colors.goldDim + '66'), borderRadius: 14, paddingVertical: 12, alignItems: 'center', backgroundColor: colors.surface },
  ageOn: { backgroundColor: colors.goldBright, borderColor: colors.gold },
  ageText: { fontFamily: fonts.bodyBold, fontSize: 13, color: (colors.ink + 'b3'), textAlign: 'center' },
  select: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: colors.surface, borderRadius: 14, borderWidth: 1, borderColor: (colors.goldDim + '66'), paddingHorizontal: 14, paddingVertical: 14 },
  selectText: { flex: 1, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  prefs: { backgroundColor: colors.surface, borderRadius: 16, padding: 14, gap: 12, borderWidth: 1, borderColor: colors.border },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  switchText: { flex: 1, fontFamily: fonts.body, fontSize: 14, color: colors.ink, lineHeight: 20 },
  modalTitle: { fontFamily: fonts.displayBold, fontSize: 22, color: colors.ink },
  search: { backgroundColor: colors.surface, borderRadius: 12, borderWidth: 1, borderColor: (colors.goldDim + '66'), paddingHorizontal: 14, paddingVertical: 12, fontFamily: fonts.body, fontSize: 16, color: colors.ink },
  countryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14, paddingHorizontal: 6, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: (colors.ink + '1a') },
  countryText: { fontFamily: fonts.body, fontSize: 16, color: colors.ink },
});
