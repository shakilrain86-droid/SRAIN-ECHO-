import React, { useEffect, useRef, useState } from 'react';
import { Camera, ChevronRight, Cloud, LogOut, Shield, Trash2, X } from 'lucide-react';
import type {
  AppLanguage,
  SessionUser,
  UserRecord,
  UserTier,
} from '../types';
import { getTranslations } from '../utils/i18n';
import { type AccessPlan, formatPlanBadge } from '../utils/planAccess';
import { GoogleSignInButton } from './GoogleSignInButton';

interface AuthModalProps {
  open: boolean;
  sessionUser: SessionUser | null;
  tier: UserTier;
  unlockedCount: number;
  totalPresetCount: number;
  users: UserRecord[];
  lastGmail: string;
  accent: string;
  language: AppLanguage;
  onClose: () => void;
  onSignOut: () => void;
  onConnectGmail: (email: string, name?: string, provider?: string) => void;
  onLogin: (identifier: string, password: string) => boolean;
  onRegister: (payload: {
    name: string;
    gmail: string;
    mobile: string;
    username: string;
    password: string;
  }) => boolean;
  onConsumeOtpReset: (gmail: string, newPassword: string) => boolean;
  onUpdatePhoto?: (photoUrl: string | undefined) => void;
  activePlan?: AccessPlan;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
  onGoogleSignIn?: () => Promise<void>;
  isGoogleSigningIn?: boolean;
  onOpenCloud?: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  sessionUser,
  tier,
  unlockedCount,
  totalPresetCount,
  users,
  lastGmail,
  accent,
  language,
  onClose,
  onSignOut,
  onConnectGmail,
  onLogin,
  onRegister,
  onConsumeOtpReset,
  onUpdatePhoto,
  activePlan,
  isAdmin = false,
  onOpenAdmin,
  onGoogleSignIn,
  isGoogleSigningIn = false,
  onOpenCloud,
  onNotify,
}) => {
  const t = getTranslations(language);
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<'login' | 'register' | 'otp'>('login');
  const [loginIdent, setLoginIdent] = useState('');
  const [loginPass, setLoginPass] = useState('');
  const [quickGmail, setQuickGmail] = useState(lastGmail || '');

  const [regName, setRegName] = useState('');
  const [regGmail, setRegGmail] = useState('');
  const [regMobile, setRegMobile] = useState('');
  const [regUser, setRegUser] = useState('');
  const [regPass, setRegPass] = useState('');

  const [otpIdent, setOtpIdent] = useState('');
  const [otpCodeInput, setOtpCodeInput] = useState('');
  const [otpNewPass, setOtpNewPass] = useState('');
  const [pendingOtp, setPendingOtp] = useState<{ gmail: string; code: string } | null>(null);

  useEffect(() => {
    setQuickGmail(lastGmail || '');
  }, [lastGmail]);

  useEffect(() => {
    setLoginPass('');
    setRegPass('');
    setOtpCodeInput('');
    setOtpNewPass('');
    setPendingOtp(null);
  }, [sessionUser?.gmail]);

  if (!open) return null;

  const matchedOtpUser = users.find((u) => {
    const q = otpIdent.trim().toLowerCase();
    if (!q) return false;
    return (
      (u.gmail || '').toLowerCase() === q ||
      (u.username || '').toLowerCase() === q ||
      (u.mobile || '').toLowerCase() === q
    );
  });
  const otpRemaining = Math.max(0, 2 - (matchedOtpUser?.otpResets || 0));

  const rememberedGmails = users.filter((u) => (u.gmail || '').includes('@')).slice(0, 4);
  const autoGmail = lastGmail || rememberedGmails[0]?.gmail || '';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md max-h-[88vh] overflow-y-auto rounded-3xl bg-[#202224] border border-white/[0.12] p-5 sm:p-6 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <h2 id="auth-modal-title" className="text-base sm:text-lg font-extrabold text-[#f4f5f7] whitespace-nowrap">
            {t.accountTitle}
          </h2>
          <div className="flex items-center gap-1.5 shrink-0">
            {onOpenAdmin && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 min-h-[34px] rounded-xl bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/45 text-[11px] font-extrabold text-[#facc15] transition-colors"
                aria-label="Open Admin Login"
              >
                <Shield className="w-3.5 h-3.5 shrink-0" />
                <span>Admin</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 min-h-[38px] min-w-[38px] rounded-lg hover:bg-white/[0.08] text-[#a1a7b3] hover:text-[#f4f5f7] flex items-center justify-center"
              aria-label="Close account modal"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Profile Card */}
        <div className="rounded-2xl bg-[#181c1d] border border-white/[0.08] p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center text-lg font-extrabold text-[#101316] shrink-0 overflow-hidden"
                style={{ backgroundColor: accent }}
              >
                {sessionUser?.photoUrl ? (
                  <img
                    src={sessionUser.photoUrl}
                    alt={sessionUser.name || sessionUser.gmail}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (sessionUser?.name || sessionUser?.gmail || 'G').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-[#f4f5f7] truncate">
                  {sessionUser ? sessionUser.name : t.guestStudioUser}
                </div>
                <div className="text-xs text-[#a1a7b3] truncate" dir="ltr">
                  {sessionUser ? sessionUser.gmail : t.signInUnlockMsg}
                </div>
                <div className="mt-1.5 flex items-center gap-1.5 flex-wrap">
                  {sessionUser && (
                    <span className="px-2 py-0.5 rounded-full bg-white/[0.1] text-[10px] font-bold text-[#e2e8f0] uppercase">
                      {sessionUser.provider}
                    </span>
                  )}
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-bold font-mono-tabular uppercase"
                    style={{ backgroundColor: `${accent}25`, color: accent }}
                  >
                    {formatPlanBadge(activePlan ?? (tier === 'pro' ? '1m' : tier), false)} ({unlockedCount}/{totalPresetCount})
                  </span>
                </div>
              </div>
            </div>

            {sessionUser && (
              <button
                type="button"
                onClick={onSignOut}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-red-950/70 border border-red-500/25 hover:bg-red-950 text-red-200 text-xs font-bold shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{t.signOut}</span>
              </button>
            )}
          </div>

          {sessionUser && onUpdatePhoto && (
            <div className="flex items-center gap-2 pt-2 border-t border-white/[0.06]">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = '';
                  if (!file) return;
                  if (file.size > 600_000) {
                    onNotify('Please pick an image smaller than 600 KB', 'warn');
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => {
                    if (typeof reader.result === 'string') {
                      onUpdatePhoto(reader.result);
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-[11px] font-semibold text-[#f4f5f7]"
              >
                <Camera className="w-3.5 h-3.5" style={{ color: accent }} />
                <span>{sessionUser.photoUrl ? 'Change Profile Photo' : 'Set Profile Photo'}</span>
              </button>
              {sessionUser.photoUrl && (
                <button
                  type="button"
                  onClick={() => onUpdatePhoto(undefined)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/[0.06] hover:bg-red-500/20 text-[11px] font-semibold text-[#a1a7b3] hover:text-red-200"
                  aria-label="Remove profile photo"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[#16181a] text-xs font-bold">
          {(['login', 'register', 'otp'] as const).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[40px] rounded-xl transition-colors ${
                tab === key ? 'text-[#101316]' : 'text-[#a1a7b3] hover:text-[#f4f5f7]'
              }`}
              style={tab === key ? { backgroundColor: accent } : undefined}
            >
              {key === 'login' ? t.tabLogin : key === 'register' ? t.tabCreate : t.tabOtp}
            </button>
          ))}
        </div>

        {tab === 'login' && (
          <div className="space-y-3">
            {onGoogleSignIn && (
              <GoogleSignInButton
                onClick={() => void onGoogleSignIn()}
                disabled={isGoogleSigningIn}
                label={isGoogleSigningIn ? 'Signing in...' : 'Sign in with Google'}
              />
            )}

            {onOpenCloud && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenCloud();
                }}
                className="w-full min-h-[40px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-bold text-[#f4f5f7] inline-flex items-center justify-center gap-2"
              >
                <Cloud className="w-4 h-4" style={{ color: accent }} />
                <span>Open Google Drive &amp; Gmail Hub</span>
              </button>
            )}

            {autoGmail && (
              <button
                type="button"
                dir="ltr"
                onClick={() => onConnectGmail(autoGmail, '', 'gmail')}
                className="w-full min-h-[46px] rounded-2xl bg-white hover:bg-neutral-100 text-[#111315] text-xs sm:text-sm font-extrabold px-4 flex items-center justify-center gap-2 transition-colors"
              >
                <span className="font-extrabold text-[#4285f4]">G</span>
                <span className="truncate">{t.autoConnect} {autoGmail}</span>
              </button>
            )}

            {rememberedGmails.length > 0 && (
              <div className="rounded-2xl bg-[#16181a] border border-white/[0.07] p-3.5 space-y-2">
                <div className="text-[10px] font-bold tracking-[0.08em] uppercase text-[#a1a7b3]">
                  {t.rememberedGmails}
                </div>
                {rememberedGmails.map((u, idx) => (
                  <button
                    key={u.gmail}
                    type="button"
                    onClick={() => onConnectGmail(u.gmail, u.name, 'gmail')}
                    className="w-full px-3 py-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] flex items-center justify-between text-start gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-[#f4f5f7] truncate">
                        {u.name} {idx === 0 && <span className="text-[#facc15]">(LAST)</span>}
                      </div>
                      <div className="text-[11px] text-[#a1a7b3] truncate" dir="ltr">{u.gmail}</div>
                    </div>
                    <span className="text-xs font-bold shrink-0" style={{ color: accent }}>
                      {t.connectBtn}
                    </span>
                  </button>
                ))}
              </div>
            )}

            <div className="space-y-2.5">
              <input
                type="text"
                value={loginIdent}
                onChange={(e) => setLoginIdent(e.target.value)}
                placeholder={t.placeholderGmailOrUser}
                className="w-full min-h-[44px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3.5 text-xs text-[#f4f5f7]"
              />
              <input
                type="password"
                value={loginPass}
                onChange={(e) => setLoginPass(e.target.value)}
                placeholder={t.placeholderPassword}
                className="w-full min-h-[44px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3.5 text-xs text-[#f4f5f7]"
              />
              <button
                type="button"
                onClick={() => {
                  const ok = onLogin(loginIdent, loginPass);
                  if (ok) {
                    setLoginPass('');
                    onClose();
                  }
                }}
                className="w-full min-h-[44px] rounded-xl text-xs font-extrabold text-[#101316]"
                style={{ backgroundColor: accent }}
              >
                {t.signIn}
              </button>
            </div>

            <div className="pt-2 border-t border-white/[0.08] flex gap-2">
              <input
                type="email"
                dir="ltr"
                value={quickGmail}
                onChange={(e) => setQuickGmail(e.target.value)}
                placeholder={t.placeholderGmail}
                className="flex-1 min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
              />
              <button
                type="button"
                onClick={() => onConnectGmail(quickGmail, '', 'gmail')}
                className="px-4 min-h-[42px] rounded-xl bg-white/[0.1] hover:bg-white/[0.16] text-xs font-bold text-[#f4f5f7] whitespace-nowrap shrink-0"
              >
                {t.goBtn}
              </button>
            </div>
          </div>
        )}

        {tab === 'register' && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={regName}
              onChange={(e) => setRegName(e.target.value)}
              placeholder={t.placeholderFullName}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <input
              type="email"
              dir="ltr"
              value={regGmail}
              onChange={(e) => setRegGmail(e.target.value)}
              placeholder={t.placeholderGmail}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <input
              type="tel"
              dir="ltr"
              value={regMobile}
              onChange={(e) => setRegMobile(e.target.value)}
              placeholder={t.placeholderMobile}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <input
              type="text"
              dir="ltr"
              value={regUser}
              onChange={(e) => setRegUser(e.target.value)}
              placeholder={t.placeholderUsername}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <input
              type="password"
              value={regPass}
              onChange={(e) => setRegPass(e.target.value)}
              placeholder={t.placeholderNewPass}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <button
              type="button"
              onClick={() => {
                const ok = onRegister({
                  name: regName,
                  gmail: regGmail,
                  mobile: regMobile,
                  username: regUser,
                  password: regPass,
                });
                if (ok) {
                  setRegPass('');
                  onClose();
                }
              }}
              className="w-full min-h-[44px] rounded-xl text-xs font-extrabold text-[#101316]"
              style={{ backgroundColor: accent }}
            >
              {t.createAccountBtn} (5/{totalPresetCount})
            </button>
          </div>
        )}

        {tab === 'otp' && (
          <div className="space-y-2.5">
            <input
              type="text"
              value={otpIdent}
              onChange={(e) => setOtpIdent(e.target.value)}
              placeholder={t.placeholderOtpUser}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <div className="text-xs text-[#facc15] font-mono-tabular">
              {t.otpRemaining} {otpRemaining} / 2
            </div>
            {pendingOtp && (
              <div className="rounded-xl bg-[#16181a] px-3 py-2 text-xs text-[#f4f5f7] font-mono-tabular" dir="ltr">
                OTP: <strong>{pendingOtp.code}</strong>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                if (!matchedOtpUser) {
                  onNotify('Account not found', 'err');
                  return;
                }
                if ((matchedOtpUser.otpResets || 0) >= 2) {
                  onNotify('OTP reset limit reached (2/2)', 'err');
                  return;
                }
                const code = String(Math.floor(100000 + Math.random() * 900000));
                setPendingOtp({ gmail: matchedOtpUser.gmail.toLowerCase(), code });
                onNotify(`Generated OTP for ${matchedOtpUser.gmail}`, 'ok');
              }}
              className="w-full min-h-[40px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-xs font-semibold text-[#f4f5f7]"
            >
              {t.generateOtp}
            </button>
            <input
              type="text"
              dir="ltr"
              value={otpCodeInput}
              onChange={(e) => setOtpCodeInput(e.target.value)}
              placeholder={t.placeholderOtpCode}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <input
              type="password"
              value={otpNewPass}
              onChange={(e) => setOtpNewPass(e.target.value)}
              placeholder={t.placeholderNewPass}
              className="w-full min-h-[42px] rounded-xl bg-[#16181a] border border-white/[0.12] px-3 text-xs text-[#f4f5f7]"
            />
            <button
              type="button"
              onClick={() => {
                if (!pendingOtp || otpCodeInput.trim() !== pendingOtp.code) {
                  onNotify('Invalid OTP code', 'err');
                  return;
                }
                if (otpNewPass.length < 4) {
                  onNotify('Password must be at least 4 characters', 'warn');
                  return;
                }
                const ok = onConsumeOtpReset(pendingOtp.gmail, otpNewPass);
                if (ok) {
                  setPendingOtp(null);
                  setOtpCodeInput('');
                  setOtpNewPass('');
                  setTab('login');
                }
              }}
              className="w-full min-h-[44px] rounded-xl bg-amber-400 text-[#101316] text-xs font-extrabold"
            >
              {t.verifyResetOtp}
            </button>
          </div>
        )}

        {/* Section 2: Dedicated Admin Control Panel Login with Admin Logo */}
        {onOpenAdmin && (
          <div className="pt-3 border-t border-white/[0.1] space-y-2">
            <div className="text-[10px] font-extrabold uppercase tracking-[0.1em] text-[#facc15]/90 px-1">
              Owner / Admin Access
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAdmin();
              }}
              className="w-full rounded-2xl bg-gradient-to-r from-amber-500/15 via-[#181a1f] to-amber-400/10 hover:from-amber-500/25 hover:to-amber-400/20 border border-amber-400/45 p-3.5 flex items-center justify-between gap-3 text-start transition-all active:scale-[0.99]"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-300 to-amber-500 text-[#1c1402] flex items-center justify-center shrink-0 shadow ring-1 ring-amber-200/70">
                  <Shield className="w-5 h-5 stroke-[2.4]" />
                </span>
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-[#facc15] leading-tight">
                    {isAdmin ? 'Admin Control Panel' : 'Admin Login'}
                  </div>
                  <div className="text-[11px] text-amber-100/75 truncate mt-0.5">
                    {isAdmin
                      ? 'Owner Active · Tap to open panel'
                      : 'Manage users, plans, backups & settings'}
                  </div>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-[#facc15] shrink-0" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
