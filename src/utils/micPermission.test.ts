import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyMicError,
  shouldRetrySimpleAudioConstraints,
} from './micPermission';
import { loadUsers } from './storage';

describe('micPermission helpers', () => {
  it('classifies permission denied errors cleanly', () => {
    assert.equal(classifyMicError({ name: 'NotAllowedError', message: 'Permission denied' }).reason, 'denied');
    assert.equal(classifyMicError({ name: 'PermissionDeniedError', message: 'denied' }).reason, 'denied');
    assert.equal(classifyMicError(new Error('Permission dismissed')).reason, 'denied');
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

  it('retries simple audio constraints only on constraint mismatch errors', () => {
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'OverconstrainedError' }), true);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'TypeError' }), true);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'NotAllowedError' }), false);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'NotReadableError' }), false);
    assert.equal(shouldRetrySimpleAudioConstraints({ name: 'NotFoundError' }), false);
  });
});

describe('user directory privacy defaults', () => {
  it('starts with an empty user list instead of exposing a hardcoded owner email', () => {
    const users = loadUsers();
    assert.deepEqual(users, []);
  });
});
