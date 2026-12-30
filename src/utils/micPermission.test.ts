import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMicError,
  formatMicDiagnostic,
  isInAppBrowser,
  shouldRetrySimpleAudioConstraints,
} from './micPermission';
import { loadUsers } from './storage';

describe('micPermission helpers', () => {
  it('classifies permission denied errors cleanly', () => {
    assert.equal(classifyMicError({ name: 'NotAllowedError', message: 'Permission denied' }).reason, 'denied');
    assert.equal(classifyMicError({ name: 'PermissionDeniedError', message: 'denied' }).reason, 'denied');
    assert.equal(classifyMicError(new Error('Permission dismissed')).reason, 'denied');
  });

  it('classifies iframe and in-app browser mic blocks cleanly', () => {
    assert.equal(
      classifyMicError({ name: 'NotAllowedError', message: 'Permission denied' }, { inIframe: true }).reason,
      'iframe',
    );
    assert.equal(
      classifyMicError({ name: 'NotAllowedError', message: 'Permission denied' }, { inAppBrowser: true }).reason,
      'in_app_browser',
    );
    assert.equal(isInAppBrowser('Mozilla/5.0 (Linux; Android 13; wv) AppleWebKit/537.36'), true);
    assert.equal(isInAppBrowser('Mozilla/5.0 (Linux; Android 13) Chrome/120.0.0.0 Mobile Safari/537.36'), false);
  });

  it('classifies busy microphone errors (e.g. active call or another app)', () => {
    assert.equal(classifyMicError({ name: 'NotReadableError', message: 'Could not start audio source' }).reason, 'busy');
    assert.equal(classifyMicError({ name: 'AbortError', message: 'device in use' }).reason, 'busy');
  });

  it('classifies missing microphone and insecure/unsupported environments', () => {
    assert.equal(classifyMicError({ name: 'NotFoundError', message: 'Requested device not found' }).reason, 'not_found');
    assert.equal(classifyMicError(new Error('err'), { isSecureContext: false }).reason, 'insecure');
    assert.equal(classifyMicError(new Error('err'), { hasMediaDevices: false }).reason, 'unsupported');
  });

  it('retries simple audio constraints on constraint mismatches and Android/Bluetooth NotReadableError', () => {
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'OverconstrainedError' }), true);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'ConstraintNotSatisfiedError' }), true);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'TypeError' }), true);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'NotReadableError' }), true);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'TrackStartError' }), true);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'NotAllowedError' }), false);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'NotFoundError' }), false);
  });

  it('formats diagnostic badge cleanly for users and debugging', () => {
    assert.equal(
      formatMicDiagnostic({ reason: 'denied', rawName: 'NotAllowedError', rawMessage: 'Permission denied' }, 'denied'),
      'Blocked · NotAllowedError',
    );
    assert.equal(
      formatMicDiagnostic({ reason: 'busy', rawName: 'NotReadableError', rawMessage: '' }, 'granted'),
      'Allowed · NotReadableError',
    );
  });
});

describe('user directory privacy defaults', () => {
  it('starts with an empty user list instead of exposing a hardcoded owner email', () => {
    const users = loadUsers();
    assert.deepEqual(users, []);
  });
});
