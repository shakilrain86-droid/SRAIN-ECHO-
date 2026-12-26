import test from 'node:test';
import assert from 'node:assert/strict';
import {
  APP_VERSION,
  INSTALL_AUTO_HIDE_MS,
  INSTALL_PROMPT_DELAY_MS,
  SPLASH_AUTO_CLOSE_MS,
  detectPlatform,
  getPwaUiCopy,
  getSplashSlides,
  shouldShowAutoInstallPopup,
  shouldShowSplashOnBoot,
} from './pwaHelpers';
import { LANGUAGE_OPTIONS } from './i18n';

test('timing constants match requested 1-minute splash and 2-second install popup', () => {
  assert.equal(SPLASH_AUTO_CLOSE_MS, 60_000);
  assert.equal(INSTALL_PROMPT_DELAY_MS, 2_000);
  assert.equal(INSTALL_AUTO_HIDE_MS, 60_000);
});

test('shouldShowSplashOnBoot displays only on first open or app version update', () => {
  assert.equal(shouldShowSplashOnBoot({ seenVersion: null, currentVersion: APP_VERSION }), true);
  assert.equal(shouldShowSplashOnBoot({ seenVersion: '2.5.0', currentVersion: APP_VERSION }), true);
  assert.equal(shouldShowSplashOnBoot({ seenVersion: APP_VERSION, currentVersion: APP_VERSION }), false);
  assert.equal(
    shouldShowSplashOnBoot({ seenVersion: null, currentVersion: APP_VERSION, skipParam: true }),
    false,
  );
});

test('detectPlatform accurately classifies iOS, Android, Windows, and Desktop', () => {
  assert.equal(detectPlatform('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'), 'ios');
  assert.equal(detectPlatform('Mozilla/5.0 (Linux; Android 14; Pixel 8)'), 'android');
  assert.equal(detectPlatform('Mozilla/5.0 (Windows NT 10.0; Win64; x64)'), 'windows');
  assert.equal(detectPlatform('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)'), 'desktop');
});

test('shouldShowAutoInstallPopup gates strictly on install state, dismissal, splash, delay, and auto-hide', () => {
  assert.equal(
    shouldShowAutoInstallPopup({
      isInstalled: false,
      dismissed: false,
      splashVisible: false,
      delayElapsed: true,
    }),
    true,
  );
  assert.equal(
    shouldShowAutoInstallPopup({
      isInstalled: true,
      dismissed: false,
      splashVisible: false,
      delayElapsed: true,
    }),
    false,
  );
  assert.equal(
    shouldShowAutoInstallPopup({
      isInstalled: true,
      dismissed: false,
      splashVisible: false,
      delayElapsed: true,
      allowWhenInstalled: true,
    }),
    true,
  );
  assert.equal(
    shouldShowAutoInstallPopup({
      isInstalled: false,
      dismissed: false,
      splashVisible: false,
      delayElapsed: true,
      autoHidden: true,
    }),
    false,
  );
  assert.equal(
    shouldShowAutoInstallPopup({
      isInstalled: false,
      dismissed: true,
      splashVisible: false,
      delayElapsed: true,
    }),
    false,
  );
  assert.equal(
    shouldShowAutoInstallPopup({
      isInstalled: false,
      dismissed: false,
      splashVisible: true,
      delayElapsed: true,
    }),
    false,
  );
  assert.equal(
    shouldShowAutoInstallPopup({
      isInstalled: false,
      dismissed: false,
      splashVisible: false,
      delayElapsed: false,
    }),
    false,
  );
});

test('all 6 languages provide complete splash slides and PWA install copy', () => {
  for (const opt of LANGUAGE_OPTIONS) {
    const slides = getSplashSlides(opt.code);
    assert.equal(slides.length, 5, `expected 5 splash slides for ${opt.code}`);
    for (const s of slides) {
      assert.ok(s.title.length > 0);
      assert.ok(s.subtitle.length > 0);
      assert.ok(s.badge.length > 0);
      assert.ok(s.gradient.length > 0);
    }

    const copy = getPwaUiCopy(opt.code);
    assert.ok(copy.skip.length > 0);
    assert.ok(copy.enterStudio.length > 0);
    assert.ok(copy.installMenuLabel.length > 0);
    assert.ok(copy.popupTitle.length > 0);
    assert.ok(copy.guideAndroidStep.length > 0);
    assert.ok(copy.guideIosStep.length > 0);
    assert.ok(copy.guideWinStep.length > 0);
  }
});
