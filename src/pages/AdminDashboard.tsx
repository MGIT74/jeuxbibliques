import { CardStoryButton, CardStoryDialog } from '../components/shared/CardStory';
import { useState, useEffect } from 'react';
import {
  Users, Trophy, Gamepad2, TrendingUp, Calendar,
  ArrowLeft, Loader2, Shield, BarChart3, Clock, Mail, Download,
  Bell, Megaphone, Check, X, Ban, Unlock, Trash2, AlertTriangle,
  Image, Plus, Pencil, Eye, EyeOff, GripVertical, Code, Send,
  ChevronLeft, ChevronRight, List, CalendarDays, Info, CheckCircle2, AlertOctagon, Menu,
  Sparkles, Heart, Bug, MousePointerClick, Smartphone, User
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useAdminStats, useAdminUsers, useAdminScores, useGameStats, useMarketingUsers } from '../hooks/useAdmin';
import { api } from '../lib/api';
import { compressImage } from '../lib/image';
import { getGameTheme, getGameArtwork } from '../lib/gameTheme';
import { sanitizeIframeHtml } from '../lib/sanitize';
import type { Banner, DonationSettings, SmtpSettings, AppNotification, Game, Card, BugReport } from '../types/database';
import { LiveWorldMap } from '../components/admin/LiveWorldMap';

interface AdminDashboardProps {
  onBack: () => void;
  darkMode: boolean;
}

type Tab = 'overview' | 'users' | 'scores' | 'games' | 'marketing' | 'banners' | 'integration' | 'email' | 'notifications' | 'push' | 'cards' | 'reports';

export function AdminDashboard({ onBack, darkMode }: AdminDashboardProps) {
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!profile?.is_admin) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className={`text-center ${darkMode ? 'text-parchment/60' : 'text-ink/70'}`}>
          <Shield size={64} className="mx-auto mb-4 opacity-50" />
          <p>Acces non autorise</p>
        </div>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Vue d\'ensemble', icon: <BarChart3 size={18} /> },
    { id: 'users', label: 'Utilisateurs', icon: <Users size={18} /> },
    { id: 'scores', label: 'Scores recents', icon: <Trophy size={18} /> },
    { id: 'games', label: 'Jeux', icon: <Gamepad2 size={18} /> },
    { id: 'marketing', label: 'Marketing', icon: <Mail size={18} /> },
    { id: 'banners', label: 'Bannieres', icon: <Image size={18} /> },
    { id: 'integration', label: 'Integration', icon: <Code size={18} /> },
    { id: 'email', label: 'Email (SMTP)', icon: <Send size={18} /> },
    { id: 'notifications', label: 'Notifications', icon: <Bell size={18} /> },
    { id: 'push', label: 'Notifications push', icon: <Smartphone size={18} /> },
    { id: 'cards', label: 'Cartes', icon: <Sparkles size={18} /> },
    { id: 'reports', label: 'Signalement', icon: <Bug size={18} /> },
  ];

  function selectTab(id: Tab) {
    setActiveTab(id);
    setMobileMenuOpen(false);
  }

  const navItems = (
    <nav className="flex-1 overflow-y-auto p-3 space-y-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => selectTab(tab.id)}
          className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium text-left transition-all ${
            activeTab === tab.id
              ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white'
              : darkMode
                ? 'text-parchment/70 hover:bg-ink/60'
                : 'text-ink/70 hover:bg-parchment-dim'
          }`}
        >
          {tab.icon}
          {tab.label}
        </button>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen flex">
      {/* Sidebar desktop */}
      <aside
        className={`hidden md:flex md:flex-col w-64 flex-shrink-0 border-r sticky top-16 h-[calc(100vh-4rem)] ${
          darkMode ? 'bg-ink-light border-gold/10' : 'bg-white border-gold-dim/15'
        }`}
      >
        <div className={`p-4 border-b ${darkMode ? 'border-gold/10' : 'border-gold-dim/15'}`}>
          <button
            onClick={onBack}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl w-full ${darkMode ? 'bg-ink hover:bg-ink/70 text-parchment' : 'bg-parchment-dim hover:bg-parchment-dim/70 text-ink'} transition-colors`}
          >
            <ArrowLeft size={18} />
            Retour
          </button>
          <div className="flex items-center gap-2 mt-4">
            <Shield className="text-gold" size={22} />
            <h2 className={`text-lg font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
              Administration
            </h2>
          </div>
        </div>
        {navItems}
      </aside>

      {/* Barre mobile avec menu deroulant */}
      <div className={`md:hidden fixed top-16 left-0 right-0 z-30 border-b ${darkMode ? 'bg-ink-light border-gold/10' : 'bg-white border-gold-dim/15'}`}>
        <div className="flex items-center justify-between px-4 py-3">
          <button
            onClick={onBack}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl ${darkMode ? 'bg-ink hover:bg-ink/70 text-parchment' : 'bg-parchment-dim hover:bg-parchment-dim/70 text-ink'} transition-colors`}
          >
            <ArrowLeft size={18} />
          </button>
          <div className="flex items-center gap-2">
            <Shield className="text-gold" size={20} />
            <h2 className={`text-base font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
              Administration
            </h2>
          </div>
          <button
            onClick={() => setMobileMenuOpen(true)}
            className={`p-2 rounded-xl ${darkMode ? 'bg-ink text-parchment' : 'bg-parchment-dim text-ink'}`}
          >
            <Menu size={20} />
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className={`w-72 flex flex-col ${darkMode ? 'bg-ink-light' : 'bg-white'}`}>
            <div className={`p-4 border-b flex items-center justify-between ${darkMode ? 'border-gold/10' : 'border-gold-dim/15'}`}>
              <div className="flex items-center gap-2">
                <Shield className="text-gold" size={20} />
                <h2 className={`text-base font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                  Administration
                </h2>
              </div>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className={darkMode ? 'text-parchment/70' : 'text-ink/60'}
              >
                <X size={22} />
              </button>
            </div>
            {navItems}
          </div>
        </div>
      )}

      {/* Contenu principal */}
      <div className="flex-1 min-w-0 px-4 py-8 mt-16 md:mt-0 max-w-6xl mx-auto w-full">
        {activeTab === 'overview' && <OverviewTab darkMode={darkMode} />}
        {activeTab === 'users' && <UsersTab darkMode={darkMode} />}
        {activeTab === 'scores' && <ScoresTab darkMode={darkMode} />}
        {activeTab === 'games' && <GamesTab darkMode={darkMode} />}
        {activeTab === 'marketing' && <MarketingTab darkMode={darkMode} />}
        {activeTab === 'banners' && <BannersTab darkMode={darkMode} />}
        {activeTab === 'integration' && <IntegrationTab darkMode={darkMode} />}
        {activeTab === 'email' && <EmailSettingsTab darkMode={darkMode} />}
        {activeTab === 'notifications' && <NotificationsTab darkMode={darkMode} />}
        {activeTab === 'push' && <PushTab darkMode={darkMode} />}
        {activeTab === 'cards' && <CardsAdminTab darkMode={darkMode} />}
        {activeTab === 'reports' && <BugReportsTab darkMode={darkMode} />}
      </div>
    </div>
  );
}

