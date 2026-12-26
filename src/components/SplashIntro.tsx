import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChevronDown, Globe, Sparkles } from 'lucide-react';
import type { AppLanguage } from '../types';
import { LANGUAGE_OPTIONS, getLanguageDir } from '../utils/i18n';
import {
  SPLASH_AUTO_CLOSE_MS,
  SPLASH_SLIDE_INTERVAL_MS,
  getPwaUiCopy,
  getSplashSlides,
} from '../utils/pwaHelpers';

interface SplashIntroProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onFinish: () => void;
}

const EQ_BARS = [
  { h: 20, delay: '0s' },
  { h: 36, delay: '0.18s' },
  { h: 28, delay: '0.32s' },
  { h: 46, delay: '0.12s' },
  { h: 34, delay: '0.45s' },
  { h: 52, delay: '0.05s' },
  { h: 30, delay: '0.26s' },
  { h: 44, delay: '0.38s' },
  { h: 24, delay: '0.14s' },
  { h: 38, delay: '0.52s' },
  { h: 22, delay: '0.28s' },
];

export const SplashIntro: React.FC<SplashIntroProps> = ({
  language,
  onChangeLanguage,
  onFinish,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [langOpen, setLangOpen] = useState(false);
  const [exiting, setExiting] = useState(false);
  const langMenuRef = useRef<HTMLDivElement | null>(null);
  const onFinishRef = useRef(onFinish);
  onFinishRef.current = onFinish;

  const slides = useMemo(() => getSplashSlides(language), [language]);
  const copy = useMemo(() => getPwaUiCopy(language), [language]);
  const textDir = getLanguageDir(language);
  const currentLangObj =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ?? LANGUAGE_OPTIONS[0];
  const slide = slides[slideIdx % slides.length];

  // Auto-close after 1 minute (NO visible numeric countdown clock)
  useEffect(() => {
    const closeTimer = window.setTimeout(() => {
      setExiting(true);
      window.setTimeout(() => onFinishRef.current(), 320);
    }, SPLASH_AUTO_CLOSE_MS);
    return () => window.clearTimeout(closeTimer);
  }, []);

  // Rotate colorful backdrop & headline phrases smoothly
  useEffect(() => {
    const cycleTimer = window.setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, SPLASH_SLIDE_INTERVAL_MS);
    return () => window.clearInterval(cycleTimer);
  }, [slides.length]);

  // Close language dropdown on outside click
  useEffect(() => {
    if (!langOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (langMenuRef.current && !langMenuRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLangOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, [langOpen]);

  const handleClose = () => {
    if (exiting) return;
    setExiting(true);
    window.setTimeout(() => onFinishRef.current(), 220);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="SRAIN ECHO Welcome"
      dir={textDir}
      className={`fixed inset-0 z-[80] flex flex-col justify-between overflow-hidden transition-opacity duration-300 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Dynamic Colorful Shifting Background */}
      <div
        aria-hidden="true"
        className="absolute inset-0 transition-[background] duration-[1800ms] ease-in-out"
        style={{ background: slide.gradient }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_25%,rgba(5,8,15,0.58)_100%)] pointer-events-none"
      />

      {/* Top Controls: Side Language Selector + Skip */}
      <div
        dir="ltr"
        className="relative z-20 flex items-center justify-between px-4 sm:px-6 pt-4 sm:pt-6"
      >
        {/* Language Dropdown Trigger */}
        <div className="relative" ref={langMenuRef}>
          <button
            type="button"
            onClick={() => setLangOpen((prev) => !prev)}
            aria-expanded={langOpen}
            aria-haspopup="listbox"
            aria-label="Select language"
            className="inline-flex items-center gap-2 px-3.5 min-h-[40px] rounded-full bg-white/[0.12] hover:bg-white/[0.2] backdrop-blur-md border border-white/[0.2] text-xs font-bold text-white shadow-lg transition-colors"
          >
            <Globe className="w-4 h-4 shrink-0" style={{ color: slide.accentColor }} />
            <span className="max-w-[116px] truncate">
              {currentLangObj.nativeLabel.split(' (')[0]}
            </span>
            <ChevronDown
              className={`w-3.5 h-3.5 transition-transform ${langOpen ? 'rotate-180' : ''}`}
            />
          </button>

          {langOpen && (
            <div
              role="listbox"
              aria-label="Languages"
              className="absolute left-0 top-12 w-56 rounded-2xl bg-[#141923]/95 backdrop-blur-xl border border-white/[0.18] shadow-2xl py-1.5 z-30 overflow-hidden"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const selected = opt.code === language;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChangeLanguage(opt.code);
                      setLangOpen(false);
                    }}
                    className={`w-full px-4 py-2.5 text-left text-xs font-semibold flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? 'bg-white/[0.14] text-white'
                        : 'text-[#cfd6e3] hover:bg-white/[0.08]'
                    }`}
                  >
                    <span>{opt.nativeLabel}</span>
                    {selected && (
                      <Check className="w-4 h-4 shrink-0" style={{ color: slide.accentColor }} />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Skip Button */}
        <button
          type="button"
          onClick={handleClose}
          className="inline-flex items-center gap-1.5 px-4 min-h-[40px] rounded-full bg-white/[0.12] hover:bg-white/[0.24] backdrop-blur-md border border-white/[0.22] text-xs font-extrabold text-white shadow-lg transition-colors"
        >
          <span>{copy.skip}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Center Stage: Pulsing Echo Rings + User's SRAIN ECHO Logo + Rotating Text + Live EQ */}
      <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-6 text-center">
        {/* Badge */}
        <div
          className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-white/[0.1] backdrop-blur-md border border-white/[0.18] text-[10px] sm:text-[11px] font-extrabold tracking-[0.18em] uppercase mb-7 sm:mb-8 transition-colors duration-700"
          style={{ color: slide.accentColor }}
        >
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>{slide.badge}</span>
        </div>

        {/* Logo with Pulsing Concentric Soundwave Rings */}
        <div className="relative flex items-center justify-center mb-7 sm:mb-9">
          <span
            aria-hidden="true"
            className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full border-2 srain-wave-ring pointer-events-none"
            style={{ borderColor: slide.ringColor }}
          />
          <span
            aria-hidden="true"
            className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full border-2 srain-wave-ring srain-wave-ring-delay-1 pointer-events-none"
            style={{ borderColor: slide.ringColor }}
          />
          <span
            aria-hidden="true"
            className="absolute w-44 h-44 sm:w-52 sm:h-52 rounded-full border-2 srain-wave-ring srain-wave-ring-delay-2 pointer-events-none"
            style={{ borderColor: slide.ringColor }}
          />

          <div
            className="relative w-40 h-40 sm:w-48 sm:h-48 rounded-full bg-white p-3.5 sm:p-4 srain-logo-float flex items-center justify-center border-4 border-white/80"
            style={{
              boxShadow: `0 0 55px ${slide.ringColor}, 0 22px 48px rgba(0, 0, 0, 0.45)`,
            }}
          >
            <img
              src="/pwa-512x512.png"
              alt="SRAIN ECHO Logo"
              className="w-full h-full object-contain rounded-full select-none pointer-events-none"
              draggable={false}
            />
          </div>
        </div>

        {/* Auto-cycling Title & Subtitle */}
        <div key={slideIdx} className="min-h-[82px] sm:min-h-[90px] max-w-md srain-splash-text-fade">
          <h1
            className="text-2xl sm:text-4xl font-extrabold tracking-[0.04em] text-white drop-shadow-md"
            style={{ textShadow: `0 4px 24px ${slide.ringColor}` }}
          >
            {slide.title}
          </h1>
          <p className="text-xs sm:text-sm font-medium text-white/85 mt-2 leading-relaxed">
            {slide.subtitle}
          </p>
        </div>

        {/* Living Equalizer Bars (motion cue, NO numeric timer) */}
        <div
          aria-hidden="true"
          className="flex items-center justify-center gap-1.5 h-14 mt-4"
        >
          {EQ_BARS.map((bar, i) => (
            <span
              key={i}
              className="w-1.5 rounded-full srain-eq-bar transition-colors duration-700"
              style={{
                height: `${bar.h}px`,
                animationDelay: bar.delay,
                backgroundColor: slide.accentColor,
                boxShadow: `0 0 12px ${slide.ringColor}`,
              }}
            />
          ))}
        </div>

        {/* Visual Carousel Dots */}
        <div aria-hidden="true" className="flex items-center gap-2 mt-4">
          {slides.map((_, idx) => (
            <span
              key={idx}
              className={`h-1.5 rounded-full transition-all duration-500 ${
                idx === slideIdx ? 'w-7 bg-white' : 'w-1.5 bg-white/35'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Bottom Action Button */}
      <div className="relative z-10 px-6 pb-8 sm:pb-10 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={handleClose}
          className="w-full max-w-[260px] min-h-[48px] rounded-full font-extrabold text-sm text-[#08121f] shadow-2xl inline-flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all"
          style={{
            backgroundColor: slide.accentColor,
            boxShadow: `0 12px 34px ${slide.ringColor}`,
          }}
        >
          <span>{copy.enterStudio}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
        <div className="text-[11px] font-semibold tracking-[0.12em] uppercase text-white/55">
          SRAIN ECHO &middot; Studio Audio
        </div>
      </div>
    </div>
  );
};
