import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Cloud,
  Download,
  FolderHeart,
  Lock,
  MessageSquareText,
  MoreVertical,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Upload,
} from 'lucide-react';
import type {
  AppLanguage,
  AppScreen,
  BrandingConfig,
  SessionUser,
  UserTier,
} from '../types';
import { getAboutCopy, getExtraUiCopy } from '../utils/aboutCopy';
import { getLanguageDir, getTranslations } from '../utils/i18n';
import { getPwaUiCopy } from '../utils/pwaHelpers';
import { type AccessPlan, formatPlanBadge } from '../utils/planAccess';

interface HeaderProps {
  screen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  branding: BrandingConfig;
  sessionUser: SessionUser | null;
  tier: UserTier;
  isAdmin: boolean;
  recordingCount: number;
  language: AppLanguage;
  onOpenPresets: () => void;
  onOpenAuth: () => void;
  onOpenAdmin: () => void;
  onResetSettings?: () => void;
  isAppInstalled?: boolean;
  onInstallApp?: () => void;
  isRecording?: boolean;
  isPaused?: boolean;
  onTogglePauseRecord?: () => void;
  onOpenWelcome?: () => void;
  activePlan?: AccessPlan;
  adminPopoverOpen?: boolean;
  onToggleAdminPopover?: () => void;
  onCloseAdminPopover?: () => void;
  onLockAdmin?: () => void;
  onOpenChat?: () => void;
  feedbackCount?: number;
  onImportClick?: () => void;
  uploadEnabled?: boolean;
  onOpenCloud?: () => void;
  cloudConnected?: boolean;
}

const GmailMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#EA4335"
      d="M12 10.2v3.9h5.5c-.24 1.26-.96 2.33-2.04 3.04l3.3 2.56c1.92-1.77 3.03-4.38 3.03-7.48 0-.72-.06-1.41-.18-2.02H12z"
    />
    <path
      fill="#34A853"
      d="M12 22c2.75 0 5.06-.91 6.75-2.47l-3.3-2.56c-.91.61-2.08.97-3.45.97-2.66 0-4.91-1.79-5.71-4.2H2.89v2.64A10 10 0 0 0 12 22z"
    />
    <path
      fill="#FBBC05"
      d="M6.29 13.74A6.01 6.01 0 0 1 5.97 12c0-.6.11-1.19.32-1.74V7.62H2.89A10 10 0 0 0 2 12c0 1.61.39 3.14 1.07 4.49l3.22-2.75z"
    />
    <path
      fill="#4285F4"
      d="M12 6.06c1.5 0 2.84.51 3.9 1.52l2.93-2.93C17.05 3.01 14.74 2 12 2A10 10 0 0 0 2.89 7.62l3.4 2.64c.8-2.41 3.05-4.2 5.71-4.2z"
    />
  </svg>
);

