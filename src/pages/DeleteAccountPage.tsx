import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Trash2 } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';

interface DeleteAccountPageProps {
  onBack: () => void;
  darkMode: boolean;
}

const CONFIRM_WORD = 'SUPPRIMER';

/**
 * Page publique de suppression de compte (exigée par Google Play et Apple).
 * Connecté : mot de passe + confirmation. Non connecté : email + mot de passe.
 */
export function DeleteAccountPage({ onBack, darkMode }: DeleteAccountPageProps) {
  const { user, signOut } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const text = darkMode ? 'text-parchment' : 'text-ink';
  const muted = darkMode ? 'text-parchment/70' : 'text-ink/65';
  const input = 'w-full px-4 py-3 border border-gold-dim/30 bg-white rounded-full focus:ring-2 focus:ring-gold/50 focus:border-transparent transition-all text-ink';

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    if (confirm.trim().toUpperCase() !== CONFIRM_WORD) {
      setError(`Tape ${CONFIRM_WORD} pour confirmer.`);
      return;
    }
    setLoading(true);
    try {
      if (user) await api.delete('/me', { current_password: password });
      else await api.post('/delete-account', { email: email.trim(), password });
      setDone(true);
      if (user) await signOut().catch(() => {});
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Une erreur est survenue.');
    }
    setLoading(false);
  }

  if (done) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center px-4">
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-tile p-8 max-w-md w-full shadow-tile text-center border border-gold/15`}>
          <div className="w-16 h-16 rounded-seal bg-emerald-500/15 flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="text-emerald-500" size={32} />
          </div>
          <h2 className={`font-display text-xl font-semibold mb-2 ${text}`}>Compte supprimé</h2>
          <p className={`mb-6 ${muted}`}>Ton compte et toutes tes données ont été supprimés définitivement. Merci d'avoir joué avec nous.</p>
          <button onClick={onBack} className="btn-primary">Retour à l'accueil</button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4 py-10">
      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-tile p-8 max-w-lg w-full shadow-tile border border-gold/15`}>
        <div className="w-14 h-14 rounded-seal bg-coral/15 flex items-center justify-center mx-auto mb-4">
          <Trash2 className="text-coral" size={26} />
        </div>
        <h1 className={`font-display text-2xl font-semibold mb-3 text-center ${text}`}>Supprimer mon compte</h1>
        <p className={`text-sm mb-4 ${muted}`}>
          Cette action est <strong>définitive</strong>. Elle supprime immédiatement ton compte Jeux Bibliques
          (site web et application mobile) et toutes les données associées :
        </p>
        <ul className={`text-sm mb-5 list-disc pl-5 space-y-1 ${muted}`}>
          <li>ton profil (pseudo, email, nom, église, pays, tranche d'âge, préférences) ;</li>
          <li>tes scores, ta progression, tes points, tes cœurs et tes cartes ;</li>
          <li>les signalements de bug que tu as envoyés.</li>
        </ul>
        <p className={`text-xs mb-6 ${muted}`}>
          Aucune donnée n'est conservée après la suppression. Seuls les compteurs de clics des bannières, anonymes, restent dans nos statistiques.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {user ? (
            <p className={`text-sm ${text}`}>Compte connecté : <strong>{user.email}</strong></p>
          ) : (
            <div>
              <label className={`block text-sm font-medium mb-1 ${muted}`}>Adresse email du compte</label>
              <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} className={input} required autoComplete="email" />
            </div>
          )}
          <div>
            <label className={`block text-sm font-medium mb-1 ${muted}`}>Mot de passe</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} required autoComplete="current-password" />
          </div>
          <div>
            <label className={`block text-sm font-medium mb-1 ${muted}`}>Tape <strong>{CONFIRM_WORD}</strong> pour confirmer</label>
            <input type="text" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} required autoCapitalize="characters" />
          </div>

          {error && (
            <p className="text-coral text-sm flex items-center gap-2 bg-coral/10 p-3 rounded-xl"><AlertTriangle size={16} /> {error}</p>
          )}

          <button type="submit" disabled={loading} className="w-full py-3 rounded-full bg-coral text-white font-semibold hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2">
            {loading ? <Loader2 className="animate-spin" size={20} /> : <><Trash2 size={18} /> Supprimer définitivement mon compte</>}
          </button>
          <button type="button" onClick={onBack} className={`w-full py-2 text-sm ${muted} hover:underline`}>Annuler</button>
        </form>
      </div>
    </div>
  );
}
