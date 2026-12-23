// The iOS and Android apps get the OpenID session token back through their
// `actualbudget://` URL scheme, which any web page or app can open. To accept
// only the answer to a sign-in this app started, each sign-in gets a random
// key that the app keeps and that the server puts in the path of the link it
// sends back: `actualbudget://localhost/<key>/openid-cb?token=…`.

import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY = 'pending-openid-sign-ins';
// A little longer than the server keeps a sign-in open.
const SIGN_IN_LIFETIME_MS = 10 * 60 * 1000;
// A few, in case the sign-in button is pressed again before the first answer.
const MAX_PENDING_SIGN_INS = 5;
const KEY_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

type PendingSignIn = { key: string; startedAt: number };

/**
 * Starts a sign-in and returns the return URL to send to the server, or null
 * when the key cannot be stored: the answer would then be refused, so the
 * sign-in should not start.
 */
export function startMobileOpenIdSignIn(now = Date.now()) {
  // Not crypto.randomUUID, which iOS 15.0-15.3 web views lack.
  const key = uuidv4();
  const pending = [...readPendingSignIns(now), { key, startedAt: now }];
  if (!writePendingSignIns(pending.slice(-MAX_PENDING_SIGN_INS))) {
    return null;
  }
  return `actualbudget://localhost/${key}`;
}

/**
 * Returns the in-app callback path for a link that answers a sign-in this app
 * started, and forgets that sign-in so the link works only once. Returns null
 * for any other link.
 */
export function acceptMobileOpenIdCallback(
  host: string,
  pathname: string,
  search: string,
  now = Date.now(),
) {
  const match = /^\/([^/]+)\/openid-cb$/.exec(pathname);
  if (host !== 'localhost' || !match || !KEY_PATTERN.test(match[1])) {
    return null;
  }

  const pending = readPendingSignIns(now);
  const remaining = pending.filter(signIn => signIn.key !== match[1]);
  if (remaining.length === pending.length) {
    return null;
  }
  if (!writePendingSignIns(remaining)) {
    return null;
  }
  return `/openid-cb${search}`;
}

function readPendingSignIns(now: number): PendingSignIn[] {
  let value: unknown;
  try {
    value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
  } catch {
    return [];
  }
  if (!Array.isArray(value)) {
    return [];
  }
  return value.filter(
    (signIn): signIn is PendingSignIn =>
      typeof signIn === 'object' &&
      signIn !== null &&
      typeof signIn.key === 'string' &&
      typeof signIn.startedAt === 'number' &&
      signIn.startedAt <= now &&
      now - signIn.startedAt <= SIGN_IN_LIFETIME_MS,
  );
}

function writePendingSignIns(pending: PendingSignIn[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(pending));
    return true;
  } catch {
    return false;
  }
}