export const Header: React.FC<HeaderProps> = ({
  screen,
  onNavigate,
  branding,
  sessionUser,
  tier,
  isAdmin,
  recordingCount,
  language,
  onOpenPresets,
  onOpenAuth,
  onOpenAdmin,
  onResetSettings,
  isAppInstalled = false,
  onInstallApp,
  isRecording = false,
  isPaused = false,
  onTogglePauseRecord,
  onOpenWelcome,
  activePlan,
  adminPopoverOpen = false,
  onToggleAdminPopover,
  onCloseAdminPopover,
  onLockAdmin,
  onOpenChat,
  feedbackCount = 0,
  onImportClick,
  uploadEnabled = false,
  onOpenCloud,
  cloudConnected = false,
}) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const [installTick, setInstallTick] = useState(0);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const adminPopRef = useRef<HTMLDivElement | null>(null);
  const accent = branding.accent || '#4bb4c0';
  const t = getTranslations(language);
  const aboutCopy = getAboutCopy(language);
  const extraCopy = getExtraUiCopy(language);
  const pwaCopy = getPwaUiCopy(language);
  const textDir = getLanguageDir(language);

  useEffect(() => {
    if (!menuOpen) return;
    const id = window.setInterval(() => {
      setInstallTick((prev) => (prev + 1) % pwaCopy.installTickerWords.length);
    }, 2200);
    return () => window.clearInterval(id);
  }, [menuOpen, pwaCopy.installTickerWords.length]);

  useEffect(() => {
    if (!menuOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!adminPopoverOpen || !onCloseAdminPopover) return;
    const onOutside = (e: MouseEvent) => {
      if (adminPopRef.current && !adminPopRef.current.contains(e.target as Node)) {
        onCloseAdminPopover();
      }
    };
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseAdminPopover();
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onEsc);
    };
  }, [adminPopoverOpen, onCloseAdminPopover]);

  const initial = (sessionUser?.name || sessionUser?.gmail || 'G').charAt(0).toUpperCase();
  const isGmailSignedIn = Boolean(sessionUser?.gmail);
  const shortName = isAdmin
    ? t.adminShort
    : sessionUser
      ? sessionUser.name
      : t.signIn;

  const renderAccountAvatar = (sizeClass = 'w-7 h-7') => {
    if (isAdmin) {
      return (
        <span
          className={`${sizeClass} rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-[#1c1402] flex items-center justify-center shrink-0 shadow ring-1 ring-amber-200/70`}
          title="Admin"
        >
          <Shield className="w-3.5 h-3.5 stroke-[2.5]" />
        </span>
      );
    }
    if (isGmailSignedIn) {
      return (
        <span
          className={`relative ${sizeClass} rounded-full bg-white flex items-center justify-center shrink-0 shadow ring-1 ring-emerald-400/70`}
          title={sessionUser?.gmail}
        >
          {sessionUser?.photoUrl ? (
            <img
              src={sessionUser.photoUrl}
              alt={sessionUser.name || sessionUser.gmail}
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            <GmailMark className="w-4 h-4" />
          )}
          <span
            aria-hidden="true"
            className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border border-[#181a1e]"
          />
        </span>
      );
    }
    return (
      <span className={`${sizeClass} rounded-full bg-[#f4f5f7] text-[#141618] flex items-center justify-center text-xs font-extrabold shrink-0`}>
        {initial}
      </span>
    );
  };

  // Clean tier label showing exact progressive unlock % for paid plans
  const resolvedPlan: AccessPlan = activePlan ?? (isAdmin ? 'lifetime' : tier === 'pro' ? '1m' : tier);
  const tierLabel =
    isAdmin || tier === 'pro' || tier === 'free'
      ? formatPlanBadge(resolvedPlan, isAdmin)
      : null;

  const renderBrandTitle = () => {
    const clean = (branding.title || 'ECHO SRAIN').trim();
    const upper = clean.toUpperCase();
    if (upper === 'ECHO SRAIN' || upper === 'EC0 SRAIN') {
      return (
        <span className="font-extrabold tracking-[0.14em] text-[15px] sm:text-lg text-[#f4f5f7] whitespace-nowrap shrink-0">
          EC<span className="text-[#ef4444]">O</span> SRAIN
        </span>
      );
    }
    if (upper === 'SRAIN ECHO') {
      return (
        <span className="font-extrabold tracking-[0.14em] text-[15px] sm:text-lg text-[#f4f5f7] whitespace-nowrap shrink-0">
          SRAIN ECH<span className="text-[#ef4444]">O</span>
        </span>
      );
    }
    return (
      <span className="font-extrabold tracking-[0.12em] text-[15px] sm:text-lg text-[#f4f5f7] whitespace-nowrap shrink-0">
        {clean}
      </span>
    );
  };

  const screenTitleMap: Record<Exclude<AppScreen, 'studio'>, string> = {
    recordings: t.menuRecordings,
    settings: t.menuSettings,
    plans: t.menuPlans,
    about: t.menuAbout,
  };

  const handleSelectNav = (target: AppScreen) => {
    setMenuOpen(false);
    onNavigate(target);
  };

  return (
    <>
      <header dir="ltr" className="sticky top-0 z-40 bg-[#181a1e]/92 backdrop-blur-md border-b border-white/[0.08]">
        {screen === 'studio' ? (
          <div className="max-w-6xl mx-auto h-16 px-2.5 sm:px-6 flex items-center justify-between gap-1.5 sm:gap-2">
            {/* Left cluster: Gmail / Admin pill + Pause/Resume (Hold) Recording icon */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 min-w-0 relative" ref={adminPopRef}>
              <button
                id="btn-header-account"
                type="button"
                onClick={
                  isAdmin
                    ? () => (onToggleAdminPopover ? onToggleAdminPopover() : onOpenAdmin())
                    : onOpenAuth
                }
                aria-expanded={isAdmin ? adminPopoverOpen : undefined}
                className={`inline-flex items-center gap-1.5 sm:gap-2 pl-1 pr-2.5 sm:pl-1.5 sm:pr-3 py-1 min-h-[38px] sm:min-h-[40px] rounded-full border text-[11px] sm:text-xs font-semibold transition-colors max-w-[114px] sm:max-w-[196px] shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                  isAdmin
                    ? 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/50 text-amber-200'
                    : isGmailSignedIn
                      ? 'bg-emerald-500/10 hover:bg-emerald-500/20 border-emerald-400/35 text-[#f4f5f7]'
                      : 'bg-white/[0.08] hover:bg-white/[0.14] border-white/[0.08] text-[#f4f5f7]'
                }`}
                aria-label={
                  isAdmin
                    ? 'Admin Login active'
                    : isGmailSignedIn
                      ? `Gmail signed in: ${sessionUser?.gmail}`
                      : 'Account and Gmail sign in'
                }
              >
                {renderAccountAvatar('w-7 h-7')}
                <span className="truncate">{shortName}</span>
              </button>

              {isAdmin && adminPopoverOpen && (
                <div
                  role="dialog"
                  aria-label="Admin Login Status"
                  className="absolute left-0 top-[48px] w-60 rounded-2xl bg-[#1f2227]/98 backdrop-blur-xl border border-amber-400/55 shadow-[0_18px_42px_rgba(0,0,0,0.68)] p-3 z-50"
                >
                  <div
                    aria-hidden="true"
                    className="w-3 h-3 bg-[#1f2227] border-l border-t border-amber-400/55 rotate-45 absolute -top-[7px] left-5"
                  />
                  <div className="flex items-center gap-2 pb-2.5 border-b border-white/[0.09]">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.9)] shrink-0" />
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#facc15] leading-tight">
                        Admin Login
                      </div>
                      <div className="text-[10px] text-amber-100/75 leading-tight mt-0.5">
                        Owner Access · 100% Unlocked
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 pt-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        onCloseAdminPopover?.();
                        onOpenAdmin();
                      }}
                      className="min-h-[34px] px-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#191303] text-[11px] font-extrabold inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      <Shield className="w-3 h-3 shrink-0" />
                      <span>Panel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCloseAdminPopover?.();
                        onLockAdmin?.();
                      }}
                      className="min-h-[34px] px-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-500/35 text-red-100 text-[11px] font-bold inline-flex items-center justify-center gap-1 transition-colors"
                    >
                      <Lock className="w-3 h-3 shrink-0" />
                      <span>Lock</span>
                    </button>
                  </div>
                </div>
              )}

              {onTogglePauseRecord && (
                <button
                  id="btn-header-pause"
                  type="button"
                  disabled={!isRecording}
                  onClick={onTogglePauseRecord}
                  aria-pressed={isPaused}
                  aria-label={isPaused ? t.resumeRecLabel : t.pauseRecLabel}
                  title={isPaused ? t.resumeRecLabel : t.pauseRecLabel}
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full border flex items-center justify-center shrink-0 transition-all active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40 ${
                    !isRecording
                      ? 'bg-white/[0.05] border-white/[0.09] text-[#6b7280] opacity-60 cursor-not-allowed'
                      : isPaused
                        ? 'bg-emerald-500/25 hover:bg-emerald-500/35 border-emerald-400/85 text-emerald-300 animate-pulse shadow-[0_0_14px_rgba(16,185,129,0.5)]'
                        : 'bg-amber-500/20 hover:bg-amber-500/30 border-amber-400/75 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.38)]'
                  }`}
                >
                  {isPaused ? (
                    <Play className="w-4 h-4 fill-current ml-0.5" />
                  ) : (
                    <Pause className={`w-4 h-4 ${isRecording ? 'fill-current opacity-90' : ''}`} />
                  )}
                </button>
              )}
            </div>

            {/* Center: Brand + Clean Status Pill (no preset counts) */}
            <button
              type="button"
              onClick={() => onNavigate('plans')}
              className="flex flex-col items-center justify-center min-w-0 focus:outline-none group"
              aria-label="ECHO SRAIN plans"
            >
              {renderBrandTitle()}
              {tierLabel && (
                <span
                  className="mt-0.5 px-2.5 py-[1px] rounded-full text-[9px] font-extrabold tracking-[0.14em] whitespace-nowrap"
                  style={{
                    backgroundColor:
                      isAdmin || tier === 'pro'
                        ? 'rgba(250, 204, 21, 0.16)'
                        : 'rgba(75, 180, 192, 0.18)',
                    color: isAdmin || tier === 'pro' ? '#facc15' : accent,
                  }}
                >
                  {tierLabel}
                </span>
              )}
            </button>

            {/* Right: 3-Dot Vertical Menu + Desktop Admin quick badge */}
            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 relative" ref={menuRef}>
              {isAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[38px] rounded-full text-xs font-semibold text-amber-200 bg-amber-500/15 hover:bg-amber-500/25 transition-colors whitespace-nowrap shrink-0"
                  aria-label="Open Admin Control Panel"
                >
                  <Shield className="w-3.5 h-3.5" />
                  <span>{t.adminShort}</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-white/[0.06] hover:bg-white/[0.14] flex items-center justify-center text-[#f4f5f7] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                aria-label="Open studio menu"
                aria-expanded={menuOpen}
                aria-haspopup="menu"
              >
                <MoreVertical className="w-5 h-5" />
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  dir={textDir}
                  className="absolute right-0 top-12 w-64 rounded-2xl bg-[#222426] border border-white/[0.12] shadow-2xl overflow-hidden py-1.5 z-50"
                >
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelectNav('recordings')}
                    className="w-full px-3.5 py-2.5 my-0.5 text-start text-sm font-bold text-[#f4f5f7] hover:bg-white/[0.12] flex items-center justify-between gap-2 transition-colors border-y"
                    style={{
                      backgroundColor: recordingCount > 0 ? `${accent}1a` : 'rgba(255,255,255,0.04)',
                      borderColor: recordingCount > 0 ? `${accent}44` : 'rgba(255,255,255,0.08)',
                    }}
                  >
                    <span className="inline-flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-sm"
                        style={{
                          backgroundColor: recordingCount > 0 ? `${accent}2e` : 'rgba(255,255,255,0.08)',
                          color: accent,
                        }}
                      >
                        <FolderHeart className="w-4 h-4 stroke-[2.2]" />
                      </span>
                      <span className="min-w-0 leading-tight">
                        <span className="block truncate text-[13px] font-extrabold text-[#f4f5f7]">
                          {t.menuRecordings}
                        </span>
                        <span
                          className="block text-[10px] font-bold tracking-wide"
                          style={{ color: accent }}
                        >
                          {t.savedTag}
                          {recordingCount > 0 ? ` · ${recordingCount}` : ''}
                        </span>
                      </span>
                    </span>
                    <span
                      className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-extrabold font-mono-tabular shrink-0 shadow-sm"
                      style={
                        recordingCount > 0
                          ? { backgroundColor: accent, color: '#08121a' }
                          : { backgroundColor: 'rgba(255,255,255,0.12)', color: '#f4f5f7' }
                      }
                    >
                      {recordingCount > 0 && (
                        <span className="w-1.5 h-1.5 rounded-full bg-[#08121a]/70 animate-pulse" aria-hidden="true" />
                      )}
                      {recordingCount}
                    </span>
                  </button>
                  {uploadEnabled && onImportClick && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onImportClick();
                      }}
                      className="w-full px-4 py-2.5 my-0.5 text-start text-sm font-bold text-white bg-white/[0.06] hover:bg-white/[0.13] border-y border-white/[0.1] flex items-center gap-2.5 transition-colors"
                    >
                      <span className="w-6 h-6 rounded-full bg-white text-[#0f172a] flex items-center justify-center shrink-0 shadow-sm">
                        <Upload className="w-3.5 h-3.5 stroke-[2.5]" />
                      </span>
                      <span className="truncate">{extraCopy.uploadMenuLabel}</span>
                    </button>
                  )}
                  {onOpenCloud && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenCloud();
                      }}
                      className="w-full px-4 py-2.5 text-start text-sm font-semibold text-[#f4f5f7] hover:bg-white/[0.08] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <Cloud className="w-4 h-4 shrink-0" style={{ color: accent }} />
                        <span className="truncate">Google Drive &amp; Gmail</span>
                      </span>
                      {cloudConnected && (
                        <span
                          aria-label="Connected"
                          className="w-2 h-2 rounded-full bg-emerald-400 shrink-0"
                        />
                      )}
                    </button>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenPresets();
                    }}
                    className="w-full px-4 py-3 text-start text-sm font-medium text-[#f4f5f7] hover:bg-white/[0.07]"
                  >
                    {t.menuPresets}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelectNav('settings')}
                    className="w-full px-4 py-3 text-start text-sm font-medium text-[#f4f5f7] hover:bg-white/[0.07]"
                  >
                    {t.menuSettings}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelectNav('plans')}
                    className="w-full px-4 py-3 text-start text-sm font-medium text-[#f4f5f7] hover:bg-white/[0.07]"
                  >
                    {t.menuPlans}
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleSelectNav('about')}
                    className="w-full px-4 py-3 text-start text-sm font-medium text-[#f4f5f7] hover:bg-white/[0.07]"
                  >
                    {t.menuAbout}
                  </button>
                  {onOpenChat && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenChat();
                      }}
                      className="w-full px-4 py-2.5 text-start text-sm font-semibold text-[#f4f5f7] hover:bg-white/[0.08] flex items-center justify-between gap-2"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <MessageSquareText className="w-4 h-4 shrink-0" style={{ color: accent }} />
                        <span className="truncate">{aboutCopy.menuChatLabel}</span>
                      </span>
                      {feedbackCount > 0 && (
                        <span
                          className="px-2 py-0.5 rounded-full text-[10px] font-extrabold font-mono-tabular shrink-0"
                          style={{ backgroundColor: `${accent}24`, color: accent }}
                        >
                          {feedbackCount}
                        </span>
                      )}
                    </button>
                  )}
                  {onOpenWelcome && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onOpenWelcome();
                      }}
                      className="w-full px-4 py-2.5 text-start text-sm font-semibold text-[#f4f5f7] hover:bg-white/[0.08] flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full flex items-center justify-center shrink-0 animate-pulse shadow-[0_0_10px_rgba(168,85,247,0.45)]"
                          style={{
                            background: 'linear-gradient(135deg, #22d3ee 0%, #8b5cf6 55%, #ec4899 100%)',
                          }}
                        >
                          <Sparkles className="w-3.5 h-3.5 text-white" />
                        </span>
                        <span className="truncate">{t.menuWelcome}</span>
                      </span>
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0 opacity-75" />
                    </button>
                  )}
                  {onInstallApp && (
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onInstallApp();
                      }}
                      className="w-full px-4 py-2.5 text-start text-sm font-bold flex items-center justify-between gap-2 transition-colors border-y border-white/[0.1] my-1 srain-install-menu-glow"
                      style={{ color: accent }}
                    >
                      <span className="inline-flex items-center gap-2.5 min-w-0">
                        <span
                          className="relative w-7 h-7 rounded-full flex items-center justify-center shrink-0 srain-install-icon-pulse"
                          style={{
                            background: 'linear-gradient(135deg, rgba(34,211,238,0.32), rgba(139,92,246,0.32))',
                            color: '#f4f5f7',
                          }}
                        >
                          <Download className="w-3.5 h-3.5 shrink-0 text-[#f4f5f7]" />
                          <Sparkles
                            className="w-2.5 h-2.5 text-amber-300 absolute -top-0.5 -right-0.5"
                            aria-hidden="true"
                          />
                        </span>
                        <span
                          key={installTick}
                          className="truncate text-[#f4f5f7] srain-ai-word-pop"
                        >
                          {pwaCopy.installTickerWords[installTick % pwaCopy.installTickerWords.length]}
                        </span>
                      </span>
                      <span
                        className="px-2 py-0.5 rounded-full text-[9px] font-extrabold tracking-wider text-[#08121a] shrink-0 shadow"
                        style={{ backgroundColor: accent }}
                      >
                        {isAppInstalled ? pwaCopy.appsBadge : pwaCopy.installBadge}
                      </span>
                    </button>
                  )}
                  <div className="my-1 border-t border-white/[0.09]" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      onOpenAdmin();
                    }}
                    className="w-full px-4 py-3 text-start text-sm font-bold text-[#facc15] hover:bg-amber-400/10"
                  >
                    {t.menuAdmin}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="max-w-5xl mx-auto h-14 px-3 sm:px-6 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => onNavigate('studio')}
              className="inline-flex items-center gap-1.5 py-2 pr-3 min-h-[42px] text-base font-bold text-[#f4f5f7] hover:opacity-85 transition-opacity focus:outline-none"
              aria-label="Back to Studio"
            >
              <ChevronLeft className="w-5 h-5" />
              <span>{screenTitleMap[screen]}</span>
            </button>

            <div className="flex items-center gap-2">
              {screen === 'settings' && onResetSettings && (
                <button
                  type="button"
                  onClick={onResetSettings}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[38px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-[#f4f5f7]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t.reset}</span>
                </button>
              )}
              <button
                type="button"
                onClick={isAdmin ? onOpenAdmin : onOpenAuth}
                className="w-9 h-9 rounded-full flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-white/40"
                aria-label={isAdmin ? 'Admin active' : isGmailSignedIn ? 'Gmail account' : 'Open account'}
              >
                {renderAccountAvatar('w-9 h-9')}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Optional Admin Announcement Banner */}
      {branding.bannerEnabled && branding.banner.trim() !== '' && (
        <div
          className="px-4 py-2 text-xs text-center font-medium border-b border-white/[0.08]"
          style={{
            backgroundColor: `${accent}1a`,
            color: '#e5f8fa',
          }}
        >
          {branding.banner.trim()}
        </div>
      )}
    </>
  );
};
