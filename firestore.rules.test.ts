// Phase 0 Security Specification Verification Suite (Dirty Dozen)
// Designed for @firebase/rules-unit-testing when running against Firestore Emulator.
export const dirtyDozenPayloads = [
  { name: 'Unauthenticated read /users/u1', auth: null, op: 'get', path: 'users/u1' },
  { name: 'Unverified write /servers/s1', auth: { uid: 'u1', email_verified: false }, op: 'create', path: 'servers/s1' },
  { name: 'Cross-user PII read /usersPrivate/u1', auth: { uid: 'u2', email_verified: true }, op: 'get', path: 'usersPrivate/u1' },
  { name: 'Shadow field on /users/u1', auth: { uid: 'u1', email_verified: true }, op: 'create', path: 'users/u1', data: { isAdmin: true } },
  { name: 'Owner spoofing on /servers/s1', auth: { uid: 'u2', email_verified: true }, op: 'create', path: 'servers/s1', data: { ownerId: 'u1' } },
  { name: 'Path ID poisoning', auth: { uid: 'u1', email_verified: true }, op: 'create', path: 'servers/bad..id' },
  { name: 'Non-member channel read', auth: { uid: 'u3', email_verified: true }, op: 'get', path: 'servers/s1/channels/c1/messages/m1' },
  { name: 'Banned member message write', auth: { uid: 'u2', email_verified: true }, op: 'create', path: 'servers/s1/channels/c1/messages/m2' },
  { name: 'Non-owner role escalation', auth: { uid: 'u2', email_verified: true }, op: 'create', path: 'servers/s1/roles/r1' },
  { name: 'Client-forged timestamp', auth: { uid: 'u1', email_verified: true }, op: 'create', path: 'servers/s1', data: { createdAt: '2020-01-01T00:00:00Z' } },
  { name: 'Oversized message content', auth: { uid: 'u1', email_verified: true }, op: 'create', path: 'servers/s1/channels/c1/messages/m3', data: { content: 'a'.repeat(2001) } },
  { name: 'DM thread snooping', auth: { uid: 'u3', email_verified: true }, op: 'get', path: 'directMessages/u1_u2/messages/m1' }
];
