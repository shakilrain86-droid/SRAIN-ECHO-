import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SETTINGS } from '../data/presets';
import type { UserPermissions } from '../types';
import {
  GUEST_OWNER_KEY,
  buildOwnerKey,
  filterRecordingsByOwner,
  getDemoSeedStorageKey,
  getDraftRecordingId,
  getSettingsStorageKey,
  isDraftRecordingId,
} from './storage';
import { buildDecodedCacheKey, buildRenderCacheKey } from './renderCache';

const PERMS: UserPermissions = {
  echoAllowed: true,
  mp3Allowed: true,
  voiceChangersAllowed: true,
};

test('buildOwnerKey creates canonical isolated keys per Gmail, UID, and Guest', () => {
  const guest = buildOwnerKey({});
  const gmail1 = buildOwnerKey({ gmail: 'UserOne@Gmail.com ' });
  const gmail1Same = buildOwnerKey({ gmail: 'userone@gmail.com', firebaseUid: 'uid123' });
  const gmail2 = buildOwnerKey({ gmail: 'usertwo@gmail.com' });
  const gmail3 = buildOwnerKey({ gmail: 'userthree@gmail.com' });
  const uidOnly = buildOwnerKey({ firebaseUid: 'uid_only_42' });

  assert.equal(guest, GUEST_OWNER_KEY);
  assert.equal(gmail1, gmail1Same);
  assert.notEqual(gmail1, gmail2);
  assert.notEqual(gmail2, gmail3);
  assert.notEqual(gmail1, guest);
  assert.notEqual(uidOnly, guest);
  assert.notEqual(uidOnly, gmail1);
});

test('settings, demo seed, and draft IDs stay strictly separate per account', () => {
  const ownerA = buildOwnerKey({ gmail: 'a@gmail.com' });
  const ownerB = buildOwnerKey({ gmail: 'b@gmail.com' });

  assert.notEqual(getSettingsStorageKey(ownerA), getSettingsStorageKey(ownerB));
  assert.notEqual(getSettingsStorageKey(ownerA), getSettingsStorageKey(GUEST_OWNER_KEY));
  assert.notEqual(getDemoSeedStorageKey(ownerA), getDemoSeedStorageKey(ownerB));

  const draftA = getDraftRecordingId(ownerA);
  const draftB = getDraftRecordingId(ownerB);
  assert.notEqual(draftA, draftB);
  assert.equal(isDraftRecordingId(draftA), true);
  assert.equal(isDraftRecordingId(draftB), true);
  assert.equal(isDraftRecordingId('__active_draft__'), true);
  assert.equal(isDraftRecordingId('rec_12345'), false);
});

test('filterRecordingsByOwner preserves legacy Guest recordings while blocking all cross-account leaks', () => {
  const owner1 = buildOwnerKey({ gmail: 'first@gmail.com' });
  const owner2 = buildOwnerKey({ gmail: 'second@gmail.com' });
  const owner3 = buildOwnerKey({ gmail: 'third@gmail.com' });

  const allItems = [
    { id: 'rec_1', ownerKey: owner1 },
    { id: 'rec_2', ownerKey: owner2 },
    { id: 'rec_legacy' },
    { id: 'rec_guest', ownerKey: GUEST_OWNER_KEY },
    { id: getDraftRecordingId(owner1), ownerKey: owner1 },
    { id: '__active_draft__' },
  ];

  assert.deepEqual(
    filterRecordingsByOwner(allItems, owner1).map((r) => r.id),
    ['rec_1'],
  );
  assert.deepEqual(
    filterRecordingsByOwner(allItems, owner2).map((r) => r.id),
    ['rec_2'],
  );
  assert.deepEqual(filterRecordingsByOwner(allItems, owner3), []);
  // Existing without-login Guest users keep BOTH their legacy unowned recordings and new Guest recordings.
  assert.deepEqual(
    filterRecordingsByOwner(allItems, GUEST_OWNER_KEY).map((r) => r.id),
    ['rec_legacy', 'rec_guest'],
  );
});

test('render and decoded cache keys stay distinct across accounts for same recording ID', () => {
  const owner1 = buildOwnerKey({ gmail: 'first@gmail.com' });
  const owner2 = buildOwnerKey({ gmail: 'second@gmail.com' });
  const buf = new ArrayBuffer(2048);

  const rec1 = { id: 'rec_same', arrayBuffer: buf, ownerKey: owner1 };
  const rec2 = { id: 'rec_same', arrayBuffer: buf, ownerKey: owner2 };

  assert.notEqual(buildDecodedCacheKey(rec1), buildDecodedCacheKey(rec2));
  assert.notEqual(
    buildRenderCacheKey(rec1, 'basic_echo', 'effect', DEFAULT_SETTINGS, PERMS),
    buildRenderCacheKey(rec2, 'basic_echo', 'effect', DEFAULT_SETTINGS, PERMS),
  );
  assert.notEqual(
    buildRenderCacheKey(rec1, 'original', 'original', DEFAULT_SETTINGS, PERMS),
    buildRenderCacheKey(rec2, 'original', 'original', DEFAULT_SETTINGS, PERMS),
  );
});