function OverviewTab({ darkMode }: { darkMode: boolean }) {
  const { stats, loading } = useAdminStats();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  if (!stats) {
    return (
      <div className={`text-center py-12 ${darkMode ? 'text-parchment/60' : 'text-ink/70'}`}>
        Impossible de charger les statistiques
      </div>
    );
  }

  const statCards = [
    {
      label: 'Utilisateurs totaux',
      value: stats.total_users,
      icon: <Users size={24} />,
      color: 'from-blue-500 to-cyan-500',
    },
    {
      label: 'Nouveaux (7j)',
      value: stats.new_users_week,
      icon: <TrendingUp size={24} />,
      color: 'from-green-500 to-emerald-500',
    },
    {
      label: 'Nouveaux (30j)',
      value: stats.new_users_month,
      icon: <Calendar size={24} />,
      color: 'from-teal-500 to-cyan-500',
    },
    {
      label: 'Parties jouees',
      value: stats.total_games_played,
      icon: <Gamepad2 size={24} />,
      color: 'from-amber-500 to-orange-500',
    },
    {
      label: 'Parties (7j)',
      value: stats.games_played_week,
      icon: <Clock size={24} />,
      color: 'from-rose-500 to-pink-500',
    },
    {
      label: 'Score moyen',
      value: `${Math.round(stats.avg_score_percentage)}%`,
      icon: <Trophy size={24} />,
      color: 'from-amber-400 to-yellow-500',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCards.map((card, index) => (
          <div
            key={index}
            className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}
          >
            <div className="flex items-center justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center text-white`}>
                {card.icon}
              </div>
            </div>
            <p className={`text-3xl font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
              {card.value}
            </p>
            <p className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
              {card.label}
            </p>
          </div>
        ))}
      </div>

      <LiveWorldMap darkMode={darkMode} />
    </div>
  );
}

function UsersTab({ darkMode }: { darkMode: boolean }) {
  const { profile } = useAuth();
  const { users, loading, actionLoading, blockUser, unblockUser, deleteUser } = useAdminUsers();
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  const handleBlock = async (userId: string) => {
    await blockUser(userId);
  };

  const handleUnblock = async (userId: string) => {
    await unblockUser(userId);
  };

  const handleDelete = async (userId: string) => {
    await deleteUser(userId);
    setConfirmDelete(null);
  };

  return (
    <>
      {confirmDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 max-w-md w-full shadow-2xl`}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/30 flex items-center justify-center">
                <AlertTriangle className="text-red-500" size={24} />
              </div>
              <div>
                <h3 className={`text-lg font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                  Confirmer la suppression
                </h3>
                <p className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                  Cette action est irreversible
                </p>
              </div>
            </div>
            <p className={`mb-6 ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
              Voulez-vous vraiment supprimer cet utilisateur ? Toutes ses donnees seront perdues.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setConfirmDelete(null)}
                className={`flex-1 px-4 py-2 rounded-xl font-medium ${darkMode ? 'bg-ink hover:bg-ink/70 text-parchment' : 'bg-parchment-dim hover:bg-parchment-dim/70 text-ink'} transition-colors`}
              >
                Annuler
              </button>
              <button
                onClick={() => handleDelete(confirmDelete)}
                disabled={actionLoading === confirmDelete}
                className="flex-1 px-4 py-2 rounded-xl font-medium bg-red-500 hover:bg-red-600 text-white transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading === confirmDelete ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : (
                  <>
                    <Trash2 size={18} />
                    Supprimer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl shadow-lg overflow-hidden`}>
        <div className={`p-4 border-b ${darkMode ? 'border-gold/10' : 'border-gold-dim/15'}`}>
          <h3 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            Liste des utilisateurs ({users.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={darkMode ? 'bg-ink' : 'bg-parchment-dim'}>
              <tr>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Utilisateur
                </th>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Eglise
                </th>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Age
                </th>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Points
                </th>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Statut
                </th>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Inscription
                </th>
                <th className={`text-right px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className={`divide-y ${darkMode ? 'divide-gold/10' : 'divide-gold-dim/15'}`}>
              {users.map((user) => (
                <tr key={user.id} className={`${darkMode ? 'hover:bg-ink/40' : 'hover:bg-parchment-dim'} ${user.is_blocked ? 'opacity-60' : ''}`}>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full ${user.is_blocked ? 'bg-gray-400' : 'bg-gradient-to-br from-lapis to-gold'} flex items-center justify-center text-white font-bold`}>
                        {(user.username || 'U')[0].toUpperCase()}
                      </div>
                      <div>
                        <span className={`font-medium ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                          {user.username || 'Sans nom'}
                        </span>
                        {user.email && (
                          <span className={`block text-xs ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                            {user.email}
                          </span>
                        )}
                      </div>
                    </div>
                  </td>
                  <td className={`px-6 py-4 ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                    {user.church_name || '-'}
                  </td>
                  <td className={`px-6 py-4 ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                    <span className={`px-2 py-1 text-xs rounded-full ${
                      user.age_group === 'child'
                        ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                        : user.age_group === 'teen'
                          ? 'bg-blue-100 text-lapis-dim dark:bg-blue-900/30 dark:text-lapis-bright'
                          : 'bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-300'
                    }`}>
                      {user.age_group === 'child' ? 'Enfant' : user.age_group === 'teen' ? 'Ado' : 'Adulte'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-1 text-gold">
                      <Trophy size={16} />
                      <span className="font-semibold">{user.total_points}</span>
                    </div>
                  </td>
                  <td className={`px-6 py-4`}>
                    {user.is_admin ? (
                      <span className="flex items-center gap-1 text-gold">
                        <Shield size={16} />
                        Admin
                      </span>
                    ) : user.is_blocked ? (
                      <span className="flex items-center gap-1 text-red-500">
                        <Ban size={16} />
                        Bloque
                      </span>
                    ) : (
                      <span className={`${darkMode ? 'text-green-400' : 'text-green-600'}`}>Actif</span>
                    )}
                  </td>
                  <td className={`px-6 py-4 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                    {new Date(user.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                  <td className="px-6 py-4">
                    {user.id !== profile?.id && !user.is_admin && (
                      <div className="flex items-center justify-end gap-2">
                        {user.is_blocked ? (
                          <button
                            onClick={() => handleUnblock(user.id)}
                            disabled={actionLoading === user.id}
                            className="p-2 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400 hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors disabled:opacity-50"
                            title="Debloquer"
                          >
                            {actionLoading === user.id ? (
                              <Loader2 className="animate-spin" size={18} />
                            ) : (
                              <Unlock size={18} />
                            )}
                          </button>
                        ) : (
                          <button
                            onClick={() => handleBlock(user.id)}
                            disabled={actionLoading === user.id}
                            className="p-2 rounded-lg bg-amber-100 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 hover:bg-amber-200 dark:hover:bg-amber-900/50 transition-colors disabled:opacity-50"
                            title="Bloquer"
                          >
                            {actionLoading === user.id ? (
                              <Loader2 className="animate-spin" size={18} />
                            ) : (
                              <Ban size={18} />
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => setConfirmDelete(user.id)}
                          disabled={actionLoading === user.id}
                          className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:bg-red-200 dark:hover:bg-red-900/50 transition-colors disabled:opacity-50"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function ScoresTab({ darkMode }: { darkMode: boolean }) {
  const { scores, loading } = useAdminScores();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  return (
    <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl shadow-lg overflow-hidden`}>
      <div className="p-4 border-b ${darkMode ? 'border-gold/10' : 'border-gold-dim/15'}">
        <h3 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
          100 derniers scores
        </h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className={darkMode ? 'bg-ink' : 'bg-parchment-dim'}>
            <tr>
              <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                Joueur
              </th>
              <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                Jeu
              </th>
              <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                Score
              </th>
              <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                Difficulte
              </th>
              <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                Date
              </th>
            </tr>
          </thead>
          <tbody className={`divide-y ${darkMode ? 'divide-gold/10' : 'divide-gold-dim/15'}`}>
            {scores.map((score) => (
              <tr key={score.id} className={darkMode ? 'hover:bg-ink/40' : 'hover:bg-parchment-dim'}>
                <td className={`px-6 py-4 font-medium ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                  {score.username}
                </td>
                <td className={`px-6 py-4 ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  {score.game_name}
                </td>
                <td className="px-6 py-4">
                  <span className={`font-semibold ${
                    score.score / score.max_score >= 0.8
                      ? 'text-green-500'
                      : score.score / score.max_score >= 0.5
                        ? 'text-gold'
                        : 'text-red-500'
                  }`}>
                    {score.score}/{score.max_score}
                  </span>
                </td>
                <td className={`px-6 py-4 ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    score.difficulty === 'easy'
                      ? 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                      : score.difficulty === 'medium'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                        : 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
                  }`}>
                    {score.difficulty === 'easy' ? 'Facile' : score.difficulty === 'medium' ? 'Moyen' : 'Difficile'}
                  </span>
                </td>
                <td className={`px-6 py-4 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                  {new Date(score.created_at).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function GamesTab({ darkMode }: { darkMode: boolean }) {
  const { gameStats, loading } = useGameStats();
  const [games, setGames] = useState<typeof gameStats>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({ name: '', description: '', cover_image_url: '' });

  useEffect(() => {
    setGames(gameStats);
  }, [gameStats]);

  function startEdit(game: Game) {
    setFormData({
      name: game.name,
      description: game.description || '',
      cover_image_url: game.cover_image_url || '',
    });
    setEditingId(game.id);
  }

  function cancelEdit() {
    setEditingId(null);
    setUploading(false);
  }

  async function handleCoverUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image (JPG ou PNG)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("L'image ne doit pas dépasser 5 MB");
      return;
    }

    setUploading(true);
    try {
      const compressed = await compressImage(file, { maxWidth: 900, maxHeight: 900, quality: 0.85 });
      setFormData((prev) => ({ ...prev, cover_image_url: compressed }));
    } catch {
      alert("Erreur lors de la lecture de l'image");
    }
    setUploading(false);
  }

  async function handleSave(id: string) {
    setSaving(true);
    try {
      const updated = await api.put<Game>(`/admin/games/${id}`, formData);
      setGames((prev) => prev.map((g) => (g.game.id === id ? { ...g, game: updated } : g)));
      setEditingId(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      alert(`Erreur lors de l'enregistrement : ${message}`);
    }
    setSaving(false);
  }

  async function toggleActive(id: string) {
    try {
      const updated = await api.post<Game>(`/admin/games/${id}/toggle`);
      setGames((prev) => prev.map((g) => (g.game.id === id ? { ...g, game: updated } : g)));
    } catch (err) {
      alert('Erreur : impossible de changer la visibilité du jeu.');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  const inputClass = `w-full px-3 py-2 rounded-xl border text-sm ${
    darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'
  } focus:ring-2 focus:ring-gold focus:border-transparent`;

  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {games.map(({ game, total_plays, avg_score }) => {
        const theme = getGameTheme(game.slug);
        const artwork = getGameArtwork(game);
        return (
        <div
          key={game.id}
          className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl overflow-hidden shadow-lg ${game.is_active === false ? 'opacity-60' : ''}`}
        >
          {editingId === game.id ? (
            <div className="p-5 space-y-3">
              <div>
                <label className={`block text-xs font-medium mb-1 ${darkMode ? 'text-parchment/70' : 'text-ink/70'}`}>
                  Nom du jeu
                </label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={`block text-xs font-medium mb-1 ${darkMode ? 'text-parchment/70' : 'text-ink/70'}`}>
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className={inputClass}
                />
              </div>
              {theme && (
                <div>
                  <p className={`text-xs font-medium mb-2 ${darkMode ? 'text-parchment/70' : 'text-ink/70'}`}>Illustration actuelle du site web</p>
                  <img src={theme.artwork} alt={game.name} width={360} height={480} className="w-full max-w-[220px] aspect-[3/4] object-contain mx-auto rounded-xl border border-gold/15" />
                  <p className={`text-xs mt-2 ${darkMode ? 'text-parchment/60' : 'text-ink/60'}`}>Illustration officielle, identique à la vitrine et à l'accueil de l'application.</p>
                </div>
              )}
              <details open={!theme} className="group">
                <summary className={`text-xs font-medium mb-2 cursor-pointer ${darkMode ? 'text-parchment/70' : 'text-ink/70'}`}>
                  {theme ? 'Couverture enregistrée (application mobile)' : 'Image de couverture (carrée, ex : 512x512)'}
                </summary>
                {formData.cover_image_url && (
                  <div className="relative mb-2">
                    <img
                      src={formData.cover_image_url}
                      alt="Aperçu"
                      className="w-full aspect-square object-cover rounded-xl border border-gold/15"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, cover_image_url: '' }))}
                      className="absolute top-2 right-2 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-ink-dark/80 text-coral text-xs font-medium hover:bg-ink-dark transition-colors"
                      title="Supprimer l'image (revenir à l'icône par défaut)"
                    >
                      <Trash2 size={14} />
                      Supprimer
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleCoverUpload}
                  disabled={uploading}
                  className={`w-full text-xs ${darkMode ? 'text-parchment/70' : 'text-ink/60'} file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-amber-500 file:text-white hover:file:bg-amber-600 file:cursor-pointer disabled:opacity-50`}
                />
                {uploading && (
                  <p className={`text-xs mt-1 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`}>Lecture de l'image...</p>
                )}
                {!formData.cover_image_url && (
                  <p className={`text-xs mt-1 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`}>
                    Sans image enregistrée, l'application mobile affiche son icône par défaut. {theme && 'Le site web conserve son illustration officielle.'}
                  </p>
                )}
              </details>
              <div className="flex gap-2 pt-1">
                <button
                  onClick={cancelEdit}
                  className={`flex-1 px-3 py-2 rounded-xl text-sm font-medium ${darkMode ? 'bg-ink hover:bg-ink/70 text-parchment' : 'bg-parchment-dim hover:bg-parchment-dim/70 text-ink'} transition-colors`}
                >
                  Annuler
                </button>
                <button
                  onClick={() => handleSave(game.id)}
                  disabled={saving || uploading}
                  className="flex-1 btn-primary text-sm py-2 disabled:opacity-50"
                >
                  {saving ? 'Sauvegarde...' : 'Sauvegarder'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="relative">
                {artwork ? (
                  <img src={artwork} alt={game.name} loading="lazy" decoding="async" className={`w-full ${theme ? 'aspect-[3/4] object-contain' : 'aspect-square object-cover'}`} style={theme ? { backgroundColor: theme.deep } : undefined} />
                ) : (
                  <div className={`w-full aspect-square flex items-center justify-center ${darkMode ? 'bg-ink' : 'bg-parchment-dim'}`}>
                    <Gamepad2 size={40} className={darkMode ? 'text-parchment/30' : 'text-ink/20'} />
                  </div>
                )}
                {game.is_active === false && (
                  <span className="absolute top-2 left-2 flex items-center gap-1 px-2.5 py-1 rounded-full bg-ink-dark/80 text-parchment/90 text-xs font-medium">
                    <EyeOff size={12} />
                    Masqué
                  </span>
                )}
              </div>
              <div className="p-5">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <h3 className={`text-lg font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                    {game.name}
                  </h3>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                      onClick={() => toggleActive(game.id)}
                      className={`p-1.5 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors`}
                      title={game.is_active === false ? 'Rendre visible sur le site' : 'Masquer du menu public (mise à jour/test)'}
                    >
                      {game.is_active === false ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                    <button
                      onClick={() => startEdit(game)}
                      className={`p-1.5 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors`}
                      title="Modifier"
                    >
                      <Pencil size={16} />
                    </button>
                  </div>
                </div>
                <p className={`text-sm mb-4 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                  {game.description}
                </p>

                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Parties jouees</span>
                    <span className={`font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>{total_plays}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Score moyen</span>
                    <span className={`font-bold ${
                      avg_score >= 80 ? 'text-green-500' : avg_score >= 50 ? 'text-gold' : 'text-red-500'
                    }`}>
                      {avg_score}%
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        avg_score >= 80 ? 'bg-green-500' : avg_score >= 50 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${avg_score}%` }}
                    />
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
        );
      })}
    </div>
  );
}

function MarketingTab({ darkMode }: { darkMode: boolean }) {
  const { users, loading, stats, exportToCSV } = useMarketingUsers();

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid sm:grid-cols-3 gap-4">
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white">
              <Users size={20} />
            </div>
            <span className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>Total utilisateurs</span>
          </div>
          <p className={`text-3xl font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>{stats.total}</p>
        </div>

        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-500 flex items-center justify-center text-white">
              <Bell size={20} />
            </div>
            <span className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>Newsletter</span>
          </div>
          <p className={`text-3xl font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>{stats.withNewsletter}</p>
        </div>

        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center text-white">
              <Megaphone size={20} />
            </div>
            <span className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>Marketing</span>
          </div>
          <p className={`text-3xl font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>{stats.withMarketing}</p>
        </div>
      </div>

      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl shadow-lg overflow-hidden`}>
        <div className={`p-4 border-b ${darkMode ? 'border-gold/10' : 'border-gold-dim/15'} flex items-center justify-between`}>
          <h3 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            Liste des contacts ({users.filter(u => u.newsletter_consent || u.marketing_consent).length} avec consentement)
          </h3>
          <button
            onClick={exportToCSV}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-green-500 to-emerald-500 text-white rounded-xl font-medium hover:from-green-600 hover:to-emerald-600 transition-all"
          >
            <Download size={18} />
            Exporter CSV
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className={darkMode ? 'bg-ink' : 'bg-parchment-dim'}>
              <tr>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Utilisateur
                </th>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Email
                </th>
                <th className={`text-center px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Newsletter
                </th>
                <th className={`text-center px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Marketing
                </th>
                <th className={`text-left px-6 py-3 text-xs font-semibold uppercase tracking-wider ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                  Inscription
                </th>
              </tr>
            </thead>
            <tbody className={`divide-y ${darkMode ? 'divide-gold/10' : 'divide-gold-dim/15'}`}>
              {users.map((user) => (
                <tr key={user.id} className={darkMode ? 'hover:bg-ink/40' : 'hover:bg-parchment-dim'}>
                  <td className="px-6 py-4">
                    <div>
                      <span className={`font-medium ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                        {user.full_name || user.username || 'Sans nom'}
                      </span>
                      {user.full_name && user.username && (
                        <span className={`block text-xs ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                          @{user.username}
                        </span>
                      )}
                    </div>
                  </td>
                  <td className={`px-6 py-4 ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}>
                    <div className="flex items-center gap-2">
                      <Mail size={14} className="opacity-50" />
                      {user.email || '-'}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    {user.newsletter_consent ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                        <Check size={14} />
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-400">
                        <X size={14} />
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {user.marketing_consent ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                        <Check size={14} />
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 text-gray-400">
                        <X size={14} />
                      </span>
                    )}
                  </td>
                  <td className={`px-6 py-4 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                    {new Date(user.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Formate la periode affichee au-dessus du mini-graphique de clics
// (ex: "17 août 2026", "17 - 23 août 2026", "Août 2026").
function formatStatsRange(period: string, startIso: string, endIso: string): string {
  const start = new Date(startIso);
  const endInclusive = new Date(new Date(endIso).getTime() - 1);

  if (period === 'day') {
    return start.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  }
  if (period === 'month') {
    return start.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  }
  const sameMonth = start.getUTCMonth() === endInclusive.getUTCMonth();
  const startLabel = start.toLocaleDateString('fr-FR', { day: 'numeric', month: sameMonth ? undefined : 'long' });
  const endLabel = endInclusive.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  return `${startLabel} - ${endLabel}`;
}

function BannersTab({ darkMode }: { darkMode: boolean }) {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingBanner, setEditingBanner] = useState<Banner | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMethod, setUploadMethod] = useState<'file' | 'url'>('file');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [calendarMonth, setCalendarMonth] = useState(new Date());

  // Mini-statistiques : clics par banniere sur une periode navigable
  // (jour / semaine / mois, avant/apres).
  const [statsPeriod, setStatsPeriod] = useState<'day' | 'week' | 'month'>('week');
  const [statsOffset, setStatsOffset] = useState(0);
  const [statsData, setStatsData] = useState<{
    period: string; start: string; end: string; total: number;
    banners: { id: string; title: string; clicks: number }[];
  } | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    image_url: '',
    link_url: '',
    is_active: true,
    display_order: 0,
    duration_seconds: 5,
    start_date: '',
    end_date: '',
  });

  useEffect(() => {
    fetchBanners();
  }, []);

  useEffect(() => {
    fetchStats();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statsPeriod, statsOffset]);

  function computeStatsDate(): string {
    // Calcule la date de reference (au format YYYY-MM-DD) a partir du
    // decalage (0 = periode courante, -1 = precedente, +1 = suivante...).
    const today = new Date();
    const d = new Date(today);
    if (statsPeriod === 'day') d.setDate(d.getDate() + statsOffset);
    if (statsPeriod === 'week') d.setDate(d.getDate() + statsOffset * 7);
    if (statsPeriod === 'month') d.setMonth(d.getMonth() + statsOffset);
    return d.toISOString().slice(0, 10);
  }

  async function fetchStats() {
    setStatsLoading(true);
    try {
      const date = computeStatsDate();
      const data = await api.get<typeof statsData>(`/admin/banners/stats?period=${statsPeriod}&date=${date}`);
      setStatsData(data);
    } catch (err) {
      console.error('Error fetching banner stats:', err);
    }
    setStatsLoading(false);
  }

  async function fetchBanners() {
    try {
      const data = await api.get<Banner[]>('/admin/banners');
      setBanners(data);
    } catch (err) {
      console.error('Error fetching banners:', err);
    }
    setLoading(false);
  }

  function resetForm() {
    setFormData({
      title: '',
      image_url: '',
      link_url: '',
      is_active: true,
      display_order: banners.length,
      duration_seconds: 5,
      start_date: '',
      end_date: '',
    });
    setEditingBanner(null);
    setShowForm(false);
    setUploadMethod('file');
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez selectionner une image (JPG ou PNG)');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('L\'image ne doit pas depasser 5 MB');
      return;
    }

    setUploading(true);
    try {
      // Redimensionne + compresse dans le navigateur : envoi quasi instantane.
      const compressed = await compressImage(file, { maxWidth: 1600, maxHeight: 1600, quality: 0.82 });
      setFormData((prev) => ({ ...prev, image_url: compressed }));
    } catch {
      alert('Erreur lors de la lecture de l\'image');
    }
    setUploading(false);
  }

  function formatDateTimeLocal(isoString: string | null): string {
    if (!isoString) return '';
    const date = new Date(isoString);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  function handleEdit(banner: Banner) {
    setFormData({
      title: banner.title,
      image_url: banner.image_url,
      link_url: banner.link_url || '',
      is_active: banner.is_active,
      display_order: banner.display_order,
      duration_seconds: banner.duration_seconds || 5,
      start_date: formatDateTimeLocal(banner.start_date),
      end_date: formatDateTimeLocal(banner.end_date),
    });
    setEditingBanner(banner);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading('form');

    const startDate = formData.start_date ? new Date(formData.start_date).toISOString() : null;
    const endDate = formData.end_date ? new Date(formData.end_date).toISOString() : null;

    const payload = {
      title: formData.title,
      image_url: formData.image_url,
      link_url: formData.link_url || null,
      is_active: formData.is_active,
      display_order: formData.display_order,
      duration_seconds: formData.duration_seconds,
      start_date: startDate,
      end_date: endDate,
    };

    try {
      if (editingBanner) {
        const saved = await api.put<Banner>(`/admin/banners/${editingBanner.id}`, payload);
        setBanners((prev) => prev.map((b) => (b.id === saved.id ? saved : b)));
      } else {
        // created_by est déterminé côté serveur à partir de l'utilisateur authentifié
        const saved = await api.post<Banner>('/admin/banners', payload);
        setBanners((prev) => [...prev, saved].sort((a, b) => a.display_order - b.display_order));
      }
      resetForm();
    } catch (err) {
      console.error('Error saving banner:', err);
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      alert(`Erreur lors de l'enregistrement de la bannière : ${message}`);
    }

    setActionLoading(null);
  }

  async function toggleActive(banner: Banner) {
    setActionLoading(banner.id);
    try {
      await api.post(`/admin/banners/${banner.id}/toggle`);
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? { ...b, is_active: !b.is_active } : b)));
    } catch (err) {
      console.error('Error toggling banner:', err);
      alert('Erreur : impossible de changer le statut de la bannière.');
    }
    setActionLoading(null);
  }

  async function handleDelete(id: string) {
    if (!confirm('Supprimer cette banniere ?')) return;

    setActionLoading(id);
    try {
      await api.delete(`/admin/banners/${id}`);
      setBanners((prev) => prev.filter((b) => b.id !== id));
    } catch (err) {
      console.error('Error deleting banner:', err);
    }
    setActionLoading(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  function getBannersForDay(day: Date): Banner[] {
    const dayStart = new Date(day.getFullYear(), day.getMonth(), day.getDate());
    const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 59, 59);

    return banners.filter((banner) => {
      if (!banner.is_active) return false;

      const startDate = banner.start_date ? new Date(banner.start_date) : null;
      const endDate = banner.end_date ? new Date(banner.end_date) : null;

      if (!startDate && !endDate) return true;

      const hasStarted = !startDate || startDate <= dayEnd;
      const hasNotEnded = !endDate || endDate >= dayStart;

      return hasStarted && hasNotEnded;
    });
  }

  function getCalendarDays(): (Date | null)[] {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    const startDayOfWeek = firstDayOfMonth.getDay();
    const adjustedStartDay = startDayOfWeek === 0 ? 6 : startDayOfWeek - 1;

    const days: (Date | null)[] = [];

    for (let i = 0; i < adjustedStartDay; i++) {
      days.push(null);
    }

    for (let day = 1; day <= lastDayOfMonth.getDate(); day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  }

  function prevMonth() {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1));
  }

  function nextMonth() {
    setCalendarMonth(new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1));
  }

  const calendarDays = getCalendarDays();
  const monthNames = [
    'Janvier', 'Fevrier', 'Mars', 'Avril', 'Mai', 'Juin',
    'Juillet', 'Aout', 'Septembre', 'Octobre', 'Novembre', 'Decembre'
  ];
  const dayNames = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            Bannieres publicitaires ({banners.length})
          </h3>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex rounded-xl overflow-hidden ${darkMode ? 'bg-ink' : 'bg-parchment-dim'}`}>
            <button
              onClick={() => setViewMode('list')}
              className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-amber-500 text-white'
                  : darkMode ? 'text-parchment/80 hover:bg-ink/60' : 'text-ink/70 hover:bg-parchment-dim/70'
              }`}
            >
              <List size={16} />
              Liste
            </button>
            <button
              onClick={() => setViewMode('calendar')}
              className={`flex items-center gap-2 px-3 py-2 text-sm font-medium transition-colors ${
                viewMode === 'calendar'
                  ? 'bg-amber-500 text-white'
                  : darkMode ? 'text-parchment/80 hover:bg-ink/60' : 'text-ink/70 hover:bg-parchment-dim/70'
              }`}
            >
              <CalendarDays size={16} />
              Calendrier
            </button>
          </div>
          <button
            onClick={() => {
              setFormData({ ...formData, display_order: banners.length });
              setShowForm(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium hover:from-amber-600 hover:to-orange-600 transition-all"
          >
            <Plus size={18} />
            Ajouter
          </button>
        </div>
      </div>

      {/* Mini-statistiques de clics, navigables par jour / semaine / mois */}
      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-5 shadow-lg`}>
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
          <h4 className={`flex items-center gap-2 font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            <MousePointerClick size={18} className="text-lapis" />
            Statistiques de clics
          </h4>

          <div className="flex items-center gap-2">
            <div className={`flex rounded-xl overflow-hidden ${darkMode ? 'bg-ink' : 'bg-parchment-dim'}`}>
              {(['day', 'week', 'month'] as const).map((p) => (
                <button
                  key={p}
                  onClick={() => { setStatsPeriod(p); setStatsOffset(0); }}
                  className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                    statsPeriod === p
                      ? 'bg-amber-500 text-white'
                      : darkMode ? 'text-parchment/80 hover:bg-ink/60' : 'text-ink/70 hover:bg-parchment-dim/70'
                  }`}
                >
                  {p === 'day' ? 'Jour' : p === 'week' ? 'Semaine' : 'Mois'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setStatsOffset((o) => o - 1)}
            className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors`}
            title="Période précédente"
          >
            <ChevronLeft size={18} />
          </button>

          <div className="text-center">
            <p className={`text-sm font-medium ${darkMode ? 'text-parchment' : 'text-ink'}`}>
              {statsData && formatStatsRange(statsData.period, statsData.start, statsData.end)}
            </p>
            {statsOffset !== 0 && (
              <button
                onClick={() => setStatsOffset(0)}
                className="text-xs text-lapis hover:underline"
              >
                Revenir à aujourd'hui
              </button>
            )}
          </div>

          <button
            onClick={() => setStatsOffset((o) => o + 1)}
            disabled={statsOffset >= 0}
            className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors disabled:opacity-30 disabled:cursor-not-allowed`}
            title="Période suivante"
          >
            <ChevronRight size={18} />
          </button>
        </div>

        {statsLoading ? (
          <div className="flex justify-center py-6">
            <Loader2 className="animate-spin text-gold" size={28} />
          </div>
        ) : !statsData || statsData.banners.length === 0 ? (
          <p className={`text-sm text-center py-4 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`}>
            Aucune bannière pour le moment
          </p>
        ) : (
          <div className="space-y-2.5">
            {statsData.banners.map((b) => {
              const maxClicks = Math.max(...statsData.banners.map((x) => x.clicks), 1);
              return (
                <div key={b.id}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className={`truncate ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>{b.title}</span>
                    <span className={`font-semibold flex-shrink-0 ml-2 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                      {b.clicks}
                    </span>
                  </div>
                  <div className={`h-2 rounded-full overflow-hidden ${darkMode ? 'bg-ink' : 'bg-parchment-dim'}`}>
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-lapis to-lapis-bright transition-all"
                      style={{ width: `${(b.clicks / maxClicks) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
            <p className={`text-xs text-right pt-1 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`}>
              Total : {statsData.total} clic{statsData.total > 1 ? 's' : ''} sur la période
            </p>
          </div>
        )}
      </div>

      {showForm && (
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
          <h4 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            {editingBanner ? 'Modifier la banniere' : 'Nouvelle banniere'}
          </h4>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                  Titre
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                  placeholder="Titre de la banniere"
                  required
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                  Ordre d'affichage
                </label>
                <input
                  type="number"
                  value={formData.display_order}
                  onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                  className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                  min={0}
                />
              </div>
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Image de la banniere
              </label>

              <div className="flex gap-2 mb-3">
                <button
                  type="button"
                  onClick={() => setUploadMethod('file')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    uploadMethod === 'file'
                      ? 'bg-amber-500 text-white'
                      : darkMode
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Uploader un fichier
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMethod('url')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    uploadMethod === 'url'
                      ? 'bg-amber-500 text-white'
                      : darkMode
                        ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  Entrer une URL
                </button>
              </div>

              {uploadMethod === 'file' ? (
                <div>
                  <input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png"
                    onChange={handleFileUpload}
                    disabled={uploading}
                    className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-amber-500 file:text-white hover:file:bg-amber-600 file:cursor-pointer disabled:opacity-50`}
                  />
                  <p className={`text-xs mt-1 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                    JPG ou PNG, max 5 MB. Format recommande: 1200x400 pixels (ratio 3:1)
                  </p>
                  {uploading && (
                    <div className="flex items-center gap-2 mt-2 text-gold">
                      <Loader2 className="animate-spin" size={16} />
                      <span className="text-sm">Upload en cours...</span>
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <input
                    type="url"
                    value={formData.image_url}
                    onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                    className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                    placeholder="https://exemple.com/image.jpg"
                    required
                  />
                  <p className={`text-xs mt-1 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                    Format recommande: 1200x400 pixels (ratio 3:1)
                  </p>
                </div>
              )}
            </div>

            {formData.image_url && (
              <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
                <img
                  src={formData.image_url}
                  alt="Apercu"
                  className="w-full h-40 object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = 'none';
                  }}
                />
              </div>
            )}

            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Lien (optionnel)
              </label>
              <input
                type="url"
                value={formData.link_url}
                onChange={(e) => setFormData({ ...formData, link_url: e.target.value })}
                className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                placeholder="https://exemple.com/page"
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Duree d'affichage (secondes)
              </label>
              <input
                type="number"
                value={formData.duration_seconds}
                onChange={(e) => setFormData({ ...formData, duration_seconds: parseInt(e.target.value) || 5 })}
                className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                min={1}
                max={60}
                required
              />
              <p className={`text-xs mt-1 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                Entre 1 et 60 secondes
              </p>
            </div>

            <div className={`${darkMode ? 'bg-gray-900/50' : 'bg-blue-50'} rounded-xl p-4`}>
              <div className="flex items-center gap-2 mb-3">
                <Calendar size={18} className={darkMode ? 'text-lapis-bright' : 'text-lapis'} />
                <h5 className={`text-sm font-semibold ${darkMode ? 'text-lapis-bright' : 'text-lapis-dim'}`}>
                  Plage horaire de diffusion
                </h5>
              </div>
              <p className={`text-xs mb-4 ${darkMode ? 'text-parchment/60' : 'text-ink/70'}`}>
                Definissez la periode pendant laquelle cette banniere sera affichee. Laissez vide pour aucune restriction.
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                    Date de debut
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                    Date de fin
                  </label>
                  <input
                    type="datetime-local"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className={`w-full px-4 py-2 rounded-xl border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 rounded text-gold focus:ring-amber-500"
              />
              <label htmlFor="is_active" className={`text-sm ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Banniere active
              </label>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={resetForm}
                className={`flex-1 px-4 py-2 rounded-xl font-medium ${darkMode ? 'bg-ink hover:bg-ink/70 text-parchment' : 'bg-parchment-dim hover:bg-parchment-dim/70 text-ink'} transition-colors`}
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={actionLoading === 'form' || uploading || (uploadMethod === 'file' && !formData.image_url)}
                className="flex-1 px-4 py-2 rounded-xl font-medium bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading === 'form' || uploading ? (
                  <Loader2 className="animate-spin" size={18} />
                ) : editingBanner ? (
                  'Modifier'
                ) : (
                  'Ajouter'
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {viewMode === 'calendar' && (
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl shadow-lg overflow-hidden`}>
          <div className={`p-4 border-b ${darkMode ? 'border-gold/10' : 'border-gold-dim/15'} flex items-center justify-between`}>
            <button
              onClick={prevMonth}
              className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/80' : 'hover:bg-parchment-dim text-ink/70'} transition-colors`}
            >
              <ChevronLeft size={20} />
            </button>
            <h4 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
              {monthNames[calendarMonth.getMonth()]} {calendarMonth.getFullYear()}
            </h4>
            <button
              onClick={nextMonth}
              className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/80' : 'hover:bg-parchment-dim text-ink/70'} transition-colors`}
            >
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="p-4">
            <div className="grid grid-cols-7 gap-1 mb-2">
              {dayNames.map((day) => (
                <div
                  key={day}
                  className={`text-center text-xs font-semibold py-2 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}
                >
                  {day}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((day, index) => {
                if (!day) {
                  return <div key={`empty-${index}`} className="aspect-square" />;
                }

                const dayBanners = getBannersForDay(day);
                const isToday = day.toDateString() === new Date().toDateString();
                const hasScheduledBanners = dayBanners.some(b => b.start_date || b.end_date);
                const hasPermanentBanners = dayBanners.some(b => !b.start_date && !b.end_date);

                return (
                  <div
                    key={day.toISOString()}
                    className={`aspect-square p-1 rounded-lg border ${
                      isToday
                        ? 'border-amber-500 bg-amber-50 dark:bg-amber-900/20'
                        : darkMode
                          ? 'border-gray-700 hover:border-gray-600'
                          : 'border-gray-200 hover:border-gray-300'
                    } transition-colors group relative`}
                  >
                    <div className={`text-xs font-medium mb-1 ${
                      isToday
                        ? 'text-amber-600 dark:text-amber-400'
                        : darkMode ? 'text-parchment/80' : 'text-ink/80'
                    }`}>
                      {day.getDate()}
                    </div>

                    {dayBanners.length > 0 && (
                      <div className="space-y-0.5">
                        {dayBanners.length <= 3 ? (
                          dayBanners.map((banner) => (
                            <div
                              key={banner.id}
                              className={`h-1.5 rounded-full ${
                                !banner.start_date && !banner.end_date
                                  ? 'bg-gray-400 dark:bg-gray-500'
                                  : 'bg-gradient-to-r from-amber-500 to-orange-500'
                              }`}
                              title={banner.title}
                            />
                          ))
                        ) : (
                          <>
                            <div className="h-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500" />
                            <div className={`text-[10px] ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                              +{dayBanners.length - 1}
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    {dayBanners.length > 0 && (
                      <div className={`absolute left-full top-0 ml-2 z-50 w-48 p-2 rounded-lg shadow-xl ${
                        darkMode ? 'bg-ink border border-gold/15' : 'bg-white border border-gold-dim/15'
                      } opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all pointer-events-none`}>
                        <div className={`text-xs font-semibold mb-2 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                          {day.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
                        </div>
                        <div className="space-y-1.5">
                          {dayBanners.map((banner) => (
                            <div
                              key={banner.id}
                              className={`flex items-center gap-2 text-xs ${darkMode ? 'text-parchment/80' : 'text-ink/70'}`}
                            >
                              <div className={`w-2 h-2 rounded-full flex-shrink-0 ${
                                !banner.start_date && !banner.end_date
                                  ? 'bg-gray-400'
                                  : 'bg-amber-500'
                              }`} />
                              <span className="truncate">{banner.title}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className={`mt-4 pt-4 border-t ${darkMode ? 'border-gold/10' : 'border-gold-dim/15'} flex items-center gap-6 text-xs`}>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gradient-to-r from-amber-500 to-orange-500" />
                <span className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Banniere programmee</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-gray-400 dark:bg-gray-500" />
                <span className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Banniere permanente</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {viewMode === 'list' && (
        <div className="grid gap-4">
          {banners.length === 0 ? (
            <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-8 text-center shadow-lg`}>
              <Image className={`mx-auto mb-4 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`} size={48} />
              <p className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>
                Aucune banniere configuree
              </p>
            </div>
          ) : (
            banners.map((banner) => (
              <div
                key={banner.id}
                className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl overflow-hidden shadow-lg ${!banner.is_active ? 'opacity-60' : ''}`}
              >
                <div className="flex flex-col sm:flex-row">
                  <div className="sm:w-64 h-32 sm:h-auto flex-shrink-0">
                    <img
                      src={banner.image_url}
                      alt={banner.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x150?text=Image+non+disponible';
                      }}
                    />
                </div>
                <div className="flex-1 p-4 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <GripVertical className={darkMode ? 'text-parchment/50' : 'text-ink/40'} size={16} />
                      <span className={`text-xs ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                        Position: {banner.display_order}
                      </span>
                      {!banner.is_active && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                          Inactive
                        </span>
                      )}
                      {(() => {
                        const now = new Date();
                        const startDate = banner.start_date ? new Date(banner.start_date) : null;
                        const endDate = banner.end_date ? new Date(banner.end_date) : null;

                        if (startDate && now < startDate) {
                          return (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-blue-100 dark:bg-blue-900/30 text-lapis dark:text-lapis-bright">
                              Programmee
                            </span>
                          );
                        } else if (endDate && now > endDate) {
                          return (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400">
                              Expiree
                            </span>
                          );
                        } else if (startDate || endDate) {
                          return (
                            <span className="px-2 py-0.5 text-xs rounded-full bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400">
                              En cours
                            </span>
                          );
                        }
                        return null;
                      })()}
                    </div>
                    <h4 className={`font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                      {banner.title}
                    </h4>
                    <div className="flex items-center gap-2 mt-1 flex-wrap">
                      {banner.link_url && (
                        <p className={`text-xs truncate ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                          {banner.link_url}
                        </p>
                      )}
                      <span className="flex items-center gap-1 px-2 py-0.5 text-xs rounded-full bg-lapis/10 text-lapis font-medium whitespace-nowrap">
                        <MousePointerClick size={12} />
                        {banner.click_count ?? 0} clic{(banner.click_count ?? 0) > 1 ? 's' : ''}
                      </span>
                    </div>
                    {(banner.start_date || banner.end_date) && (
                      <div className={`flex items-center gap-1 mt-2 text-xs ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
                        <Calendar size={12} />
                        <span>
                          {banner.start_date
                            ? new Date(banner.start_date).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Debut immediat'}
                          {' - '}
                          {banner.end_date
                            ? new Date(banner.end_date).toLocaleDateString('fr-FR', {
                                day: 'numeric',
                                month: 'short',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Sans fin'}
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-3">
                    <button
                      onClick={() => toggleActive(banner)}
                      disabled={actionLoading === banner.id}
                      className={`p-2 rounded-lg ${banner.is_active ? 'bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400' : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400'} hover:opacity-80 transition-colors disabled:opacity-50`}
                      title={banner.is_active ? 'Desactiver' : 'Activer'}
                    >
                      {actionLoading === banner.id ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : banner.is_active ? (
                        <Eye size={18} />
                      ) : (
                        <EyeOff size={18} />
                      )}
                    </button>
                    <button
                      onClick={() => handleEdit(banner)}
                      className="p-2 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-lapis dark:text-lapis-bright hover:opacity-80 transition-colors"
                      title="Modifier"
                    >
                      <Pencil size={18} />
                    </button>
                    <button
                      onClick={() => handleDelete(banner.id)}
                      disabled={actionLoading === banner.id}
                      className="p-2 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 hover:opacity-80 transition-colors disabled:opacity-50"
                      title="Supprimer"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function IntegrationTab({ darkMode }: { darkMode: boolean }) {
  const [settings, setSettings] = useState<DonationSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    iframe_code: '',
    is_active: false,
  });

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      const data = await api.get<DonationSettings | null>('/admin/donation-settings');
      if (data) {
        setSettings(data);
        setFormData({
          iframe_code: data.iframe_code,
          is_active: data.is_active,
        });
      }
    } catch (err) {
      console.error('Error fetching donation settings:', err);
    }
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);

    try {
      // Admin\DonationSettingController::update crée la ligne si elle
      // n'existe pas encore, donc un seul appel suffit dans les deux cas.
      await api.put('/admin/donation-settings', {
        iframe_code: formData.iframe_code,
        is_active: formData.is_active,
      });
      await fetchSettings();
      alert('Parametres sauvegardes avec succes !');
    } catch (err) {
      console.error('Error saving donation settings:', err);
      alert('Erreur lors de la sauvegarde');
    }

    setSaving(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
        <div className="flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white">
            <Code size={24} />
          </div>
          <div>
            <h3 className={`text-xl font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
              Integration iframe de donation
            </h3>
            <p className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
              Configurez l'iframe qui sera affiche sur la page "Faire un don"
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
              Code iframe complet
            </label>
            <textarea
              value={formData.iframe_code}
              onChange={(e) => setFormData({ ...formData, iframe_code: e.target.value })}
              className={`w-full px-4 py-3 rounded-xl border ${
                darkMode
                  ? 'bg-gray-700 border-gray-600 text-white'
                  : 'bg-white border-gray-300 text-gray-800'
              } focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-sm`}
              placeholder='<iframe src="..." width="100%" height="600"></iframe>'
              rows={8}
              required
            />
            <p className={`text-xs mt-2 ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
              Collez le code HTML complet de l'iframe fourni par votre plateforme de don (Paymattic, etc.)
            </p>
          </div>

          <div className={`${darkMode ? 'bg-gray-900/50' : 'bg-blue-50'} rounded-xl p-4`}>
            <h4 className={`text-sm font-semibold mb-2 ${darkMode ? 'text-lapis-bright' : 'text-lapis-dim'}`}>
              Exemple de code iframe :
            </h4>
            <pre className={`text-xs ${darkMode ? 'text-parchment/60' : 'text-ink/70'} overflow-x-auto`}>
{`<iframe
  src="https://votre-plateforme.com/donation"
  width="100%"
  height="600"
  frameborder="0"
  scrolling="auto">
</iframe>`}
            </pre>
          </div>

          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="is_active_donation"
              checked={formData.is_active}
              onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
              className="w-5 h-5 rounded text-lapis focus:ring-blue-500"
            />
            <label
              htmlFor="is_active_donation"
              className={`text-sm font-medium ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}
            >
              Activer l'iframe sur la page de donation
            </label>
          </div>

          {formData.iframe_code && formData.is_active && (
            <div className={`${darkMode ? 'bg-ink-dark/50' : 'bg-parchment-dim'} rounded-xl p-4`}>
              <h4 className={`text-sm font-semibold mb-3 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                Apercu de l'iframe :
              </h4>
              <div
                className="w-full min-h-[400px] rounded-lg overflow-hidden border border-gray-300 dark:border-gray-600"
                dangerouslySetInnerHTML={{ __html: sanitizeIframeHtml(formData.iframe_code) || '' }}
              />
            </div>
          )}

          <div className="flex items-center gap-3 pt-4">
            <button
              type="submit"
              disabled={saving}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-500 to-cyan-500 text-white rounded-xl font-medium hover:from-blue-600 hover:to-cyan-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {saving ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Sauvegarde...
                </>
              ) : (
                <>
                  <Check size={20} />
                  Enregistrer les parametres
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {settings && (
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
          <h4 className={`text-sm font-semibold mb-3 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            Informations
          </h4>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Statut :</span>
              <span className={`font-medium ${settings.is_active ? 'text-green-500' : 'text-gray-500'}`}>
                {settings.is_active ? 'Active' : 'Inactive'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Derniere modification :</span>
              <span className={darkMode ? 'text-parchment/80' : 'text-ink/80'}>
                {new Date(settings.updated_at).toLocaleDateString('fr-FR', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function EmailSettingsTab({ darkMode }: { darkMode: boolean }) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testMessage, setTestMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formData, setFormData] = useState({
    host: '',
    port: 587,
    secure: false,
    username: '',
    password: '',
    from_email: '',
    from_name: 'Jeux Bibliques',
    is_active: false,
    require_email_verification: false,
  });
  const [hasExistingPassword, setHasExistingPassword] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  async function fetchSettings() {
    try {
      const data = await api.get<SmtpSettings | null>('/admin/smtp-settings');
      if (data) {
        setFormData({
          host: data.host || '',
          port: data.port || 587,
          secure: !!data.secure,
          username: data.username || '',
          password: '',
          from_email: data.from_email || '',
          from_name: data.from_name || 'Jeux Bibliques',
          is_active: !!data.is_active,
          require_email_verification: !!data.require_email_verification,
        });
        setHasExistingPassword(!!data.has_password);
      }
    } catch (err) {
      console.error('Error fetching SMTP settings:', err);
    }
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setTestMessage(null);

    try {
      await api.put('/admin/smtp-settings', formData);
      await fetchSettings();
      alert('Parametres SMTP sauvegardes avec succes !');
    } catch (err) {
      console.error('Error saving SMTP settings:', err);
      alert('Erreur lors de la sauvegarde');
    }

    setSaving(false);
  }

  async function handleTest() {
    setTesting(true);
    setTestMessage(null);
    try {
      const result = await api.post<{ message: string }>('/admin/smtp-settings/test', {});
      setTestMessage({ type: 'success', text: result.message });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Echec du test SMTP.';
      setTestMessage({ type: 'error', text: message });
    }
    setTesting(false);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  const inputClass = `w-full px-4 py-3 rounded-xl border ${
    darkMode
      ? 'bg-ink border-gold/20 text-parchment placeholder-parchment/40'
      : 'bg-white border-gold-dim/25 text-ink placeholder-ink/40'
  } focus:ring-2 focus:ring-gold focus:border-transparent`;

  const labelClass = `block text-sm font-medium mb-2 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`;

  return (
    <div className="space-y-6">
      <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
        <div className="flex items-center gap-3 mb-6">
          <div className="seal w-12 h-12">
            <Send size={22} />
          </div>
          <div>
            <h3 className={`text-xl font-bold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
              Serveur email (SMTP)
            </h3>
            <p className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
              Utilisé pour l'email de bienvenue et la vérification de compte des utilisateurs
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className={labelClass}>Serveur SMTP (hôte)</label>
              <input
                type="text"
                value={formData.host}
                onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                className={inputClass}
                placeholder="smtp.hostinger.com"
                required
              />
            </div>

            <div>
              <label className={labelClass}>Port</label>
              <input
                type="number"
                value={formData.port}
                onChange={(e) => setFormData({ ...formData, port: Number(e.target.value) })}
                className={inputClass}
                placeholder="465"
                required
              />
            </div>

            <div className="flex items-end pb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.secure}
                  onChange={(e) => setFormData({ ...formData, secure: e.target.checked })}
                  className="w-4 h-4 rounded border-gold-dim/40 text-lapis focus:ring-lapis"
                />
                <span className={darkMode ? 'text-parchment/80' : 'text-ink/80'}>
                  Connexion SSL/TLS (port 465)
                </span>
              </label>
            </div>

            <div>
              <label className={labelClass}>Identifiant SMTP (adresse email complète)</label>
              <input
                type="email"
                value={formData.username}
                onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                className={inputClass}
                placeholder="contact@jeuxbibliques.org"
              />
            </div>

            <div>
              <label className={labelClass}>
                Mot de passe SMTP {hasExistingPassword && <span className="text-xs opacity-60">(laisser vide pour garder l'actuel)</span>}
              </label>
              <input
                type="password"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                className={inputClass}
                placeholder={hasExistingPassword ? '••••••••' : ''}
              />
            </div>

            <div>
              <label className={labelClass}>Email expéditeur</label>
              <input
                type="email"
                value={formData.from_email}
                onChange={(e) => setFormData({ ...formData, from_email: e.target.value })}
                className={inputClass}
                placeholder="contact@jeuxbibliques.org"
              />
            </div>

            <div>
              <label className={labelClass}>Nom expéditeur</label>
              <input
                type="text"
                value={formData.from_name}
                onChange={(e) => setFormData({ ...formData, from_name: e.target.value })}
                className={inputClass}
                placeholder="Jeux Bibliques"
              />
            </div>
          </div>

          <div className={`${darkMode ? 'bg-ink/40' : 'bg-parchment-dim'} rounded-xl p-4 space-y-3`}>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 rounded border-gold-dim/40 text-lapis focus:ring-lapis"
              />
              <span className={`font-medium ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                Activer l'envoi d'emails
              </span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.require_email_verification}
                onChange={(e) => setFormData({ ...formData, require_email_verification: e.target.checked })}
                className="w-4 h-4 rounded border-gold-dim/40 text-lapis focus:ring-lapis"
              />
              <span className={darkMode ? 'text-parchment/80' : 'text-ink/80'}>
                Envoyer un email de vérification à l'inscription
              </span>
            </label>
            <p className={`text-xs ${darkMode ? 'text-parchment/50' : 'text-ink/50'}`}>
              Note : le compte reste utilisable même si l'email n'est pas encore vérifié — aucun utilisateur n'est bloqué par cette option.
            </p>
          </div>

          {testMessage && (
            <div className={`rounded-xl p-4 text-sm ${
              testMessage.type === 'success'
                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                : 'bg-coral/10 text-coral'
            }`}>
              {testMessage.text}
            </div>
          )}

          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
              {saving ? 'Sauvegarde...' : 'Sauvegarder'}
            </button>
            <button
              type="button"
              onClick={handleTest}
              disabled={testing}
              className={`px-6 py-3 rounded-full font-semibold border-2 transition-all disabled:opacity-50 ${
                darkMode ? 'border-gold/30 text-parchment hover:bg-ink' : 'border-gold-dim/40 text-ink hover:bg-parchment-dim'
              }`}
            >
              {testing ? 'Envoi...' : 'Envoyer un email de test'}
            </button>
          </div>
        </form>

        <div className={`mt-6 rounded-xl p-4 text-sm ${darkMode ? 'bg-ink/40 text-parchment/70' : 'bg-parchment-dim text-ink/70'}`}>
          <p className="font-semibold mb-1">Paramètres Hostinger typiques :</p>
          <p>Hôte : <code>smtp.hostinger.com</code> — Port : <code>465</code> (SSL activé) ou <code>587</code> (SSL désactivé)</p>
          <p>Identifiant : ton adresse email complète — Mot de passe : celui de cette boîte mail</p>
        </div>
      </div>
    </div>
  );
}

const notifTypeConfig = {
  info: { icon: Info, label: 'Info', color: 'text-lapis', bg: 'bg-lapis/10', border: 'border-lapis/30' },
  success: { icon: CheckCircle2, label: 'Succès', color: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/30' },
  warning: { icon: AlertTriangle, label: 'Avertissement', color: 'text-gold-dim', bg: 'bg-gold/10', border: 'border-gold/30' },
  urgent: { icon: AlertOctagon, label: 'Urgent', color: 'text-coral', bg: 'bg-coral/10', border: 'border-coral/30' },
};

function NotificationsTab({ darkMode }: { darkMode: boolean }) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<AppNotification | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    message: '',
    type: 'info' as AppNotification['type'],
    is_active: true,
  });

  useEffect(() => {
    fetchNotifications();
  }, []);

  async function fetchNotifications() {
    try {
      const data = await api.get<AppNotification[]>('/admin/notifications');
      setNotifications(data);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
    setLoading(false);
  }

  function resetForm() {
    setFormData({ title: '', message: '', type: 'info', is_active: true });
    setEditing(null);
    setShowForm(false);
  }

  function handleEdit(n: AppNotification) {
    setFormData({ title: n.title, message: n.message, type: n.type, is_active: !!n.is_active });
    setEditing(n);
    setShowForm(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setActionLoading('form');
    try {
      if (editing) {
        await api.put(`/admin/notifications/${editing.id}`, formData);
      } else {
        await api.post('/admin/notifications', formData);
      }
      await fetchNotifications();
      resetForm();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      alert(`Erreur lors de l'enregistrement : ${message}`);
    }
    setActionLoading(null);
  }

  async function toggleActive(n: AppNotification) {
    setActionLoading(n.id);
    try {
      await api.post(`/admin/notifications/${n.id}/toggle`);
    } catch (err) {
      alert('Erreur : impossible de changer le statut.');
    }
    await fetchNotifications();
    setActionLoading(null);
  }

  async function handleDelete(id: string) {
    if (!confirm('Supprimer cette notification ?')) return;
    setActionLoading(id);
    try {
      await api.delete(`/admin/notifications/${id}`);
    } catch (err) {
      alert('Erreur lors de la suppression.');
    }
    await fetchNotifications();
    setActionLoading(null);
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  const inputClass = `w-full px-4 py-2 rounded-xl border ${
    darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'
  } focus:ring-2 focus:ring-gold focus:border-transparent`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            Notifications ({notifications.length})
          </h3>
          <p className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
            Annonces affichées dans la cloche 🔔 de tous les utilisateurs connectés
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="btn-primary flex items-center gap-2"
        >
          <Plus size={18} />
          Nouvelle notification
        </button>
      </div>

      {showForm && (
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
          <h4 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            {editing ? 'Modifier la notification' : 'Nouvelle notification'}
          </h4>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Titre
              </label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className={inputClass}
                placeholder="Ex : Nouvelle mise à jour disponible"
                required
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Message
              </label>
              <textarea
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className={inputClass}
                placeholder="Détail du message envoyé aux utilisateurs..."
                rows={3}
                required
              />
            </div>

            <div>
              <label className={`block text-sm font-medium mb-2 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Type
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {(Object.keys(notifTypeConfig) as AppNotification['type'][]).map((t) => {
                  const config = notifTypeConfig[t];
                  const Icon = config.icon;
                  const selected = formData.type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: t })}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border-2 transition-all ${
                        selected
                          ? `${config.border} ${config.bg} ${config.color}`
                          : darkMode
                            ? 'border-gold/10 text-parchment/60'
                            : 'border-gold-dim/15 text-ink/60'
                      }`}
                    >
                      <Icon size={16} />
                      <span className="text-sm font-medium">{config.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="notif_is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 rounded text-gold focus:ring-gold"
              />
              <label htmlFor="notif_is_active" className={`text-sm ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Notification active (visible immédiatement)
              </label>
            </div>


            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className={`flex-1 px-4 py-2 rounded-xl font-medium ${darkMode ? 'bg-ink hover:bg-ink/70 text-parchment' : 'bg-parchment-dim hover:bg-parchment-dim/70 text-ink'} transition-colors`}
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={actionLoading === 'form'}
                className="flex-1 btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {actionLoading === 'form' ? <Loader2 className="animate-spin" size={18} /> : editing ? 'Modifier' : 'Publier'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid gap-3">
        {notifications.length === 0 ? (
          <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-8 text-center shadow-lg`}>
            <Bell className={`mx-auto mb-4 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`} size={48} />
            <p className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Aucune notification pour le moment</p>
          </div>
        ) : (
          notifications.map((n) => {
            const config = notifTypeConfig[n.type] || notifTypeConfig.info;
            const Icon = config.icon;
            return (
              <div
                key={n.id}
                className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-4 shadow-lg flex items-start gap-3 ${!n.is_active ? 'opacity-60' : ''}`}
              >
                <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center ${config.bg}`}>
                  <Icon size={18} className={config.color} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h4 className={`font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>{n.title}</h4>
                    {!n.is_active && (
                      <span className="px-2 py-0.5 text-xs rounded-full bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-400">
                        Inactive
                      </span>
                    )}
                  </div>
                  <p className={`text-sm mt-1 ${darkMode ? 'text-parchment/70' : 'text-ink/70'}`}>{n.message}</p>
                  <p className={`text-xs mt-2 ${darkMode ? 'text-parchment/40' : 'text-ink/40'}`}>
                    {new Date(n.created_at).toLocaleDateString('fr-FR', {
                      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                  <button
                    onClick={() => toggleActive(n)}
                    disabled={actionLoading === n.id}
                    className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors disabled:opacity-50`}
                    title={n.is_active ? 'Désactiver' : 'Activer'}
                  >
                    {n.is_active ? <Eye size={18} /> : <EyeOff size={18} />}
                  </button>
                  <button
                    onClick={() => handleEdit(n)}
                    className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors`}
                    title="Modifier"
                  >
                    <Pencil size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(n.id)}
                    disabled={actionLoading === n.id}
                    className="p-2 rounded-lg hover:bg-coral/10 text-coral transition-colors disabled:opacity-50"
                    title="Supprimer"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

function CardsAdminTab({ darkMode }: { darkMode: boolean }) {
  const [storyCard, setStoryCard] = useState<Card | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Card | null>(null);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    image_url: '',
    points_threshold: 100,
    hearts_reward: 1,
    is_active: true,
  });

  useEffect(() => {
    fetchCards();
  }, []);

  async function fetchCards() {
    try {
      const data = await api.get<Card[]>('/admin/cards');
      setCards(data);
    } catch (err) {
      console.error('Error fetching cards:', err);
    }
    setLoading(false);
  }

  function resetForm() {
    setFormData({ name: '', description: '', image_url: '', points_threshold: 100, hearts_reward: 1, is_active: true });
    setEditing(null);
    setShowForm(false);
  }

  function handleEdit(card: Card) {
    setFormData({
      name: card.name,
      description: card.description || '',
      image_url: card.image_url || '',
      points_threshold: card.points_threshold,
      hearts_reward: card.hearts_reward,
      is_active: card.is_active ?? true,
    });
    setEditing(card);
    setShowForm(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image (JPG ou PNG)');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert("L'image ne doit pas dépasser 5 MB");
      return;
    }
    setUploading(true);
    try {
      const compressed = await compressImage(file, { maxWidth: 800, maxHeight: 800, quality: 0.85 });
      setFormData((prev) => ({ ...prev, image_url: compressed }));
    } catch {
      alert("Erreur lors de la lecture de l'image");
    }
    setUploading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await api.put(`/admin/cards/${editing.id}`, formData);
      } else {
        await api.post('/admin/cards', formData);
      }
      await fetchCards();
      resetForm();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur inconnue';
      alert(`Erreur lors de l'enregistrement : ${message}`);
    }
    setSaving(false);
  }

  async function toggleActive(card: Card) {
    try {
      await api.post(`/admin/cards/${card.id}/toggle`);
    } catch (err) {
      alert('Erreur : impossible de changer le statut.');
    }
    await fetchCards();
  }

  async function handleDelete(id: string) {
    if (!confirm('Supprimer cette carte ? Les joueurs qui l\'ont déjà débloquée la garderont dans leur historique, mais elle ne sera plus attribuable.')) return;
    try {
      await api.delete(`/admin/cards/${id}`);
    } catch (err) {
      alert('Erreur lors de la suppression.');
    }
    await fetchCards();
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  const inputClass = `w-full px-3 py-2 rounded-xl border text-sm ${
    darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'
  } focus:ring-2 focus:ring-gold focus:border-transparent`;
  const labelClass = `block text-xs font-medium mb-1 ${darkMode ? 'text-parchment/70' : 'text-ink/70'}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            Cartes à collectionner ({cards.length})
          </h3>
          <p className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
            Débloquées automatiquement quand un joueur atteint le palier de points, avec des cœurs à la clé
          </p>
        </div>
        <button onClick={() => setShowForm(true)} className="btn-primary flex items-center gap-2">
          <Plus size={18} />
          Nouvelle carte
        </button>
      </div>

      {showForm && (
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`}>
          <h4 className={`text-lg font-semibold mb-4 ${darkMode ? 'text-parchment' : 'text-ink'}`}>
            {editing ? 'Modifier la carte' : 'Nouvelle carte'}
          </h4>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className={labelClass}>Nom (ex : Noé et l'arche)</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Description (optionnelle)</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>Palier de points requis</label>
                <input
                  type="number"
                  min={1}
                  value={formData.points_threshold}
                  onChange={(e) => setFormData({ ...formData, points_threshold: Number(e.target.value) })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className={labelClass}>Cœurs offerts à l'obtention</label>
                <input
                  type="number"
                  min={0}
                  value={formData.hearts_reward}
                  onChange={(e) => setFormData({ ...formData, hearts_reward: Number(e.target.value) })}
                  className={inputClass}
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>Image de la carte (portrait recommandé, ex : 400x500)</label>
                {formData.image_url && (
                  <div className="relative mb-2 w-32">
                    <img
                      src={formData.image_url}
                      alt="Aperçu"
                      className="w-32 aspect-[4/5] object-cover rounded-xl border border-gold/15"
                    />
                    <button
                      type="button"
                      onClick={() => setFormData((prev) => ({ ...prev, image_url: '' }))}
                      className="absolute top-1 right-1 p-1.5 rounded-lg bg-ink-dark/80 text-coral hover:bg-ink-dark transition-colors"
                      title="Supprimer l'image"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                )}
                <input
                  type="file"
                  accept="image/jpeg,image/jpg,image/png"
                  onChange={handleImageUpload}
                  disabled={uploading}
                  className={`w-full text-xs ${darkMode ? 'text-parchment/70' : 'text-ink/60'} file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-medium file:bg-amber-500 file:text-white hover:file:bg-amber-600 file:cursor-pointer disabled:opacity-50`}
                />
                {uploading && (
                  <p className={`text-xs mt-1 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`}>Lecture de l'image...</p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="card_is_active"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 rounded text-gold focus:ring-gold"
              />
              <label htmlFor="card_is_active" className={`text-sm ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                Carte active (attribuable aux joueurs)
              </label>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                className={`flex-1 px-4 py-2 rounded-xl font-medium ${darkMode ? 'bg-ink hover:bg-ink/70 text-parchment' : 'bg-parchment-dim hover:bg-parchment-dim/70 text-ink'} transition-colors`}
              >
                Annuler
              </button>
              <button
                type="submit"
                disabled={saving || uploading}
                className="flex-1 btn-primary disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {saving ? 'Sauvegarde...' : editing ? 'Modifier' : 'Publier'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {cards.length === 0 ? (
          <div className={`sm:col-span-2 lg:col-span-3 ${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-8 text-center shadow-lg`}>
            <Sparkles className={`mx-auto mb-4 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`} size={48} />
            <p className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Aucune carte pour le moment</p>
          </div>
        ) : (
          cards.map((card) => (
            <div
              key={card.id}
              className={`${darkMode ? 'bg-ink-light' : 'bg-white'} relative rounded-2xl overflow-hidden shadow-lg ${!card.is_active ? 'opacity-60' : ''}`}
            >
              <CardStoryButton onClick={() => setStoryCard(card)} />
              {card.image_url ? (
                <img src={card.image_url} alt={card.name} className="w-full aspect-[4/5] object-cover" />
              ) : (
                <div className={`w-full aspect-[4/5] flex items-center justify-center ${darkMode ? 'bg-ink' : 'bg-parchment-dim'}`}>
                  <Sparkles size={32} className={darkMode ? 'text-parchment/30' : 'text-ink/20'} />
                </div>
              )}
              <div className="p-4">
                <h4 className={`font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>{card.name}</h4>
                <div className="flex items-center gap-3 mt-2 text-sm">
                  <span className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>
                    🎯 {card.points_threshold} pts
                  </span>
                  <span className="flex items-center gap-1 text-coral">
                    <Heart size={14} className="fill-coral" />
                    {card.hearts_reward}
                  </span>
                </div>
                <div className="flex items-center gap-1 mt-3">
                  <button
                    onClick={() => toggleActive(card)}
                    className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors`}
                    title={card.is_active ? 'Désactiver' : 'Activer'}
                  >
                    {card.is_active ? <Eye size={16} /> : <EyeOff size={16} />}
                  </button>
                  <button
                    onClick={() => handleEdit(card)}
                    className={`p-2 rounded-lg ${darkMode ? 'hover:bg-ink/60 text-parchment/70' : 'hover:bg-parchment-dim text-ink/60'} transition-colors`}
                    title="Modifier"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    onClick={() => handleDelete(card.id)}
                    className="p-2 rounded-lg hover:bg-coral/10 text-coral transition-colors"
                    title="Supprimer"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
      {storyCard && <CardStoryDialog card={storyCard} showImage darkMode={darkMode} onClose={() => setStoryCard(null)} />}
    </div>
  );
}

const STATUS_CONFIG: Record<BugReport['status'], { label: string; color: string; bg: string }> = {
  new: { label: 'Nouveau', color: 'text-coral', bg: 'bg-coral/10' },
  in_progress: { label: 'En cours', color: 'text-gold-dim', bg: 'bg-gold/10' },
  resolved: { label: 'Résolu', color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
};

function BugReportsTab({ darkMode }: { darkMode: boolean }) {
  const [reports, setReports] = useState<BugReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [zoomedImage, setZoomedImage] = useState<string | null>(null);

  useEffect(() => {
    fetchReports();
  }, []);

  async function fetchReports() {
    try {
      const data = await api.get<BugReport[]>('/admin/bug-reports');
      setReports(data);
    } catch (err) {
      console.error('Error fetching bug reports:', err);
    }
    setLoading(false);
  }

  async function updateStatus(id: string, status: BugReport['status']) {
    try {
      await api.put(`/admin/bug-reports/${id}/status`, { status });
      setReports((prev) => prev.map((r) => (r.id === id ? { ...r, status } : r)));
    } catch (err) {
      alert('Erreur : impossible de changer le statut.');
    }
  }

  async function handleDelete(id: string) {
    if (!confirm('Supprimer ce signalement ?')) return;
    try {
      await api.delete(`/admin/bug-reports/${id}`);
      setReports((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression.');
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="animate-spin text-gold" size={48} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className={`text-lg font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
          Signalements de bugs ({reports.length})
        </h3>
        <p className={`text-sm ${darkMode ? 'text-parchment/60' : 'text-ink/50'}`}>
          Envoyés par les joueurs depuis le menu "Signaler un bug"
        </p>
      </div>

      {reports.length === 0 ? (
        <div className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-8 text-center shadow-lg`}>
          <Bug className={`mx-auto mb-4 ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`} size={48} />
          <p className={darkMode ? 'text-parchment/60' : 'text-ink/50'}>Aucun signalement pour le moment</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {reports.map((report) => {
            const status = STATUS_CONFIG[report.status];
            return (
              <div key={report.id} className={`${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-5 shadow-lg flex flex-col sm:flex-row gap-4`}>
                <img
                  src={report.screenshot_url}
                  alt="Capture d'écran du bug"
                  onClick={() => setZoomedImage(report.screenshot_url)}
                  className="w-full sm:w-40 h-32 object-cover rounded-xl border border-gold/15 cursor-zoom-in flex-shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                    <div>
                      <p className={`font-semibold ${darkMode ? 'text-parchment' : 'text-ink'}`}>
                        {report.username || 'Utilisateur inconnu'}
                      </p>
                      {report.email && (
                        <p className={`text-xs ${darkMode ? 'text-parchment/50' : 'text-ink/40'}`}>{report.email}</p>
                      )}
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full font-medium ${status.bg} ${status.color}`}>
                      {status.label}
                    </span>
                  </div>
                  <p className={`text-sm mb-3 whitespace-pre-wrap ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
                    {report.description}
                  </p>
                  {report.page_url && (
                    <p className={`text-xs mb-3 truncate ${darkMode ? 'text-parchment/40' : 'text-ink/40'}`}>
                      Page : {report.page_url}
                    </p>
                  )}
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className={`text-xs ${darkMode ? 'text-parchment/40' : 'text-ink/40'}`}>
                      {new Date(report.created_at).toLocaleDateString('fr-FR', {
                        day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                      })}
                    </p>
                    <div className="flex-1" />
                    <select
                      value={report.status}
                      onChange={(e) => updateStatus(report.id, e.target.value as BugReport['status'])}
                      className={`text-xs px-2 py-1.5 rounded-lg border ${darkMode ? 'bg-ink border-gold/20 text-parchment' : 'bg-white border-gold-dim/25 text-ink'}`}
                    >
                      <option value="new">Nouveau</option>
                      <option value="in_progress">En cours</option>
                      <option value="resolved">Résolu</option>
                    </select>
                    <button
                      onClick={() => handleDelete(report.id)}
                      className="p-1.5 rounded-lg hover:bg-coral/10 text-coral transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {zoomedImage && (
        <div
          className="fixed inset-0 bg-black/80 flex items-center justify-center z-[100] p-4 cursor-zoom-out"
          onClick={() => setZoomedImage(null)}
        >
          <img src={zoomedImage} alt="Capture d'écran agrandie" className="max-w-full max-h-full rounded-xl" />
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Notifications push : envoyer un message sur les téléphones (app mobile)
// ---------------------------------------------------------------------------

interface PushStats { total: number; ios: number; android: number; members: number; mine: number }
interface PushCampaign { id: string; title: string; body: string; audience: 'all' | 'members' | 'me'; device_count: number; sent_count: number; created_at: string }

const AUDIENCE_LABELS: Record<PushCampaign['audience'], string> = {
  me: 'Moi seulement (test)',
  members: 'Membres connectés',
  all: 'Tout le monde',
};

function PushTab({ darkMode }: { darkMode: boolean }) {
  const [stats, setStats] = useState<PushStats | null>(null);
  const [history, setHistory] = useState<PushCampaign[]>([]);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<PushCampaign['audience']>('me');
  const [alsoNotification, setAlsoNotification] = useState(true);
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const card = `${darkMode ? 'bg-ink-light' : 'bg-white'} rounded-2xl p-6 shadow-lg`;
  const label = `block text-sm font-medium mb-1 ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`;
  const muted = darkMode ? 'text-parchment/60' : 'text-ink/50';
  const strong = darkMode ? 'text-parchment' : 'text-ink';
  const inputClass = `w-full px-4 py-3 rounded-xl border transition-all ${
    darkMode ? 'bg-ink border-gold/20 text-parchment placeholder-parchment/40' : 'bg-white border-gold-dim/25 text-ink placeholder-ink/40'
  } focus:ring-2 focus:ring-gold focus:border-gold`;

  async function load() {
    try {
      const [s, h] = await Promise.all([
        api.get<PushStats>('/admin/push/stats'),
        api.get<PushCampaign[]>('/admin/push/history'),
      ]);
      setStats(s);
      setHistory(h);
    } catch (err) {
      console.error('Erreur chargement push:', err);
    }
  }

  useEffect(() => { load(); }, []);

  const targetCount = !stats ? 0 : audience === 'me' ? stats.mine : audience === 'members' ? stats.members : stats.total;

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    setResult(null);
    if (!title.trim() || !body.trim()) return;
    if (targetCount === 0) {
      setResult({
        kind: 'error',
        text: audience === 'me'
          ? "Aucun téléphone n'est relié à ton compte : installe l'app mobile, connecte-toi avec ce compte et accepte les notifications."
          : "Aucun téléphone ne peut recevoir ce message pour l'instant.",
      });
      return;
    }
    if (audience !== 'me' && !confirm(`Envoyer cette notification à ${targetCount} téléphone(s) ? Elle ne pourra pas être annulée.`)) return;

    setSending(true);
    try {
      const res = await api.post<PushCampaign>('/admin/push/send', {
        title: title.trim(), body: body.trim(), audience, also_notification: alsoNotification,
      });
      setResult({ kind: 'success', text: `Notification envoyée à ${res.sent_count} téléphone(s) sur ${res.device_count}.` });
      if (audience !== 'me') { setTitle(''); setBody(''); }
      load();
    } catch (err) {
      setResult({ kind: 'error', text: err instanceof Error ? err.message : "Erreur lors de l'envoi." });
    }
    setSending(false);
  }

  const audiences: { id: PushCampaign['audience']; title: string; desc: string; count: number; icon: React.ReactNode }[] = [
    { id: 'me', title: 'Moi seulement', desc: 'Pour tester sur ton téléphone avant d\'envoyer à tous', count: stats?.mine ?? 0, icon: <User size={18} /> },
    { id: 'members', title: 'Membres connectés', desc: 'Téléphones avec un compte connecté', count: stats?.members ?? 0, icon: <Users size={18} /> },
    { id: 'all', title: 'Tout le monde', desc: 'Tous les téléphones, même sans compte', count: stats?.total ?? 0, icon: <Megaphone size={18} /> },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h3 className={`text-lg font-semibold ${strong}`}>Notifications push</h3>
        <p className={`text-sm ${muted}`}>
          Envoie un message qui s'affiche directement sur l'écran des téléphones où l'application Jeux Bibliques est installée.
        </p>
      </div>

      {/* Statistiques */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Téléphones joignables', value: stats?.total, icon: <Smartphone size={20} />, color: 'bg-lapis' },
          { label: 'iPhone', value: stats?.ios, icon: <Smartphone size={20} />, color: 'bg-ink' },
          { label: 'Android', value: stats?.android, icon: <Smartphone size={20} />, color: 'bg-emerald-500' },
        ].map((c) => (
          <div key={c.label} className={card}>
            <div className="flex items-center gap-3 mb-2">
              <div className={`${c.color} text-white w-10 h-10 rounded-xl flex items-center justify-center`}>{c.icon}</div>
              <span className={`text-sm ${muted}`}>{c.label}</span>
            </div>
            <div className={`text-3xl font-bold ${strong}`}>{c.value ?? '—'}</div>
          </div>
        ))}
      </div>

      {stats && stats.total === 0 && (
        <div className="flex gap-3 p-4 rounded-2xl bg-lapis/10 text-lapis text-sm">
          <Info size={20} className="shrink-0" />
          <p>
            Aucun téléphone pour l'instant. Un téléphone apparaît ici dès que quelqu'un installe l'application mobile
            et accepte de recevoir les notifications. Les notifications push ne s'affichent pas sur le site web.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Formulaire */}
        <form onSubmit={handleSend} className={`${card} lg:col-span-3 space-y-5`}>
          <div>
            <label className={label}>Titre <span className={muted}>({title.length}/65)</span></label>
            <input value={title} onChange={(e) => setTitle(e.target.value.slice(0, 65))} className={inputClass} placeholder="Ex : Nouveau jeu disponible 🎉" required />
          </div>
          <div>
            <label className={label}>Message <span className={muted}>({body.length}/240)</span></label>
            <textarea value={body} onChange={(e) => setBody(e.target.value.slice(0, 240))} className={inputClass} rows={3} placeholder="Ex : Découvre « Le Pectoral du Grand Prêtre » dès maintenant dans l'app !" required />
          </div>

          <div>
            <span className={label}>Destinataires</span>
            <div className="grid gap-2">
              {audiences.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setAudience(a.id)}
                  className={`flex items-center gap-3 text-left px-4 py-3 rounded-xl border-2 transition-all ${
                    audience === a.id
                      ? 'border-gold bg-gold/10'
                      : darkMode ? 'border-gold/10 hover:border-gold/30' : 'border-gold-dim/15 hover:border-gold-dim/40'
                  }`}
                >
                  <span className={audience === a.id ? 'text-gold-dim' : muted}>{a.icon}</span>
                  <span className="flex-1">
                    <span className={`block text-sm font-semibold ${strong}`}>{a.title}</span>
                    <span className={`block text-xs ${muted}`}>{a.desc}</span>
                  </span>
                  <span className={`text-sm font-semibold ${strong}`}>{a.count} 📱</span>
                </button>
              ))}
            </div>
          </div>

          <label className={`flex items-start gap-2 text-sm ${audience === 'me' ? 'opacity-50' : ''} ${darkMode ? 'text-parchment/80' : 'text-ink/80'}`}>
            <input type="checkbox" checked={alsoNotification && audience !== 'me'} disabled={audience === 'me'} onChange={(e) => setAlsoNotification(e.target.checked)} className="w-4 h-4 mt-0.5 rounded text-gold focus:ring-gold" />
            Ajouter aussi ce message dans la cloche 🔔 (app et site), pour ceux qui ont raté la notification
          </label>

          {result && (
            <div className={`flex items-center gap-2 p-3 rounded-xl text-sm ${result.kind === 'success' ? 'bg-emerald-500/10 text-emerald-600' : 'bg-coral/10 text-coral'}`}>
              {result.kind === 'success' ? <CheckCircle2 size={18} /> : <AlertTriangle size={18} />}
              {result.text}
            </div>
          )}

          <button type="submit" disabled={sending || !title.trim() || !body.trim()} className="btn-primary w-full flex items-center justify-center gap-2 disabled:opacity-50">
            {sending ? <Loader2 className="animate-spin" size={18} /> : <Send size={18} />}
            {audience === 'me' ? 'Envoyer un test sur mon téléphone' : `Envoyer à ${targetCount} téléphone(s)`}
          </button>
        </form>

        {/* Aperçu */}
        <div className="lg:col-span-2">
          <p className={`text-sm font-medium mb-2 ${muted}`}>Aperçu sur le téléphone</p>
          <div className="rounded-[2.5rem] bg-gradient-to-b from-lapis to-ink p-4 pt-10 min-h-[320px] shadow-lg">
            <p className="text-center text-white/80 text-4xl font-light mb-6">9:41</p>
            <div className="bg-white/85 backdrop-blur rounded-2xl p-3 flex gap-3 shadow">
              <img src="/icon-192.png" alt="" className="w-9 h-9 rounded-lg shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between text-[11px] text-ink/50 mb-0.5">
                  <span className="uppercase tracking-wide">Jeux Bibliques</span>
                  <span>maintenant</span>
                </div>
                <p className="text-sm font-semibold text-ink truncate">{title || 'Titre de la notification'}</p>
                <p className="text-sm text-ink/80 line-clamp-3">{body || 'Ton message apparaîtra ici.'}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Historique */}
      <div className={card}>
        <h4 className={`font-semibold mb-4 ${strong}`}>Historique des envois</h4>
        {history.length === 0 ? (
          <p className={`text-sm ${muted}`}>Aucun envoi pour le moment.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className={`text-left ${muted}`}>
                  <th className="py-2 pr-4 font-medium">Date</th>
                  <th className="py-2 pr-4 font-medium">Message</th>
                  <th className="py-2 pr-4 font-medium">Destinataires</th>
                  <th className="py-2 font-medium text-right">Reçus</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id} className={`border-t ${darkMode ? 'border-gold/10' : 'border-gold-dim/10'}`}>
                    <td className={`py-3 pr-4 whitespace-nowrap ${muted}`}>{new Date(h.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })}</td>
                    <td className="py-3 pr-4">
                      <p className={`font-semibold ${strong}`}>{h.title}</p>
                      <p className={`${muted} line-clamp-2`}>{h.body}</p>
                    </td>
                    <td className={`py-3 pr-4 whitespace-nowrap ${strong}`}>{AUDIENCE_LABELS[h.audience] ?? h.audience}</td>
                    <td className={`py-3 text-right whitespace-nowrap font-semibold ${strong}`}>{h.sent_count} / {h.device_count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
