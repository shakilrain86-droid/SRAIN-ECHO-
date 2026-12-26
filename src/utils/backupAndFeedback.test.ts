import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_BRANDING, DEFAULT_SETTINGS } from '../data/presets';
import {
  buildBackupPayload,
  buildFeedbackEntry,
  createSnapshotMeta,
  getAutoFeedbackReply,
  parseAndValidateBackupJson,
} from './backupAndFeedback';
import { getAboutCopy, getChatUiCopy } from './aboutCopy';

const ALL_LANGS = ['en', 'ar', 'ne', 'ur', 'hi', 'roman'] as const;

test('all 6 languages provide complete About, Plans table, Chat copy, and official auto-reply', () => {
  for (const lang of ALL_LANGS) {
    const about = getAboutCopy(lang);
    assert.ok(about.sectionAbout.length > 0);
    assert.equal(about.features.length, 6);
    assert.equal(about.qualityItems.length, 5);
    assert.ok(about.plansRows.length >= 6);
    assert.ok(about.footerChatBtn.length > 0);

    const chat = getChatUiCopy(lang);
    assert.ok(chat.title.length > 0);
    assert.ok(chat.sendBtn.length > 0);

    const reply = getAutoFeedbackReply(lang, 'suggestion', 5);
    assert.ok(reply.length > 20);
  }
});

test('Urdu, Hindi, Roman Urdu, and Arabic auto-replies include official InshaAllah confirmation', () => {
  assert.match(getAutoFeedbackReply('hi', 'suggestion', 5), /इंशाअल्लाह/);
  assert.match(getAutoFeedbackReply('ur', 'suggestion', 5), /ان شاء اللہ/);
  assert.match(getAutoFeedbackReply('roman', 'review', 5), /InshaAllah/);
  assert.match(getAutoFeedbackReply('ar', 'feature', 5), /إن شاء الله/);
});

test('buildFeedbackEntry clamps rating safely and attaches localized auto-reply', () => {
  const entry = buildFeedbackEntry({
    senderName: 'Test Listener',
    senderEmail: 'listener@gmail.com',
    category: 'review',
    rating: 9,
    text: 'Beautiful echo studio!',
    language: 'roman',
    now: 1700000000000,
  });
  assert.equal(entry.rating, 5);
  assert.equal(entry.resolved, false);
  assert.match(entry.autoReply, /5\/5/);
  assert.match(entry.autoReply, /InshaAllah/);
});

test('backup payload serialization, snapshot meta, and validation round-trip cleanly', () => {
  const feedback = [
    buildFeedbackEntry({
      senderName: 'A',
      category: 'suggestion',
      rating: 4,
      text: 'Add more warmth',
      language: 'en',
      now: 1700000000000,
    }),
  ];
  const payload = buildBackupPayload({
    settings: DEFAULT_SETTINGS,
    branding: DEFAULT_BRANDING,
    users: [
      {
        name: 'Demo',
        gmail: 'demo@gmail.com',
        username: 'demo',
        provider: 'gmail',
        plan: '1m',
        echoAllowed: true,
        mp3Allowed: true,
        otpResets: 0,
        createdAt: 1700000000000,
      },
    ],
    grants: { 'demo@gmail.com': { plan: '1m', updatedAt: 1700000000000 } },
    feedback,
    recordings: [],
    now: 1700000000000,
  });

  const snap = createSnapshotMeta(payload, 'Manual test', 1700000000000);
  assert.equal(snap.userCount, 1);
  assert.equal(snap.grantCount, 1);
  assert.equal(snap.feedbackCount, 1);

  const restored = parseAndValidateBackupJson(snap.payloadJson);
  assert.ok(restored !== null);
  assert.equal(restored?.users[0].gmail, 'demo@gmail.com');
  assert.equal(restored?.feedback[0].text, 'Add more warmth');

  assert.equal(parseAndValidateBackupJson('{broken json'), null);
  assert.equal(parseAndValidateBackupJson('{"foo":"bar"}'), null);
});
