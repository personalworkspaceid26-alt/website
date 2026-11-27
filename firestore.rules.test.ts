/**
 * Security Rules Verification Suite (Dirty Dozen Adversarial Payloads)
 * Maps each attack vector from security_spec.md against the hardened firestore.rules.
 */
export interface AdversarialCase {
  id: number;
  name: string;
  targetPath: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expectedResult: 'PERMISSION_DENIED';
  enforcedByRule: string;
}

export const DIRTY_DOZEN_CASES: AdversarialCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Write',
    targetPath: '/bioPages/user123',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isEmailVerified() requires request.auth != null',
  },
  {
    id: 2,
    name: 'Unverified Email Write',
    targetPath: '/bioPages/user123',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isEmailVerified() requires request.auth.token.email_verified == true',
  },
  {
    id: 3,
    name: 'Identity Spoofing (UID Mismatch)',
    targetPath: '/bioPages/bob',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isOwner(pageId) && data.ownerId == request.auth.uid',
  },
  {
    id: 4,
    name: 'PII Leak (Read Other User)',
    targetPath: '/users/bob',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow get: if isValidId(userId) && isOwner(userId)',
  },
  {
    id: 5,
    name: 'Collection Scraping (List Query)',
    targetPath: '/bioPages',
    operation: 'list',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'allow list: if false',
  },
  {
    id: 6,
    name: 'Shadow Field Injection (Create)',
    targetPath: '/bioPages/alice',
    operation: 'create',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'isValidBioPage enforces keys().hasAll(...) && keys().hasOnly(...)',
  },
  {
    id: 7,
    name: 'Shadow Update Injection',
    targetPath: '/bioPages/alice',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'affectedKeys().hasOnly(...) + isValidBioPage(incoming())',
  },
  {
    id: 8,
    name: 'Immutable Field Tampering',
    targetPath: '/bioPages/alice',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().ownerId == existing().ownerId && incoming().createdAt == existing().createdAt',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    targetPath: '/bioPages/alice',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'incoming().updatedAt == request.time',
  },
  {
    id: 10,
    name: 'Path ID Poisoning',
    targetPath: '/bioPages/bad$id',
    operation: 'get',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: "isValidId(pageId) matches '^[a-zA-Z0-9_\\\\-]+$'",
  },
  {
    id: 11,
    name: 'Array Exhaustion (Denial of Wallet)',
    targetPath: '/bioPages/alice',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'data.links is list && data.links.size() <= 30',
  },
  {
    id: 12,
    name: 'String Size Overflow / Type Poisoning',
    targetPath: '/bioPages/alice',
    operation: 'update',
    expectedResult: 'PERMISSION_DENIED',
    enforcedByRule: 'profile.displayName is string && profile.displayName.size() <= 50',
  },
];
