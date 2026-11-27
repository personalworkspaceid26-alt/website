import { User } from 'firebase/auth';
import {
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { DEFAULT_BIO_DATA } from '../data/defaultBio';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { BioLinkItem, BioPageData, LinkIconKey } from '../types/bio';

const VALID_ICON_KEYS: LinkIconKey[] = [
  'globe',
  'shopping-bag',
  'camera',
  'book-open',
  'video',
  'music',
  'coffee',
  'calendar',
  'sparkles',
  'gift',
  'file-text',
  'map-pin',
];

/**
 * Normalizes and clamps BioPageData to strictly match firebase-blueprint.json and firestore.rules boundaries.
 */
export function sanitizeBioPagePayload(data: BioPageData): BioPageData {
  const safeAvatar =
    data.profile.avatarUrl.length <= 200000
      ? data.profile.avatarUrl
      : DEFAULT_BIO_DATA.profile.avatarUrl;

  const cleanLinks: BioLinkItem[] = (Array.isArray(data.links) ? data.links : [])
    .slice(0, 30)
    .map((item, index) => {
      const iconKey = VALID_ICON_KEYS.includes(item.icon) ? item.icon : 'globe';
      const safeId =
        typeof item.id === 'string' && item.id.trim().length > 0
          ? item.id.trim().slice(0, 64)
          : `link-${Date.now()}-${index}`;
      return {
        id: safeId,
        title: String(item.title ?? '').slice(0, 100),
        subtitle: String(item.subtitle ?? '').slice(0, 160),
        url: String(item.url ?? '').slice(0, 500),
        icon: iconKey,
        featured: Boolean(item.featured),
      };
    });

  return {
    profile: {
      displayName: String(data.profile.displayName ?? '').slice(0, 50),
      username: String(data.profile.username ?? '')
        .replace(/^@/, '')
        .slice(0, 30),
      bio: String(data.profile.bio ?? '').slice(0, 160),
      avatarUrl: safeAvatar,
      verified: Boolean(data.profile.verified),
    },
    socials: {
      instagram: String(data.socials.instagram ?? '').slice(0, 300),
      tiktok: String(data.socials.tiktok ?? '').slice(0, 300),
      youtube: String(data.socials.youtube ?? '').slice(0, 300),
      whatsapp: String(data.socials.whatsapp ?? '').slice(0, 300),
      email: String(data.socials.email ?? '').slice(0, 254),
    },
    links: cleanLinks,
  };
}

export async function ensureUserDocument(user: User): Promise<void> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    const payload = {
      uid: user.uid,
      email: (user.email ?? '').slice(0, 254),
      displayName: (user.displayName ?? '').slice(0, 100),
      photoURL: (user.photoURL ?? '').slice(0, 1000),
    };

    if (!snap.exists()) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        email: payload.email,
        displayName: payload.displayName,
        photoURL: payload.photoURL,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchBioPageOnce(
  pageId: string
): Promise<BioPageData | null> {
  const path = `bioPages/${pageId}`;
  try {
    const snap = await getDoc(doc(db, 'bioPages', pageId));
    if (!snap.exists()) return null;
    const raw = snap.data();
    return sanitizeBioPagePayload({
      profile: raw.profile ?? DEFAULT_BIO_DATA.profile,
      socials: raw.socials ?? DEFAULT_BIO_DATA.socials,
      links: Array.isArray(raw.links) ? raw.links : DEFAULT_BIO_DATA.links,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeToBioPage(
  pageId: string,
  onData: (data: BioPageData | null) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `bioPages/${pageId}`;
  const ref = doc(db, 'bioPages', pageId);

  return onSnapshot(
    ref,
    (snapshot) => {
      if (!snapshot.exists()) {
        onData(null);
        return;
      }
      const raw = snapshot.data();
      onData(
        sanitizeBioPagePayload({
          profile: raw.profile ?? DEFAULT_BIO_DATA.profile,
          socials: raw.socials ?? DEFAULT_BIO_DATA.socials,
          links: Array.isArray(raw.links) ? raw.links : DEFAULT_BIO_DATA.links,
        })
      );
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.GET, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveBioPageToFirestore(
  userId: string,
  data: BioPageData
): Promise<void> {
  const path = `bioPages/${userId}`;
  const ref = doc(db, 'bioPages', userId);
  const sanitized = sanitizeBioPagePayload(data);

  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        ownerId: userId,
        profile: sanitized.profile,
        socials: sanitized.socials,
        links: sanitized.links,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        profile: sanitized.profile,
        socials: sanitized.socials,
        links: sanitized.links,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
