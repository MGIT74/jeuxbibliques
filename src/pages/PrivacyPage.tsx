import { CONTACT_EMAIL, APP_NAME, PRIVACY_UPDATED } from '../lib/legal';

interface PrivacyPageProps {
  onBack: () => void;
  darkMode: boolean;
}

/** Politique de confidentialité (exigée par Google Play et Apple App Store). */
export function PrivacyPage({ onBack, darkMode }: PrivacyPageProps) {
  const text = darkMode ? 'text-parchment' : 'text-ink';
  const muted = darkMode ? 'text-parchment/75' : 'text-ink/75';
  const h2 = `font-display text-lg font-semibold mt-6 mb-2 ${text}`;

  return (
    <div className="max-w-3xl mx-auto px-4 py-10">
      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-tile p-6 sm:p-10 shadow-tile border border-gold/15 text-[15px] leading-relaxed ${muted}`}>
        <h1 className={`font-display text-2xl sm:text-3xl font-semibold mb-1 ${text}`}>Politique de confidentialité</h1>
        <p className="text-sm mb-6">Dernière mise à jour : {PRIVACY_UPDATED}</p>

        <p>
          {APP_NAME} (site app.jeuxbibliques.org et applications mobiles iOS et Android) est une plateforme gratuite
          d'étude biblique par le jeu. Cette page explique quelles données nous collectons, pourquoi, et comment
          tu peux les consulter, les modifier ou les supprimer.
        </p>

        <h2 className={h2}>1. Données collectées</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li><strong>Compte</strong> : adresse email, nom d'utilisateur, mot de passe (stocké chiffré, jamais lisible).</li>
          <li><strong>Profil (facultatif)</strong> : nom complet, église, pays, tranche d'âge, préférences de communication.</li>
          <li><strong>Activité de jeu</strong> : scores, progression, points, cœurs et cartes débloquées.</li>
          <li><strong>Signalements de bug</strong> : la description et la capture d'écran que tu choisis d'envoyer.</li>
          <li><strong>Statistiques anonymes</strong> : nombre de clics sur les bannières (sans lien avec ton compte).</li>
        </ul>
        <p className="mt-2">
          Nous n'utilisons <strong>aucun outil publicitaire ni de pistage</strong>, nous ne collectons pas ta localisation
          et nous ne vendons ni ne louons jamais tes données.
        </p>

        <h2 className={h2}>2. Pourquoi nous utilisons ces données</h2>
        <ul className="list-disc pl-5 space-y-1">
          <li>créer et sécuriser ton compte, te permettre de te connecter sur le site et l'application ;</li>
          <li>sauvegarder ta progression, tes scores et tes cartes ;</li>
          <li>t'envoyer les emails liés au compte (vérification, mot de passe oublié, alertes de sécurité) ;</li>
          <li>t'envoyer des nouvelles ou offres <strong>uniquement si tu l'as accepté</strong> dans ton profil ;</li>
          <li>corriger les bugs que tu nous signales.</li>
        </ul>

        <h2 className={h2}>3. Partage et hébergement</h2>
        <p>
          Tes données sont stockées sur notre serveur d'hébergement et ne sont partagées avec aucun tiers à des fins
          commerciales. Les emails sont envoyés via notre fournisseur de messagerie (Infomaniak), uniquement pour
          les envois décrits ci-dessus. Les échanges entre l'application et le serveur sont chiffrés (HTTPS).
        </p>

        <h2 className={h2}>4. Durée de conservation</h2>
        <p>
          Les données sont conservées tant que ton compte existe. Quand tu supprimes ton compte, elles sont
          effacées immédiatement et définitivement.
        </p>

        <h2 className={h2}>5. Tes droits (RGPD)</h2>
        <p>
          Tu peux à tout moment consulter et modifier tes informations dans ton profil, et
          <strong> supprimer ton compte</strong> depuis l'application (Profil → Supprimer mon compte) ou sur la page{' '}
          <a href="/supprimer-compte" className="text-lapis underline">app.jeuxbibliques.org/supprimer-compte</a>.
          Pour toute autre demande (accès, rectification, opposition, portabilité), écris-nous à{' '}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-lapis underline">{CONTACT_EMAIL}</a>.
          Tu peux aussi déposer une réclamation auprès de la CNIL (cnil.fr).
        </p>

        <h2 className={h2}>6. Enfants</h2>
        <p>
          Les jeux sont adaptés à tous les âges. Les enfants de moins de 15 ans doivent utiliser {APP_NAME} avec
          l'accord et sous la supervision d'un parent, qui peut à tout moment demander la suppression du compte.
        </p>

        <h2 className={h2}>7. Contact</h2>
        <p>
          Pour toute question sur cette politique : <a href={`mailto:${CONTACT_EMAIL}`} className="text-lapis underline">{CONTACT_EMAIL}</a>.
        </p>

        <button onClick={onBack} className="btn-primary mt-8">Retour à l'accueil</button>
      </div>
    </div>
  );
}
