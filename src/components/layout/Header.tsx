import { trUI } from '../../lib/i18n';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, LogOut, Trophy, Moon, Sun, Settings, Heart, Sparkles, Bug } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useCards } from '../../contexts/CardsContext';
import { AuthModal } from '../auth/AuthModal';
import { NotificationBell } from './NotificationBell';
import { ReportBugModal } from './ReportBugModal';
import { LanguagePicker } from '../shared/LanguagePicker';

interface HeaderProps {
  darkMode: boolean;
  hideLogin?: boolean;
  showLanguage?: boolean;
  onToggleDarkMode: () => void;
  onOpenAdmin?: () => void;
  onOpenProfile?: () => void;
  onOpenDonation?: () => void;
  onOpenCollection?: () => void;
}

export function Header({ darkMode, hideLogin = false, showLanguage = true, onToggleDarkMode, onOpenAdmin, onOpenProfile, onOpenDonation, onOpenCollection }: HeaderProps) {
  const { user, profile, signOut } = useAuth();
  const { hearts } = useCards();
  const navigate = useNavigate();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [showReportBug, setShowReportBug] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setShowMenu(false);
      }
    }

    if (showMenu) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => {
        document.removeEventListener('mousedown', handleClickOutside);
      };
    }
  }, [showMenu]);

  return (
    <>
      <header
        className="jb-header sticky top-0 z-40 backdrop-blur transition-colors"
        style={{ paddingTop: 'env(safe-area-inset-top)' }}
      >
        <div className="jb-header-inner max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <a href="/" className="jb-brand flex items-center flex-shrink-0">
              <div className="w-11 h-11 sm:w-12 sm:h-12 flex items-center justify-center rounded-xl overflow-hidden bg-white shadow-tile">
                <img src="/logo-centered.png" alt="Jeux Bibliques" className="w-full h-full object-contain" />
              </div>
              <span className="jb-brand-text">jeux<span>bibliques.</span></span>
            </a>

            <div className="jb-header-actions flex items-center gap-2 sm:gap-4">
              {showLanguage && <LanguagePicker />}

              <button
                onClick={onToggleDarkMode}
                aria-label={darkMode ? 'Activer le mode clair' : 'Activer le mode sombre'}
                title={darkMode ? 'Mode clair' : 'Mode sombre'}
                className={`p-2 rounded-full ${darkMode ? 'bg-ink-light text-gold hover:bg-ink-light/70' : 'bg-parchment-dim text-ink/60 hover:bg-parchment-dim/70'} transition-colors`}
              >
                {darkMode ? <Sun size={20} /> : <Moon size={20} />}
              </button>

              {user && <NotificationBell darkMode={darkMode} />}

              {user && profile ? (
                <div className="relative" ref={menuRef}>
                  <button
                    onClick={() => setShowMenu(!showMenu)}
                    className={`jb-header-profile flex items-center gap-1.5 sm:gap-2 px-2 sm:px-4 py-2 rounded-full ${darkMode ? 'bg-ink-light hover:bg-ink-light/70' : 'bg-white hover:bg-parchment-dim'} transition-colors border border-gold/15`}
                  >
                    <div className="seal w-8 h-8 flex-shrink-0">
                      <User size={14} />
                    </div>
                    <span className={`hidden sm:inline font-medium ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                      {profile.username || 'Joueur'}
                    </span>
                    <div className="flex items-center gap-1 text-gold">
                      <Trophy size={16} />
                      <span key={profile.total_points} className="text-sm font-semibold jb-stat-change">{profile.total_points}</span>
                    </div>
                    <div className="flex items-center gap-1 text-coral">
                      <Heart size={16} className="fill-coral" />
                      <span key={hearts} className="text-sm font-semibold jb-stat-change">{hearts}</span>
                    </div>
                  </button>

                  {showMenu && (
                    <div className={`absolute right-0 top-full mt-2 w-48 ${darkMode ? 'bg-ink-light border-gold/10' : 'bg-white border-gold-dim/15'} rounded-tile border shadow-tile py-2`}>
                      {onOpenProfile && (
                        <button
                          onClick={() => {
                            onOpenProfile();
                            setShowMenu(false);
                          }}
                          className={`w-full flex items-center gap-2 px-4 py-2 ${darkMode ? 'text-parchment/80 hover:bg-ink/40' : 'text-ink/80 hover:bg-parchment-dim'} transition-colors`}
                        >
                          <User size={18} />
                          {trUI("Mon profil")}
                        </button>
                      )}
                      {onOpenCollection && (
                        <button
                          onClick={() => {
                            onOpenCollection();
                            setShowMenu(false);
                          }}
                          className={`w-full flex items-center gap-2 px-4 py-2 ${darkMode ? 'text-parchment/80 hover:bg-ink/40' : 'text-ink/80 hover:bg-parchment-dim'} transition-colors`}
                        >
                          <Sparkles size={18} />
                          {trUI("Ma collection")}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          setShowReportBug(true);
                          setShowMenu(false);
                        }}
                        className={`w-full flex items-center gap-2 px-4 py-2 ${darkMode ? 'text-parchment/80 hover:bg-ink/40' : 'text-ink/80 hover:bg-parchment-dim'} transition-colors`}
                      >
                        <Bug size={18} />
                        {trUI("Signaler un bug")}
                      </button>
                      {profile?.is_admin && onOpenAdmin && (
                        <button
                          onClick={() => {
                            onOpenAdmin();
                            setShowMenu(false);
                          }}
                          className={`w-full flex items-center gap-2 px-4 py-2 ${darkMode ? 'text-gold hover:bg-ink/40' : 'text-gold-dim hover:bg-parchment-dim'} transition-colors`}
                        >
                          <Settings size={18} />
                          {trUI("Paramètres")}
                        </button>
                      )}
                      {onOpenDonation && (
                        <button
                          onClick={() => {
                            onOpenDonation();
                            setShowMenu(false);
                          }}
                          className={`w-full flex items-center gap-2 px-4 py-2 ${darkMode ? 'text-coral hover:bg-ink/40' : 'text-coral-dim hover:bg-parchment-dim'} transition-colors`}
                        >
                          <Heart size={18} />
                          {trUI("Faire un don")}
                        </button>
                      )}
                      <button
                        onClick={() => {
                          signOut();
                          setShowMenu(false);
                          navigate('/');
                        }}
                        className={`w-full flex items-center gap-2 px-4 py-2 ${darkMode ? 'text-parchment/80 hover:bg-ink/40' : 'text-ink/80 hover:bg-parchment-dim'} transition-colors`}
                      >
                        <LogOut size={18} />
                        {trUI("Deconnexion")}
                      </button>
                    </div>
                  )}
                </div>
              ) : !hideLogin ? (
                <button
                  onClick={() => setShowAuthModal(true)}
                  className="btn-primary text-sm sm:text-base px-4 sm:px-6 py-2"
                >
                  {trUI("Connexion")}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      </header>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
      {showReportBug && (
        <ReportBugModal darkMode={darkMode} onClose={() => setShowReportBug(false)} />
      )}
    </>
  );
}
