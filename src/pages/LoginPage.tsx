import { trUI, getLocale } from '../lib/i18n';
import { ArrowLeft, Moon, Sun } from 'lucide-react';
import { AuthModal } from '../components/auth/AuthModal';
import { LanguagePicker } from '../components/shared/LanguagePicker';

export function LoginPage({ initialMode, darkMode, onToggleDarkMode }: { initialMode: 'signin' | 'signup'; darkMode: boolean; onToggleDarkMode: () => void }) {
  return (
    <main className="jb-login-page">
      <div className="jb-login-shell">
        <section className="jb-login-art" aria-label="L'aventure Jeux Bibliques">
          <div className="jb-login-brand"><img src="/logo-centered.png" alt="" /> jeuxbibliques.</div>
          <div className="jb-login-art-copy">
            <span className="jb-login-kicker">{trUI("L'AVENTURE COMMENCE")}</span>
            <h1>{trUI("Joue. Découvre.")}<br/><span>{trUI("Grandis dans la foi.")}</span></h1>
          </div>
          <div className="jb-login-deck" aria-hidden="true">
            {['quiz', 'guess-word', 'who-said', 'true-false', 'memory'].map((game, i) => (
              <img key={game} src={`/games/${game}.svg`} alt="" className={`jb-login-game jb-login-game-${i}`} />
            ))}
          </div>
          <div className="jb-login-art-bottom">
            <strong>{trUI("Un seul livre. Des aventures à partager.")}</strong>
            <p>{trUI("Découvre la Bible en t’amusant, relève des défis et progresse à ton rythme.")}</p>
          </div>
        </section>
        <section className="jb-login-form-panel" aria-label={trUI("Accès à ton compte")}>
          <div className="jb-login-tools">
            <a href={getLocale()==='fr'?'https://jeuxbibliques.org/':'https://jeuxbibliques.org/'+getLocale()+'/'} className="jb-login-back"><ArrowLeft size={16}/> {trUI("Retour au site")}</a>
            <div className="flex items-center gap-2">
              <LanguagePicker />
            <button type="button" className="jb-icon-button" onClick={onToggleDarkMode} aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}>{darkMode ? <Sun size={19}/> : <Moon size={19}/>}</button>
            </div>
          </div>
          <AuthModal isOpen inline initialMode={initialMode}/>
          <p className="jb-login-note">{trUI("À toi de jouer, à toi de découvrir !")}</p>
        </section>
      </div>
    </main>
  );
}
