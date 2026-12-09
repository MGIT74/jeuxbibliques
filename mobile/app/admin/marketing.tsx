import { useTheme } from '../../src/contexts/ThemeContext';
import { useCallback, useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { api } from '../../src/lib/api';
import { shareTextFile } from '../../src/lib/shareFile';
import { AdminScreen, Empty, Panel, Spinner, StatCard, StatGrid, useAdminStyles, errorAlert } from '../../src/admin/ui';
import { Button } from '../../src/components/ui';
import { Icon } from '../../src/components/Icon';
import { colors } from '../../src/theme';

interface MarketingUser { id: string; username: string | null; email: string | null; full_name: string | null; newsletter_consent: boolean | number; marketing_consent: boolean | number; consent_date: string | null; created_at: string }

export default function AdminMarketing() {
  const { colors } = useTheme();
  const a = useAdminStyles();
  const [users, setUsers] = useState<MarketingUser[] | null>(null);
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    try { setUsers(await api.get<MarketingUser[]>('/admin/users/marketing')); } catch (e) { errorAlert(e); setUsers([]); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const list = (users ?? []).filter((u) => u.newsletter_consent || u.marketing_consent);

  async function exportCsv() {
    setExporting(true);
    const headers = ['Email', 'Nom', 'Username', 'Newsletter', 'Marketing', 'Date consentement', 'Inscription'];
    const rows = list.map((u) => [
      u.email || '', u.full_name || '', u.username || '',
      u.newsletter_consent ? 'Oui' : 'Non', u.marketing_consent ? 'Oui' : 'Non',
      u.consent_date ? new Date(u.consent_date).toLocaleDateString('fr-FR') : '',
      new Date(u.created_at).toLocaleDateString('fr-FR'),
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    try { await shareTextFile(`marketing-users-${new Date().toISOString().slice(0, 10)}.csv`, csv); } catch (e) { errorAlert(e); }
    setExporting(false);
  }

  const Check = ({ on }: { on: boolean }) => <Icon name={on ? 'checkmark-circle' : 'close-circle'} size={18} color={on ? colors.green : (colors.ink + '40')} />;

  return (
    <AdminScreen title="Marketing" onRefresh={load}>
      {users === null ? <Spinner /> : (
        <>
          <StatGrid>
            <StatCard label="Contacts" value={users.length} icon="people" color="#3b82f6" />
            <StatCard label="Newsletter" value={users.filter((u) => u.newsletter_consent).length} icon="notifications" color="#10b981" />
            <StatCard label="Marketing" value={users.filter((u) => u.marketing_consent).length} icon="megaphone" color="#f97316" />
          </StatGrid>
          <Button title={exporting ? 'Export…' : `Exporter en CSV (${list.length})`} onPress={exportCsv} loading={exporting} disabled={list.length === 0} />
          {list.length === 0 ? <Empty text="Aucun contact avec consentement." /> : list.map((u) => (
            <Panel key={u.id}>
              <Text style={a.bold}>{u.username || u.full_name || 'Sans nom'}</Text>
              <Text style={a.small}>{u.email}</Text>
              <View style={{ flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Check on={!!u.newsletter_consent} /><Text style={a.small}>Newsletter</Text></View>
                <View style={{ flexDirection: 'row', gap: 4, alignItems: 'center' }}><Check on={!!u.marketing_consent} /><Text style={a.small}>Marketing</Text></View>
                <Text style={[a.small, { marginLeft: 'auto' }]}>{new Date(u.created_at).toLocaleDateString('fr-FR')}</Text>
              </View>
            </Panel>
          ))}
        </>
      )}
    </AdminScreen>
  );
}
