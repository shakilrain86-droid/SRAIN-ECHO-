import React, { useEffect, useRef, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FolderArchive,
  Globe,
  HardDriveDownload,
  MessageSquareText,
  RefreshCw,
  RotateCcw,
  Send,
  Shield,
  Star,
  Trash2,
  Upload,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import type {
  AppLanguage,
  BackupSnapshotMeta,
  BrandingConfig,
  FeatureFlags,
  FeedbackMessage,
  GrantRecord,
  IconStyle,
  PlanType,
  UserRecord,
} from '../types';
import { ALL_PRESETS } from '../data/presets';
import { LANGUAGE_OPTIONS } from '../utils/i18n';
import { getPlanMeta } from '../utils/planAccess';
import { APP_VERSION } from '../utils/pwaHelpers';
import {
  type FullBackupData,
  extractBackupFromZipOrJsonFile,
  parseAndValidateBackupJson,
} from '../utils/backupAndFeedback';
import {
  loadAdminCredentials,
  saveAdminCredentials,
  sha256Hex,
} from '../utils/storage';

type AdminTab = 'overview' | 'users' | 'chat' | 'backup';

interface AdminPanelModalProps {
  open: boolean;
  isAdmin: boolean;
  language: AppLanguage;
  branding: BrandingConfig;
  users: UserRecord[];
  grants: Record<string, GrantRecord>;
  recordingsCount: number;
  feedbackMessages: FeedbackMessage[];
  backupSnapshots: BackupSnapshotMeta[];
  onClose: () => void;
  onUnlock: () => void;
  onLock: () => void;
  onChangeLanguage: (lang: AppLanguage) => void;
  onSaveBranding: (next: BrandingConfig) => void;
  onGrantPlan: (email: string, plan: PlanType) => void;
  onToggleUserPerm: (
    email: string,
    key: 'echoAllowed' | 'mp3Allowed' | 'voiceChangersAllowed',
  ) => void;
  onResetOtp: (email: string) => void;
  onRemoveUser: (email: string) => void;
  onRevokeGrant?: (email: string) => void;
  onRefreshData?: () => void;
  onRepairDefaults?: () => void;
  onReplyFeedback: (id: string, replyText: string) => void;
  onToggleResolveFeedback: (id: string) => void;
  onDeleteFeedback: (id: string) => void;
  onSaveSnapshotNow: () => void;
  onDownloadBackupJson?: () => void;
  onDownloadBackupZip: (includeAudio: boolean) => Promise<void>;
  onSaveBackupToDrive?: () => Promise<void>;
  onDownloadSnapshotJson: (snap: BackupSnapshotMeta) => void;
  onRestoreBackupData: (payload: FullBackupData) => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

const ACCENT_SWATCHES = ['#4bb4c0', '#10b981', '#f59e0b', '#3b82f6', '#ec4899'];

const PLAN_LABELS: Record<PlanType, string> = {
  free: 'Free',
  '1m': '1 Month',
  '2m': '2 Months',
  '3m': '3 Months',
  '6m': '6 Months',
  '1y': '1 Year',
  lifetime: 'Lifetime',
};

const UPDATE_NOTES = [
  'v2.6.0 — Complete 6-language About & Plans comparison matrix with native bold fonts',
  'v2.6.0 — In-app Feedback, Star Review & Support Chat popup with instant official auto-reply',
  'v2.6.0 — Admin Backup ZIP export (settings, users, plans, chat & optional audio) + snapshots',
  'v2.6.0 — Progressive plan unlock percentages, update-safe draft recovery & noise cleanup',
];

function formatDateTime(ts: number): string {
  try {
    return new Date(ts).toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  open,
  isAdmin,
  language,
  branding,
  users,
  grants,
  recordingsCount,
  feedbackMessages,
  backupSnapshots,
  onClose,
  onUnlock,
  onLock,
  onChangeLanguage,
  onSaveBranding,
  onGrantPlan,
  onToggleUserPerm,
  onResetOtp,
  onRemoveUser,
  onRevokeGrant,
  onRefreshData,
  onRepairDefaults,
  onReplyFeedback,
  onToggleResolveFeedback,
  onDeleteFeedback,
  onSaveSnapshotNow,
  onDownloadBackupJson,
  onDownloadBackupZip,
  onSaveBackupToDrive,
  onDownloadSnapshotJson,
  onRestoreBackupData,
  onNotify,
}) => {
  const [adminCreds, setAdminCreds] = useState<{ username: string; passHash: string }>(() =>
    loadAdminCredentials(),
  );
  const [username, setUsername] = useState('');
  const [passcode, setPasscode] = useState('');
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [title, setTitle] = useState(branding.title);
  const [banner, setBanner] = useState(branding.banner);
  const [bannerEnabled, setBannerEnabled] = useState(branding.bannerEnabled);
  const [accent, setAccent] = useState(branding.accent);
  const [iconStyle, setIconStyle] = useState<IconStyle>(branding.iconStyle);
  const [flags, setFlags] = useState<FeatureFlags>(branding.featureFlags);

  const [grantEmail, setGrantEmail] = useState('');
  const [grantPlan, setGrantPlan] = useState<PlanType>('1m');
  const [search, setSearch] = useState('');
  const [newAdminUser, setNewAdminUser] = useState('');
  const [newAdminPass, setNewAdminPass] = useState('');
  const [confirmNewAdminPass, setConfirmNewAdminPass] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);

  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [includeAudioInZip, setIncludeAudioInZip] = useState(true);
  const [zipBusy, setZipBusy] = useState(false);
  const restoreInputRef = useRef<HTMLInputElement | null>(null);

  const totalPresets = ALL_PRESETS.length;

  useEffect(() => {
    if (!open) return;
    const creds = loadAdminCredentials();
    setAdminCreds(creds);
    setNewAdminUser(creds.username);
    setTitle(branding.title);
    setBanner(branding.banner);
    setBannerEnabled(branding.bannerEnabled);
    setAccent(branding.accent);
    setIconStyle(branding.iconStyle);
    setFlags(branding.featureFlags);
    setUsername('');
    setPasscode('');
    setNewAdminPass('');
    setConfirmNewAdminPass('');
    setShowPass(false);
    setShowNewPass(false);
  }, [open, branding]);

  if (!open) return null;

  const handlePasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredUser = username.trim().toLowerCase();
    const expectedUser = adminCreds.username.trim().toLowerCase();
    if (!enteredUser || !passcode) {
      onNotify('Enter admin username and password', 'warn');
      return;
    }
    const hash = await sha256Hex(passcode);
    if (enteredUser === expectedUser && hash === adminCreds.passHash) {
      setUsername('');
      setPasscode('');
      onUnlock();
      onNotify(`Admin panel unlocked (${totalPresets}/${totalPresets} presets)`, 'ok');
    } else {
      onNotify('Invalid admin username or password', 'err');
    }
  };

  if (!isAdmin) {
    return (
      <div
        className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-lock-title"
      >
        <form
          onSubmit={handlePasscodeSubmit}
          className="w-full max-w-sm rounded-3xl bg-[#202224] border border-amber-400/40 p-6 space-y-4 shadow-2xl"
        >
          <div className="flex items-center justify-between">
            <h2 id="admin-lock-title" className="text-lg font-extrabold text-[#facc15]">
              Admin Control Login
            </h2>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/[0.08] text-[#a1a7b3]"
              aria-label="Close admin login"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="rounded-xl bg-[#16181a] px-3.5 py-2.5 text-xs text-[#d1d5db] leading-relaxed">
            Restricted Owner Panel — sign in with authorized Admin credentials to manage plans, permissions, chat inbox, branding, and ZIP backups.
          </div>

          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Admin Username"
            autoCapitalize="none"
            autoComplete="username"
            className="w-full min-h-[44px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3.5 text-sm text-[#f4f5f7]"
            required
          />

          <div className="relative">
            <input
              type={showPass ? 'text' : 'password'}
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Admin Password"
              autoComplete="current-password"
              className="w-full min-h-[44px] rounded-xl bg-[#16181a] border border-white/[0.12] pl-3.5 pr-11 text-sm text-[#f4f5f7]"
              required
            />
            <button
              type="button"
              onClick={() => setShowPass((prev) => !prev)}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-[#a1a7b3] hover:text-[#f4f5f7]"
              aria-label={showPass ? 'Hide password' : 'Show password'}
            >
              {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] rounded-xl bg-[#facc15] hover:bg-amber-300 text-[#101316] text-sm font-extrabold transition-colors"
          >
            Unlock Admin Panel
          </button>
        </form>
      </div>
    );
  }

  const registeredEmailSet = new Set(users.map((u) => u.gmail.toLowerCase()));
  const emailOnlyGrants = Object.entries(grants)
    .filter(([email]) => !registeredEmailSet.has(email.toLowerCase()))
    .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));

  const planCounts: Record<PlanType, number> = {
    free: 0,
    '1m': 0,
    '2m': 0,
    '3m': 0,
    '6m': 0,
    '1y': 0,
    lifetime: 0,
  };
  users.forEach((u) => {
    const plan = grants[u.gmail.toLowerCase()]?.plan || u.plan || 'free';
    planCounts[plan] = (planCounts[plan] || 0) + 1;
  });
  emailOnlyGrants.forEach(([, grant]) => {
    const plan = grant.plan || 'free';
    planCounts[plan] = (planCounts[plan] || 0) + 1;
  });

  const proUsersCount =
    planCounts['1m'] +
    planCounts['2m'] +
    planCounts['3m'] +
    planCounts['6m'] +
    planCounts['1y'] +
    planCounts.lifetime;
  const freeUsersCount = planCounts.free;
  const lifetimeCount = planCounts.lifetime;
  const totalGrantsCount = Object.keys(grants).length;
  const totalTrackedAccounts = users.length + emailOnlyGrants.length;
  const unrepliedCount = feedbackMessages.filter((m) => !m.adminReply && !m.resolved).length;

  const qLower = search.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (!qLower) return true;
    return (
      u.gmail.toLowerCase().includes(qLower) ||
      u.name.toLowerCase().includes(qLower) ||
      (u.username || '').toLowerCase().includes(qLower)
    );
  });
  const filteredEmailOnlyGrants = emailOnlyGrants.filter(([email]) =>
    !qLower ? true : email.toLowerCase().includes(qLower),
  );

  const toggleFlag = (key: keyof FeatureFlags) => {
    const nextFlags: FeatureFlags = { ...flags, [key]: !flags[key] };
    setFlags(nextFlags);
    onSaveBranding({
      title: title.trim() || 'ECHO SRAIN',
      banner,
      bannerEnabled,
      accent,
      iconStyle,
      featureFlags: nextFlags,
    });
  };

  const handleZipDownload = async () => {
    setZipBusy(true);
    try {
      await onDownloadBackupZip(includeAudioInZip);
    } finally {
      setZipBusy(false);
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const restored = await extractBackupFromZipOrJsonFile(file);
    if (!restored) {
      onNotify('Invalid backup file. Select a valid .zip or .json backup.', 'err');
      return;
    }
    onRestoreBackupData(restored);
  };

  const tabs: Array<{ id: AdminTab; label: string; icon: React.ReactNode; badge?: number }> = [
    { id: 'overview', label: 'Overview', icon: <Shield className="w-3.5 h-3.5" /> },
    { id: 'users', label: 'Users & Plans', icon: <Users className="w-3.5 h-3.5" /> },
    {
      id: 'chat',
      label: 'Chat & Reviews',
      icon: <MessageSquareText className="w-3.5 h-3.5" />,
      badge: unrepliedCount > 0 ? unrepliedCount : undefined,
    },
    { id: 'backup', label: 'Backup ZIP', icon: <FolderArchive className="w-3.5 h-3.5" /> },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-panel-title"
    >
      <input
        ref={restoreInputRef}
        type="file"
        accept=".json,.zip,application/json,application/zip"
        className="hidden"
        onChange={handleRestoreFile}
      />

      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-[#202224] border border-amber-400/40 overflow-hidden shadow-2xl">
        {/* Top Bar */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-white/[0.08] flex items-center justify-between gap-3 bg-[#1a1c1f]">
          <div className="min-w-0">
            <h2 id="admin-panel-title" className="text-base font-extrabold text-[#facc15] leading-tight">
              Admin Control Panel
            </h2>
            <p className="text-[11px] text-[#a1a7b3] font-mono-tabular mt-0.5">
              SRAIN ECHO v{APP_VERSION} · 100% Owner Access
            </p>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {onRefreshData && (
              <button
                type="button"
                onClick={onRefreshData}
                aria-label="Refresh admin data"
                title="Refresh users, plans & counts"
                className="px-2.5 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-[#f4f5f7] text-xs font-bold inline-flex items-center gap-1"
              >
                <RefreshCw className="w-3.5 h-3.5" style={{ color: accent }} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            )}
            <button
              type="button"
              onClick={onLock}
              className="px-3 py-1.5 rounded-lg bg-red-950/70 hover:bg-red-900/80 text-red-200 text-xs font-bold"
            >
              Lock
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/[0.08] text-[#a1a7b3]"
              aria-label="Close control panel"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* 4-Tab Bar */}
        <div
          className="px-3 sm:px-5 py-2 border-b border-white/[0.08] bg-[#181a1d] flex items-center gap-1.5 overflow-x-auto"
          role="tablist"
          aria-label="Admin sections"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                  active
                    ? 'bg-[#facc15] text-[#171204]'
                    : 'bg-white/[0.06] text-[#c5cbd4] hover:bg-white/[0.12]'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
                {tab.badge !== undefined && (
                  <span
                    className={`px-1.5 py-[1px] rounded-full text-[10px] font-extrabold font-mono-tabular ${
                      active ? 'bg-[#171204] text-[#facc15]' : 'bg-amber-400 text-[#171204]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-5">
          {activeTab === 'overview' && (
            <>
              {/* Live Stats Overview */}
              <section className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-center">
                {[
                  { label: 'Logged-In / Users', value: users.length, color: '#f4f5f7' },
                  { label: 'Paid Active', value: proUsersCount, color: accent },
                  { label: 'Free Accounts', value: freeUsersCount, color: '#cbd5e1' },
                  { label: 'Email Grants', value: totalGrantsCount, color: '#60a5fa' },
                  { label: 'Lifetime', value: lifetimeCount, color: '#facc15' },
                  { label: 'Recordings', value: recordingsCount, color: '#34d399' },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl bg-[#16181a] py-3 px-2">
                    <div className="font-mono-tabular text-xl font-extrabold" style={{ color: stat.color }}>
                      {stat.value}
                    </div>
                    <div className="text-[11px] text-[#a1a7b3]">{stat.label}</div>
                  </div>
                ))}
              </section>

              {/* Per-Plan Subscription Breakdown */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#f4f5f7] uppercase tracking-[0.06em]">
                    Subscription Plan Breakdown
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-[#a1a7b3]">
                    {totalTrackedAccounts} total emails
                  </span>
                </div>
                <div className="grid grid-cols-3 sm:grid-cols-7 gap-2 text-center">
                  {(['free', '1m', '2m', '3m', '6m', '1y', 'lifetime'] as PlanType[]).map((key) => (
                    <div
                      key={key}
                      className="rounded-xl bg-[#202224] border border-white/[0.06] py-2 px-1.5"
                    >
                      <div
                        className="font-mono-tabular text-sm font-extrabold"
                        style={{
                          color:
                            key === 'lifetime'
                              ? '#facc15'
                              : key === 'free'
                                ? '#cbd5e1'
                                : accent,
                        }}
                      >
                        {planCounts[key]}
                      </div>
                      <div className="text-[10px] text-[#9ea6b2] truncate">
                        {PLAN_LABELS[key]}
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Refresh & Repair Controls */}
              {(onRefreshData || onRepairDefaults) && (
                <section className="rounded-2xl bg-[#16181a] border border-white/[0.08] p-4 space-y-3">
                  <div>
                    <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-[0.06em]">
                      System Refresh &amp; Safe Repair
                    </h3>
                    <p className="text-[11px] text-[#9ea6b2] leading-relaxed mt-0.5">
                      Refresh syncs accounts, email grants, recordings, and chat counts. Repair safely restores audio &amp; flag defaults without deleting saved recordings, users, or paid plans.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {onRefreshData && (
                      <button
                        type="button"
                        onClick={onRefreshData}
                        className="min-h-[42px] px-3.5 rounded-xl bg-white/[0.09] hover:bg-white/[0.15] text-xs font-bold text-[#f4f5f7] inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <RefreshCw className="w-4 h-4 shrink-0" style={{ color: accent }} />
                        <span>Refresh Data</span>
                      </button>
                    )}
                    {onRepairDefaults && (
                      <button
                        type="button"
                        onClick={onRepairDefaults}
                        className="min-h-[42px] px-3.5 rounded-xl bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-xs font-extrabold text-[#facc15] inline-flex items-center justify-center gap-2 transition-colors"
                      >
                        <Wrench className="w-4 h-4 shrink-0" />
                        <span>Repair &amp; Reset Studio Defaults</span>
                      </button>
                    )}
                  </div>
                </section>
              )}

              {/* Global Feature ON/OFF Controls */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-3">
                <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-[0.06em]">
                  App Feature Switches (ON / OFF)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {[
                    { key: 'echoEnabled' as const, label: 'Global Echo Effects' },
                    { key: 'uploadEnabled' as const, label: 'Upload Audio / MP3 Import' },
                    { key: 'voiceChangersEnabled' as const, label: 'Male/Female/Child Converters' },
                    { key: 'guestDownloadEnabled' as const, label: 'Guest Downloads Allowed' },
                    { key: 'ambientShiftEnabled' as const, label: 'Ambient Screen Color Shift' },
                    { key: 'showDeveloperCredit' as const, label: 'Show Developer Name' },
                  ].map((item) => {
                    const on = flags[item.key];
                    return (
                      <button
                        key={item.key}
                        type="button"
                        onClick={() => toggleFlag(item.key)}
                        className={`min-h-[42px] px-3.5 rounded-xl flex items-center justify-between text-xs font-semibold transition-colors ${
                          on
                            ? 'bg-emerald-500/20 text-emerald-100 border border-emerald-400/30'
                            : 'bg-white/[0.06] text-[#a1a7b3] border border-white/[0.08]'
                        }`}
                      >
                        <span>{item.label}</span>
                        <span className="font-mono-tabular font-extrabold">
                          {on ? 'ON' : 'OFF'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* Quick Language Switcher */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4" style={{ color: accent }} />
                  <h3 className="text-xs font-bold text-[#f4f5f7] uppercase tracking-[0.06em]">
                    App Language Control
                  </h3>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {LANGUAGE_OPTIONS.map((opt) => {
                    const active = language === opt.code;
                    return (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => {
                          onChangeLanguage(opt.code);
                          onNotify(`Language set to ${opt.englishName}`, 'ok');
                        }}
                        className={`min-h-[40px] px-3 rounded-xl text-xs font-bold border transition-colors ${
                          active
                            ? 'border-amber-400/70 bg-amber-400/20 text-[#facc15]'
                            : 'border-white/[0.08] bg-[#202224] text-[#d1d5db] hover:bg-white/[0.08]'
                        }`}
                      >
                        {opt.nativeLabel}
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* System Version & Update Notes */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#f4f5f7] uppercase tracking-[0.06em]">
                    Version &amp; Update Notes
                  </h3>
                  <span
                    className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold font-mono-tabular"
                    style={{ backgroundColor: `${accent}24`, color: accent }}
                  >
                    v{APP_VERSION}
                  </span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#b4bac4]">
                  {UPDATE_NOTES.map((note) => (
                    <li key={note} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{note}</span>
                    </li>
                  ))}
                </ul>
              </section>

              {/* Change Admin Username & Password */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-3">
                <h3 className="text-xs font-bold text-[#f4f5f7] uppercase tracking-[0.06em]">
                  Change Admin Username &amp; Password
                </h3>
                <div className="space-y-2">
                  <input
                    type="text"
                    value={newAdminUser}
                    onChange={(e) => setNewAdminUser(e.target.value)}
                    placeholder="Admin Username (min 3 chars)"
                    autoCapitalize="none"
                    className="w-full min-h-[40px] rounded-lg bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                  />
                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="relative flex-1">
                      <input
                        type={showNewPass ? 'text' : 'password'}
                        value={newAdminPass}
                        onChange={(e) => setNewAdminPass(e.target.value)}
                        placeholder="New password (leave blank to keep)"
                        className="w-full min-h-[40px] rounded-lg bg-[#202224] border border-white/[0.12] pl-3 pr-10 text-xs text-[#f4f5f7]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPass((prev) => !prev)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-[#a1a7b3] hover:text-[#f4f5f7]"
                        aria-label={showNewPass ? 'Hide new password' : 'Show new password'}
                      >
                        {showNewPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      value={confirmNewAdminPass}
                      onChange={(e) => setConfirmNewAdminPass(e.target.value)}
                      placeholder="Confirm new password"
                      className="flex-1 min-h-[40px] rounded-lg bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const cleanUser = newAdminUser.trim();
                        if (cleanUser.length < 3) {
                          onNotify('Username must be at least 3 characters', 'warn');
                          return;
                        }
                        let nextHash = adminCreds.passHash;
                        if (newAdminPass.length > 0 || confirmNewAdminPass.length > 0) {
                          if (newAdminPass.trim().length < 4) {
                            onNotify('Password must be at least 4 characters', 'warn');
                            return;
                          }
                          if (newAdminPass !== confirmNewAdminPass) {
                            onNotify('Passwords do not match', 'err');
                            return;
                          }
                          nextHash = await sha256Hex(newAdminPass);
                        }
                        saveAdminCredentials(cleanUser, nextHash);
                        setAdminCreds({ username: cleanUser, passHash: nextHash });
                        setNewAdminPass('');
                        setConfirmNewAdminPass('');
                        onNotify('Admin credentials updated', 'ok');
                      }}
                      className="px-4 min-h-[40px] rounded-lg bg-[#facc15] hover:bg-amber-300 text-[#101316] text-xs font-extrabold whitespace-nowrap shrink-0"
                    >
                      Save Credentials
                    </button>
                  </div>
                </div>
              </section>
            </>
          )}

          {activeTab === 'users' && (
            <>
              {/* Grant Subscription Plan */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-3">
                <h3 className="text-xs font-bold text-[#f4f5f7] uppercase tracking-[0.06em]">
                  Activate Subscription by Gmail
                </h3>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="email"
                    value={grantEmail}
                    onChange={(e) => setGrantEmail(e.target.value)}
                    placeholder="customer@gmail.com"
                    className="flex-1 min-h-[42px] rounded-lg bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                  />
                  <select
                    value={grantPlan}
                    onChange={(e) => setGrantPlan(e.target.value as PlanType)}
                    className="min-h-[42px] rounded-lg bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                  >
                    {(Object.keys(PLAN_LABELS) as PlanType[]).map((key) => {
                      const meta = getPlanMeta(key);
                      return (
                        <option key={key} value={key}>
                          {PLAN_LABELS[key]} ({meta.unlockedCount}/{totalPresets} · {meta.percentage}%)
                        </option>
                      );
                    })}
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      onGrantPlan(grantEmail, grantPlan);
                      setGrantEmail('');
                    }}
                    className="px-4 min-h-[42px] rounded-lg bg-[#facc15] text-[#101316] text-xs font-extrabold whitespace-nowrap shrink-0"
                  >
                    Save Grant
                  </button>
                </div>
              </section>

              {/* Plan Summary Bar */}
              <section className="rounded-2xl bg-[#16181a] p-3 flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-bold text-[#a1a7b3] mr-1">
                  Summary ({totalTrackedAccounts}):
                </span>
                {(['1m', '2m', '3m', '6m', '1y', 'lifetime', 'free'] as PlanType[]).map((key) => (
                  <span
                    key={key}
                    className="px-2 py-1 rounded-lg bg-[#202224] border border-white/[0.06] text-[10px] font-bold font-mono-tabular text-[#e5e7eb]"
                  >
                    {PLAN_LABELS[key]}: {planCounts[key]}
                  </span>
                ))}
              </section>

              {/* User List & Email Grants */}
              <section className="space-y-3">
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Gmail, name, or username..."
                  className="w-full min-h-[40px] rounded-lg bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                />
                {filteredUsers.length === 0 && filteredEmailOnlyGrants.length === 0 ? (
                  <div className="rounded-xl bg-[#16181a] p-6 text-center text-xs text-[#9ea6b2]">
                    No matching accounts or email grants found.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredUsers.map((u) => {
                      const key = u.gmail.toLowerCase();
                      const grant = grants[key];
                      const plan = grant?.plan || u.plan || 'free';
                      const echoOn = grant?.echoAllowed ?? u.echoAllowed ?? true;
                      const mp3On = grant?.mp3Allowed ?? u.mp3Allowed ?? plan !== 'free';
                      const vcOn = grant?.voiceChangersAllowed ?? u.voiceChangersAllowed ?? plan !== 'free';
                      return (
                        <div
                          key={key}
                          className="rounded-xl bg-[#16181a] p-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-bold text-[#f4f5f7] truncate">{u.gmail}</span>
                              <span
                                className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wide"
                                style={{
                                  backgroundColor:
                                    plan === 'lifetime'
                                      ? 'rgba(250,204,21,0.18)'
                                      : plan === 'free'
                                        ? 'rgba(255,255,255,0.08)'
                                        : `${accent}24`,
                                  color:
                                    plan === 'lifetime'
                                      ? '#facc15'
                                      : plan === 'free'
                                        ? '#cbd5e1'
                                        : accent,
                                }}
                              >
                                {PLAN_LABELS[plan] || plan}
                              </span>
                            </div>
                            <div className="text-[11px] text-[#a1a7b3] mt-0.5">
                              {u.name} · {getPlanMeta(plan).percentage}% ({getPlanMeta(plan).unlockedCount}/{totalPresets}) · OTP {u.otpResets || 0}/2
                              {grant?.updatedAt ? ` · ${formatDateTime(grant.updatedAt)}` : ''}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <button
                              type="button"
                              onClick={() => onToggleUserPerm(key, 'echoAllowed')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                                echoOn ? 'bg-emerald-500/20 text-emerald-200' : 'bg-white/[0.08] text-[#a1a7b3]'
                              }`}
                            >
                              Echo {echoOn ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleUserPerm(key, 'mp3Allowed')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                                mp3On ? 'bg-cyan-500/20 text-cyan-200' : 'bg-white/[0.08] text-[#a1a7b3]'
                              }`}
                            >
                              Upload/MP3 {mp3On ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onToggleUserPerm(key, 'voiceChangersAllowed')}
                              className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold ${
                                vcOn ? 'bg-amber-400/20 text-amber-200' : 'bg-white/[0.08] text-[#a1a7b3]'
                              }`}
                            >
                              Voice FX {vcOn ? 'ON' : 'OFF'}
                            </button>
                            <button
                              type="button"
                              onClick={() => onResetOtp(key)}
                              className="px-2.5 py-1.5 rounded-lg bg-white/[0.08] text-[11px] font-semibold text-[#f4f5f7]"
                            >
                              Reset OTP
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveUser(key)}
                              className="px-2.5 py-1.5 rounded-lg bg-red-950/60 text-[11px] font-semibold text-red-200"
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      );
                    })}

                    {filteredEmailOnlyGrants.length > 0 && (
                      <div className="pt-2 space-y-2">
                        <div className="text-[10px] font-extrabold uppercase tracking-[0.08em] text-[#60a5fa]">
                          Email Subscription Grants (Not Yet Signed In) · {filteredEmailOnlyGrants.length}
                        </div>
                        {filteredEmailOnlyGrants.map(([email, grant]) => {
                          const plan = grant.plan || 'free';
                          return (
                            <div
                              key={email}
                              className="rounded-xl bg-[#16181a] border border-blue-400/20 p-3 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold text-[#f4f5f7] truncate">{email}</span>
                                  <span
                                    className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase"
                                    style={{ backgroundColor: `${accent}24`, color: accent }}
                                  >
                                    {PLAN_LABELS[plan] || plan}
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#9ea6b2] mt-0.5">
                                  {getPlanMeta(plan).percentage}% ({getPlanMeta(plan).unlockedCount}/{totalPresets})
                                  {grant.updatedAt ? ` · Granted ${formatDateTime(grant.updatedAt)}` : ''}
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <select
                                  value={plan}
                                  onChange={(e) => onGrantPlan(email, e.target.value as PlanType)}
                                  aria-label={`Change plan for ${email}`}
                                  className="min-h-[32px] rounded-lg bg-[#202224] border border-white/[0.12] px-2 text-[11px] text-[#f4f5f7]"
                                >
                                  {(Object.keys(PLAN_LABELS) as PlanType[]).map((pKey) => (
                                    <option key={pKey} value={pKey}>
                                      {PLAN_LABELS[pKey]}
                                    </option>
                                  ))}
                                </select>
                                {onRevokeGrant && (
                                  <button
                                    type="button"
                                    onClick={() => onRevokeGrant(email)}
                                    className="px-2.5 py-1.5 rounded-lg bg-red-950/60 text-[11px] font-semibold text-red-200"
                                  >
                                    Revoke
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            </>
          )}

          {activeTab === 'chat' && (
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-[0.06em]">
                    User Feedback, Reviews &amp; Support Inbox
                  </h3>
                  <p className="text-[11px] text-[#9ea6b2] mt-0.5">
                    {feedbackMessages.length} total · {unrepliedCount} awaiting reply
                  </p>
                </div>
              </div>

              {feedbackMessages.length === 0 ? (
                <div className="rounded-2xl bg-[#16181a] p-6 text-center space-y-1">
                  <MessageSquareText className="w-6 h-6 text-[#7d8693] mx-auto" />
                  <div className="text-xs font-bold text-[#f4f5f7]">No messages yet</div>
                  <p className="text-[11px] text-[#9ea6b2]">
                    Messages and star reviews sent from the Feedback &amp; Chat popup appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {feedbackMessages.map((msg) => {
                    const draft = replyDrafts[msg.id] ?? msg.adminReply ?? '';
                    return (
                      <div
                        key={msg.id}
                        className="rounded-2xl bg-[#16181a] border border-white/[0.08] p-4 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="text-xs font-extrabold text-[#f4f5f7]">
                                {msg.senderName}
                              </span>
                              {msg.senderEmail && (
                                <span className="text-[10px] text-[#9ea6b2] truncate">
                                  ({msg.senderEmail})
                                </span>
                              )}
                              <span className="px-2 py-0.5 rounded-full bg-white/[0.08] text-[10px] font-bold uppercase text-[#d1d5db]">
                                {msg.category}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-white/[0.06] text-[10px] font-mono-tabular uppercase text-[#a1a7b3]">
                                {msg.language}
                              </span>
                            </div>
                            <div className="flex items-center gap-0.5 mt-1">
                              {[1, 2, 3, 4, 5].map((s) => (
                                <Star
                                  key={s}
                                  className={`w-3 h-3 ${
                                    s <= msg.rating
                                      ? 'text-amber-400 fill-amber-400'
                                      : 'text-white/20'
                                  }`}
                                />
                              ))}
                              <span className="ml-1.5 text-[10px] text-[#8d96a3] font-mono-tabular">
                                {formatDateTime(msg.createdAt)}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onToggleResolveFeedback(msg.id)}
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-bold inline-flex items-center gap-1 ${
                                msg.resolved
                                  ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                                  : 'bg-white/[0.08] text-[#d1d5db]'
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{msg.resolved ? 'Resolved' : 'Mark Done'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteFeedback(msg.id)}
                              className="p-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 text-red-200"
                              aria-label="Delete feedback message"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <p className="text-xs text-[#f4f5f7] leading-relaxed whitespace-pre-wrap break-words">
                          {msg.text}
                        </p>

                        <div className="rounded-xl bg-white/[0.04] px-3 py-2 text-[11px] text-[#a1a7b3]">
                          <strong className="text-[#c5cbd4]">Auto-reply sent:</strong> {msg.autoReply}
                        </div>

                        <div className="flex items-center gap-2 pt-1">
                          <input
                            type="text"
                            value={draft}
                            onChange={(e) =>
                              setReplyDrafts((prev) => ({ ...prev, [msg.id]: e.target.value }))
                            }
                            placeholder="Write Admin reply (visible to user in chat)..."
                            className="flex-1 min-h-[38px] rounded-xl bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const clean = draft.trim();
                              if (!clean) return;
                              onReplyFeedback(msg.id, clean);
                              setReplyDrafts((prev) => ({ ...prev, [msg.id]: clean }));
                            }}
                            className="px-3.5 min-h-[38px] rounded-xl bg-[#facc15] hover:bg-amber-300 text-[#171204] text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0"
                          >
                            <Send className="w-3.5 h-3.5" />
                            <span>Reply</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {activeTab === 'backup' && (
            <>
              {/* Full ZIP Backup & Restore */}
              <section className="rounded-2xl bg-[#16181a] border border-amber-400/30 p-4 space-y-3.5">
                <div className="flex items-start gap-2.5">
                  <Archive className="w-5 h-5 text-[#facc15] shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-[0.06em]">
                      Complete Backup &amp; Restore (.ZIP)
                    </h3>
                    <p className="text-[11px] text-[#a1a7b3] leading-relaxed mt-0.5">
                      Downloads settings, branding, feature switches, user accounts, plan grants, feedback chat/reviews, recordings index, restore manifest, and optional audio files in one ZIP archive.
                    </p>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-[#e5e7eb] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeAudioInZip}
                    onChange={(e) => setIncludeAudioInZip(e.target.checked)}
                  />
                  <span>Include audio recording files inside recordings/ ({recordingsCount})</span>
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {onDownloadBackupJson && (
                    <button
                      type="button"
                      onClick={onDownloadBackupJson}
                      className="min-h-[44px] px-3.5 rounded-xl bg-white hover:bg-neutral-100 text-[#0f172a] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shadow"
                    >
                      <Download className="w-4 h-4 shrink-0" />
                      <span>Download Backup (.JSON)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={zipBusy}
                    onClick={() => void handleZipDownload()}
                    className="min-h-[44px] px-3.5 rounded-xl bg-[#facc15] hover:bg-amber-300 text-[#171204] text-xs font-extrabold inline-flex items-center justify-center gap-1.5 disabled:opacity-55"
                  >
                    <FolderArchive className="w-4 h-4 shrink-0" />
                    <span>{zipBusy ? 'Building ZIP...' : 'Download Full Archive (.ZIP)'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={onSaveSnapshotNow}
                    className="min-h-[40px] px-3 rounded-xl bg-emerald-600/90 hover:bg-emerald-500 text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5"
                  >
                    <HardDriveDownload className="w-4 h-4 shrink-0" />
                    <span>Save Snapshot Now</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => restoreInputRef.current?.click()}
                    className="min-h-[40px] px-3 rounded-xl bg-white/[0.1] hover:bg-white/[0.16] text-[#f4f5f7] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Restore (.zip / .json)</span>
                  </button>
                </div>

                {onSaveBackupToDrive && (
                  <button
                    type="button"
                    onClick={() => void onSaveBackupToDrive()}
                    className="w-full min-h-[42px] px-3.5 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/35 text-sky-100 text-xs font-extrabold inline-flex items-center justify-center gap-2"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Save Backup JSON to Google Drive</span>
                  </button>
                )}
              </section>

              {/* Auto-Saved Snapshots */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-[#f4f5f7] uppercase tracking-[0.06em]">
                    Auto-Saved Backup Snapshots (Latest 8)
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-[#a1a7b3]">
                    {backupSnapshots.length} saved
                  </span>
                </div>

                {backupSnapshots.length === 0 ? (
                  <p className="text-[11px] text-[#9ea6b2]">
                    No snapshots saved yet. Changes save automatically or click Save Snapshot Now.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {backupSnapshots.map((snap) => (
                      <div
                        key={snap.id}
                        className="rounded-xl bg-[#202224] border border-white/[0.06] p-3 flex flex-wrap items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#f4f5f7]">
                            {snap.label} · v{snap.version}
                          </div>
                          <div className="text-[11px] text-[#9ea6b2] font-mono-tabular">
                            {formatDateTime(snap.createdAt)} · {snap.userCount} users · {snap.grantCount} grants · {snap.feedbackCount} chat · {snap.recordingCount} recs
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onDownloadSnapshotJson(snap)}
                            className="px-2.5 py-1.5 rounded-lg bg-white/[0.09] hover:bg-white/[0.15] text-[11px] font-bold text-[#f4f5f7] inline-flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" />
                            <span>JSON</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              const parsed = parseAndValidateBackupJson(snap.payloadJson);
                              if (!parsed) {
                                onNotify('Could not read snapshot data', 'err');
                                return;
                              }
                              onRestoreBackupData(parsed);
                            }}
                            className="px-2.5 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 text-[11px] font-bold text-[#facc15] inline-flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Restore</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              {/* Branding */}
              <section className="rounded-2xl bg-[#16181a] p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-[#facc15] uppercase tracking-[0.06em]">
                    Live Branding &amp; Announcement
                  </h3>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#f4f5f7] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={bannerEnabled}
                      onChange={(e) => setBannerEnabled(e.target.checked)}
                    />
                    <span>Show banner</span>
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="App title"
                    className="min-h-[40px] rounded-lg bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                  />
                  <input
                    type="text"
                    value={banner}
                    onChange={(e) => setBanner(e.target.value)}
                    placeholder="Announcement banner"
                    className="min-h-[40px] rounded-lg bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                  />
                  <select
                    value={iconStyle}
                    onChange={(e) => setIconStyle(e.target.value as IconStyle)}
                    className="min-h-[40px] rounded-lg bg-[#202224] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
                  >
                    <option value="classic">Classic Circle</option>
                    <option value="pill">Soft Pill</option>
                    <option value="studio">Studio Ring</option>
                  </select>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => setAccent(hex)}
                      className="w-7 h-7 rounded-full border-2"
                      style={{
                        backgroundColor: hex,
                        borderColor: accent === hex ? '#fff' : 'transparent',
                      }}
                      aria-label={`Set accent ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={accent}
                    onChange={(e) => setAccent(e.target.value)}
                    className="w-9 h-7 bg-transparent cursor-pointer"
                    aria-label="Custom accent color"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onSaveBranding({
                        title: title.trim() || 'ECHO SRAIN',
                        banner,
                        bannerEnabled,
                        accent,
                        iconStyle,
                        featureFlags: flags,
                      })
                    }
                    className="ml-auto px-4 min-h-[38px] rounded-lg text-xs font-extrabold text-[#101316]"
                    style={{ backgroundColor: accent }}
                  >
                    Apply Branding
                  </button>
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
