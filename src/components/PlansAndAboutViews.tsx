import React from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Copy,
  Crown,
  Download,
  Globe,
  Mail,
  MessageCircle,
  MessageSquareText,
  Mic,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sliders,
  Sparkles,
  Upload,
} from 'lucide-react';
import type { AppLanguage, GrantRecord, UserRecord } from '../types';
import { ALL_PRESETS, CREATOR_INFO } from '../data/presets';
import { getAboutCopy, getExtraUiCopy } from '../utils/aboutCopy';
import { getTranslations } from '../utils/i18n';
import { PLAN_PROGRESS_LIST } from '../utils/planAccess';
import { APP_VERSION } from '../utils/pwaHelpers';

interface PlansViewProps {
  language: AppLanguage;
  accent: string;
}

export const PlansView: React.FC<PlansViewProps> = ({ language, accent }) => {
  const t = getTranslations(language);
  const about = getAboutCopy(language);
  const extra = getExtraUiCopy(language);
  const total = ALL_PRESETS.length;

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-16 space-y-4">
      {/* Guest */}
      <article className="bg-[#202224] border border-white/[0.09] rounded-2xl p-5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#f4f5f7]">{t.guestPlanTitle}</h2>
          <span className="px-3 py-1 rounded-full bg-white/[0.08] text-xs font-bold text-[#d1d5db] font-mono-tabular whitespace-nowrap">
            2/{total} {t.unlockedLabel}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#a1a7b3] leading-relaxed">{t.guestPlanDesc}</p>
      </article>

      {/* Free Gmail */}
      <article
        className="bg-[#202224] rounded-2xl p-5 space-y-2.5 border"
        style={{ borderColor: `${accent}66` }}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-extrabold" style={{ color: accent }}>
            {t.freePlanTitle}
          </h2>
          <span
            className="px-3 py-1 rounded-full text-xs font-bold font-mono-tabular whitespace-nowrap"
            style={{ backgroundColor: `${accent}22`, color: accent }}
          >
            5/{total} {t.unlockedLabel}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#a1a7b3] leading-relaxed">{t.freePlanDesc}</p>
      </article>

      {/* Pro Subscriber */}
      <article className="bg-[#202224] border border-amber-400/50 rounded-2xl p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-base font-extrabold text-[#facc15]">{t.proPlanTitle}</h2>
          <span className="px-3 py-1 rounded-full bg-amber-400/15 text-xs font-bold text-[#facc15] font-mono-tabular whitespace-nowrap shrink-0">
            {total}/{total} {t.unlockedLabel}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-[#b4bac4] leading-relaxed">{t.proPlanDesc}</p>
        <div className="text-xs font-bold text-[#e2e8f0]">{t.durationsLine}</div>
        <div className="grid grid-cols-3 gap-2 pt-1 text-xs font-bold">
          <a
            href={`${CREATOR_INFO.whatsappBase}?text=${encodeURIComponent('Hello Shakil Rain, I want to activate ECHO SRAIN Pro.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[42px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center"
          >
            {t.whatsappBtn}
          </a>
          <a
            href={CREATOR_INFO.phoneHref}
            className="min-h-[42px] rounded-xl text-[#101316] flex items-center justify-center"
            style={{ backgroundColor: accent }}
          >
            {t.callBtn}
          </a>
          <a
            href={`mailto:${CREATOR_INFO.email}?subject=${encodeURIComponent('ECHO SRAIN Pro Request')}`}
            className="min-h-[42px] rounded-xl bg-white/[0.1] hover:bg-white/[0.18] text-[#f4f5f7] flex items-center justify-center"
          >
            {t.emailBtn}
          </a>
        </div>
      </article>

      {/* Guest / Free Login / Pro Feature Comparison Matrix */}
      <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-4 sm:p-5 space-y-3">
        <h3 className="text-xs font-extrabold tracking-[0.06em] uppercase text-[#f4f5f7]">
          {about.plansCompareHeading}
        </h3>
        <div className="overflow-x-auto rounded-xl border border-white/[0.08]">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-[#16181a] text-[#d1d5db]">
                <th className="py-2.5 px-3 text-start font-bold">{about.plansFeatureCol}</th>
                <th className="py-2.5 px-2 text-center font-bold whitespace-nowrap">{about.plansGuestCol}</th>
                <th className="py-2.5 px-2 text-center font-bold whitespace-nowrap" style={{ color: accent }}>
                  {about.plansFreeCol}
                </th>
                <th className="py-2.5 px-2 text-center font-bold text-[#facc15] whitespace-nowrap">
                  {about.plansProCol}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.06]">
              {about.plansRows.map((row) => (
                <tr key={row.label} className="bg-[#1c1f22]/60">
                  <td className="py-2.5 px-3 font-medium text-[#e5e7eb] leading-snug">{row.label}</td>
                  <td className="py-2.5 px-2 text-center text-[#a1a7b3] whitespace-nowrap font-mono-tabular">
                    {row.guest}
                  </td>
                  <td className="py-2.5 px-2 text-center font-semibold whitespace-nowrap font-mono-tabular" style={{ color: accent }}>
                    {row.free}
                  </td>
                  <td className="py-2.5 px-2 text-center font-bold text-[#facc15] whitespace-nowrap font-mono-tabular">
                    {row.pro}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Progressive Feature Unlock Schedule */}
      <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-extrabold tracking-[0.06em] uppercase text-[#b4bac4]">
            {extra.planUnlockHeading}
          </h3>
          <span className="text-[11px] font-mono-tabular text-[#a1a7b3]">
            {total} {extra.totalEffectsSuffix}
          </span>
        </div>
        <div className="space-y-2.5">
          {PLAN_PROGRESS_LIST.map((item) => (
            <div key={item.plan} className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-[#f4f5f7]">
                  {extra.planLabels[item.plan] || item.label}
                </span>
                <span
                  className="font-mono-tabular font-extrabold"
                  style={{ color: item.plan === 'lifetime' ? '#facc15' : accent }}
                >
                  {item.unlockedCount}/{total} · {item.percentage}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/[0.08] overflow-hidden">
                <div
                  className="h-full rounded-full transition-all"
                  style={{
                    width: `${item.percentage}%`,
                    backgroundColor: item.plan === 'lifetime' ? '#facc15' : accent,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

interface AboutViewProps {
  language: AppLanguage;
  accent: string;
  users: UserRecord[];
  grants: Record<string, GrantRecord>;
  recordingsCount: number;
  feedbackCount?: number;
  onCopy: (text: string, label: string) => void;
  onOpenAdmin: () => void;
  onOpenPlans?: () => void;
  onOpenChat?: () => void;
}

const FEATURE_ICONS = [Sparkles, Sliders, Activity, Download, Upload, Globe];

export const AboutView: React.FC<AboutViewProps> = ({
  language,
  accent,
  users,
  grants,
  recordingsCount,
  feedbackCount = 0,
  onCopy,
  onOpenAdmin,
  onOpenPlans,
  onOpenChat,
}) => {
  const t = getTranslations(language);
  const about = getAboutCopy(language);
  const totalUsers = users.length;
  const gmailCount = users.filter((u) => (u.gmail || '').includes('@')).length;
  const proCount = users.filter((u) => {
    const key = (u.gmail || '').toLowerCase();
    const plan = grants[key]?.plan || u.plan || 'free';
    return plan !== 'free';
  }).length;
  const lifetimeCount = users.filter((u) => {
    const key = (u.gmail || '').toLowerCase();
    const plan = grants[key]?.plan || u.plan || 'free';
    return plan === 'lifetime';
  }).length;
  const freeCount = Math.max(0, totalUsers - proCount);
  const otpUsed = users.reduce((sum, u) => sum + (u.otpResets || 0), 0);

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-16 space-y-4">
      {/* Creator & Support Card */}
      <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-5 sm:p-6 space-y-4">
        <div>
          <div className="text-[11px] font-bold tracking-[0.09em] uppercase" style={{ color: accent }}>
            {t.creatorSupport}
          </div>
          <h2 className="text-2xl font-extrabold text-[#f4f5f7] mt-1">
            {CREATOR_INFO.name}
          </h2>
          <p className="text-sm text-[#b4bac4] mt-2">
            {t.phoneLabel}{' '}
            <span className="font-bold text-[#f4f5f7] font-mono-tabular" dir="ltr">
              {CREATOR_INFO.phoneDisplay}
            </span>
          </p>
          <p className="text-sm text-[#b4bac4] mt-1">
            Gmail:{' '}
            <span className="font-bold text-[#f4f5f7] break-all" dir="ltr">
              {CREATOR_INFO.email}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-bold">
          <a
            href={`${CREATOR_INFO.whatsappBase}?text=${encodeURIComponent('Hello Shakil Rain, I need ECHO SRAIN support.')}`}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white inline-flex items-center justify-center gap-1.5"
          >
            <MessageCircle className="w-4 h-4" />
            <span>{t.whatsappBtn}</span>
          </a>
          <a
            href={CREATOR_INFO.phoneHref}
            className="min-h-[44px] rounded-xl bg-white/[0.1] hover:bg-white/[0.16] text-[#f4f5f7] inline-flex items-center justify-center gap-1.5"
          >
            <Phone className="w-4 h-4" />
            <span>{t.callBtn}</span>
          </a>
          <a
            href={`mailto:${CREATOR_INFO.email}?subject=${encodeURIComponent('ECHO SRAIN Support')}`}
            className="min-h-[44px] rounded-xl text-[#101316] inline-flex items-center justify-center gap-1.5"
            style={{ backgroundColor: accent }}
          >
            <Mail className="w-4 h-4" />
            <span>{t.emailBtn}</span>
          </a>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-bold">
          <button
            type="button"
            onClick={() => onCopy(CREATOR_INFO.phoneDisplay, t.toastPhoneCopied)}
            className="min-h-[42px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-[#f4f5f7] inline-flex items-center justify-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t.copyPhone}</span>
          </button>
          <button
            type="button"
            onClick={() => onCopy(CREATOR_INFO.email, t.toastEmailCopied)}
            className="min-h-[42px] rounded-xl bg-white/[0.08] hover:bg-white/[0.14] text-[#f4f5f7] inline-flex items-center justify-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{t.copyGmail}</span>
          </button>
        </div>
      </section>

      {/* About SRAIN ECHO Card (fully localized + bold/normal hierarchy) */}
      <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold tracking-[0.06em] uppercase" style={{ color: accent }}>
              {about.sectionAbout}
            </div>
            <h3 className="text-lg font-extrabold text-[#f4f5f7] mt-1 flex items-center gap-2">
              <Mic className="w-4 h-4 shrink-0" style={{ color: accent }} />
              <span>{about.headingAppRole}</span>
            </h3>
          </div>
          <span
            className="px-2.5 py-1 rounded-full text-[11px] font-bold font-mono-tabular whitespace-nowrap shrink-0"
            style={{ backgroundColor: `${accent}22`, color: accent }}
            dir="ltr"
          >
            v{APP_VERSION}
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[#c5cbd4] leading-relaxed">
          <strong className="font-extrabold text-[#f4f5f7]">{about.descriptionLead}</strong>{' '}
          <span className="font-normal text-[#b4bac4]">{about.descriptionBody}</span>
        </p>

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#16181a] border border-white/[0.06] p-3">
            <div className="text-[10px] uppercase tracking-[0.06em] text-[#8d96a3] font-semibold">
              {about.labelDeveloper}
            </div>
            <div className="text-sm font-extrabold text-[#f4f5f7] mt-0.5">{CREATOR_INFO.name}</div>
          </div>
          <div className="rounded-xl bg-[#16181a] border border-white/[0.06] p-3">
            <div className="text-[10px] uppercase tracking-[0.06em] text-[#8d96a3] font-semibold">
              {about.labelVersion}
            </div>
            <div className="text-sm font-extrabold text-[#f4f5f7] font-mono-tabular mt-0.5" dir="ltr">
              v{APP_VERSION}
            </div>
          </div>
          <div className="rounded-xl bg-[#16181a] border border-white/[0.06] p-3">
            <div className="text-[10px] uppercase tracking-[0.06em] text-[#8d96a3] font-semibold">
              {about.labelCreated}
            </div>
            <div className="text-sm font-extrabold text-[#f4f5f7] mt-0.5">{about.createdValue}</div>
          </div>
          <div className="rounded-xl bg-[#16181a] border border-white/[0.06] p-3">
            <div className="text-[10px] uppercase tracking-[0.06em] text-[#8d96a3] font-semibold">
              {about.labelEngine}
            </div>
            <div className="text-sm font-extrabold text-[#f4f5f7] mt-0.5">{about.engineValue}</div>
          </div>
        </div>
      </section>

      {/* Studio Features 6-item Grid */}
      <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-5 sm:p-6 space-y-3.5">
        <div className="flex items-center gap-2">
          <Award className="w-4 h-4 shrink-0" style={{ color: accent }} />
          <h3 className="text-xs font-extrabold tracking-[0.06em] uppercase text-[#e5e7eb]">
            {about.sectionFeatures}
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {about.features.map((feat, idx) => {
            const Icon = FEATURE_ICONS[idx % FEATURE_ICONS.length];
            return (
              <div
                key={feat.title}
                className="rounded-xl bg-[#16181a] border border-white/[0.06] p-3.5 flex items-start gap-3"
              >
                <span
                  className="w-8 h-8 rounded-lg shrink-0 flex items-center justify-center"
                  style={{ backgroundColor: `${accent}1f`, color: accent }}
                >
                  <Icon className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-[#f4f5f7] leading-snug">{feat.title}</div>
                  <p className="text-[11px] font-normal text-[#9ea6b2] mt-0.5 leading-relaxed">{feat.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Free vs Pro (Premium) Summary Card */}
      <section className="bg-[#202224] border border-amber-400/35 rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Crown className="w-4 h-4 text-[#facc15] shrink-0" />
            <h3 className="text-xs font-extrabold tracking-[0.06em] uppercase text-[#facc15]">
              {about.sectionFreeVsPro}
            </h3>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-amber-400/15 text-[11px] font-bold text-[#facc15] font-mono-tabular whitespace-nowrap shrink-0">
            {about.presetsBadge}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
          <div className="rounded-xl bg-[#16181a] border border-white/[0.07] p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-[#f4f5f7]">{about.guestFreeTitle}</span>
              <span className="text-[11px] font-mono-tabular font-bold shrink-0" style={{ color: accent }}>
                {about.guestFreeBadge}
              </span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-[#a1a7b3]">
              {about.guestFreeItems.map((line) => (
                <li key={line} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accent }} />
                  <span className="font-normal">{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl bg-[#1c1a14] border border-amber-400/35 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-extrabold text-[#facc15]">{about.proTitle}</span>
              <span className="text-[11px] font-mono-tabular font-bold text-[#facc15] shrink-0">
                {about.proBadge}
              </span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-[#d5cbb0]">
              {about.proItems.map((line) => (
                <li key={line} className="flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#facc15]" />
                  <span className="font-normal">{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {onOpenPlans && (
          <button
            type="button"
            onClick={onOpenPlans}
            className="w-full min-h-[44px] rounded-xl bg-amber-400 hover:bg-amber-300 text-[#181408] text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Crown className="w-4 h-4" />
            <span>{about.viewProPlansBtn}</span>
          </button>
        )}
      </section>

      {/* Studio Quality Standards Card */}
      <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-5 sm:p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 shrink-0 text-emerald-400" />
          <h3 className="text-xs font-extrabold tracking-[0.06em] uppercase text-[#e5e7eb]">
            {about.sectionQuality}
          </h3>
        </div>

        <div className="divide-y divide-white/[0.06] rounded-xl bg-[#16181a] border border-white/[0.06] overflow-hidden">
          {about.qualityItems.map((item, idx) => (
            <div key={item.title} className="px-3.5 py-2.5 flex items-start gap-2.5">
              {idx === about.qualityItems.length - 1 ? (
                <RotateCcw className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: accent }} />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-400" />
              )}
              <div className="min-w-0">
                <div className="text-xs font-extrabold text-[#f4f5f7]">{item.title}</div>
                <p className="text-[11px] font-normal text-[#9ea6b2] leading-relaxed">{item.detail}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Community Metrics 6-box Grid */}
      <section className="bg-[#202224] border border-white/[0.09] rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-extrabold tracking-[0.06em] uppercase text-[#b4bac4]">
            {t.communityMetrics}
          </h2>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="text-xs font-bold text-[#facc15] hover:underline"
          >
            {t.adminPanelLink}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3 text-center">
          {[
            { label: t.metricUsers, value: totalUsers, color: '#f4f5f7' },
            { label: t.metricGmail, value: gmailCount, color: accent },
            { label: t.metricPro, value: proCount, color: accent },
            { label: t.metricLifetime, value: lifetimeCount, color: '#facc15' },
            { label: t.metricFree, value: freeCount, color: '#f4f5f7' },
            { label: t.metricOtp, value: otpUsed, color: '#facc15' },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl bg-[#16181a] py-4 px-2">
              <div
                className="font-mono-tabular text-2xl font-extrabold"
                style={{ color: stat.color }}
              >
                {stat.value}
              </div>
              <div className="text-xs text-[#a1a7b3] mt-1">{stat.label}</div>
            </div>
          ))}
        </div>

        <div className="text-xs text-[#a1a7b3] text-center pt-1">
          {t.savedOnDevice}{' '}
          <strong className="text-[#f4f5f7] font-mono-tabular">{recordingsCount}</strong>
        </div>
      </section>

      {/* Footer Feedback, Star Review & Support Chat Launcher */}
      {onOpenChat && (
        <section
          className="bg-[#202224] rounded-2xl p-5 sm:p-6 space-y-3 border"
          style={{ borderColor: `${accent}44` }}
        >
          <div className="flex items-start gap-3">
            <span
              className="w-10 h-10 rounded-xl shrink-0 flex items-center justify-center"
              style={{ backgroundColor: `${accent}22`, color: accent }}
            >
              <MessageSquareText className="w-5 h-5" />
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-extrabold text-[#f4f5f7]">
                {about.footerChatTitle}
              </h3>
              <p className="text-xs font-normal text-[#a1a7b3] leading-relaxed mt-0.5">
                {about.footerChatDesc}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenChat}
            className="w-full min-h-[44px] rounded-xl text-xs sm:text-sm font-extrabold text-[#0b151a] inline-flex items-center justify-center gap-2 transition-opacity hover:opacity-90"
            style={{ backgroundColor: accent }}
          >
            <MessageSquareText className="w-4 h-4" />
            <span>{about.footerChatBtn}</span>
            {feedbackCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-black/20 text-[11px] font-mono-tabular">
                {feedbackCount}
              </span>
            )}
          </button>
        </section>
      )}

      <footer className="text-center text-[11px] text-[#8d96a3] pt-1">
        SRAIN ECHO v{APP_VERSION} &middot; Created by {CREATOR_INFO.name} &middot; Dec 2026
      </footer>
    </div>
  );
};
