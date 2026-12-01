const AUTH_SALT = 'uri.visuals.studio.v2.salt.2026';
const SESSION_TOKEN_SIG = '1056e66031b61b2b5f36dd1be5e1e96e';
const VALID_CREDENTIAL_HASHES = new Set([
  'c0afde5f02397e224a9a34da93c8ed025b76cc8c0daf40801912e399be1e498e',
  'c47b1a169e95fd3974b3482082820f39684d06d840e621b259cff44f2d914bf9',
  '1056e66031b61b2b5f36dd1be5e1e96e65c0f9172789952ea5fd5f368e1f3cea',
  '8c7aa884c9a8bb60dac55ffaa9ad0d70d8f73d2dcd157520f1ed09ee7bb1ec37',
]);

const SESSION_KEY = 'uri_visuals_admin_auth_session_v2';
const REMEMBER_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const TAB_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

interface AuthSessionPayload {
  user: string;
  tokenHash: string;
  expiresAt: number;
}

// Compact pure-TypeScript SHA-256 fallback for non-HTTPS LAN origins where crypto.subtle is unavailable
function sha256Pure(ascii: string): string {
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';

  const words: number[] = [];
  const bytes = new TextEncoder().encode(ascii);
  const asciiBitLength = bytes.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  const padded = new Uint8Array(((bytes.length + 9 + 63) >> 6) << 6);
  padded.set(bytes);
  padded[bytes.length] = 0x80;

  for (let i = 0; i < padded.length; i++) {
    words[i >> 2] |= padded[i] << ((3 - (i % 4)) * 8);
  }
  words[words.length - 2] = Math.floor(asciiBitLength / maxWord);
  words[words.length - 1] = asciiBitLength | 0;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      if (i >= 16) {
        const w15 = w[i - 15];
        const w2 = w[i - 2];
        const s0 =
          rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3);
        const s1 =
          rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      const a = hash[0];
      const b = hash[1];
      const c = hash[2];
      const e = hash[4];
      const s1 = rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25);
      const ch = (e & hash[5]) ^ (~e & hash[6]);
      const temp1 = (hash[7] + s1 + ch + k[i] + w[i]) | 0;
      const s0 = rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (s0 + maj) | 0;

      hash[7] = hash[6];
      hash[6] = hash[5];
      hash[5] = hash[4];
      hash[4] = (hash[3] + temp1) | 0;
      hash[3] = hash[2];
      hash[2] = hash[1];
      hash[1] = hash[0];
      hash[0] = (temp1 + temp2) | 0;
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j >= 0; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

async function sha256Hex(input: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return sha256Pure(input);
}

export async function verifyAdminCredentials(
  username: string,
  password: string,
): Promise<boolean> {
  const cleanUser = username
    .replace(/^user\s*:\s*/i, '')
    .trim()
    .toLowerCase();
  const cleanPass = password.replace(/^pass(?:word)?\s*:\s*/i, '').trim();
  const hash = await sha256Hex(`${AUTH_SALT}::${cleanUser}::${cleanPass}`);
  return VALID_CREDENTIAL_HASHES.has(hash);
}

export function getActiveAdminSession(): { user: string } | null {
  try {
    const raw =
      sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSessionPayload;
    if (
      !parsed ||
      parsed.tokenHash !== SESSION_TOKEN_SIG ||
      Date.now() > parsed.expiresAt
    ) {
      clearAdminSession();
      return null;
    }
    return { user: parsed.user || 'Urskiee' };
  } catch {
    return null;
  }
}

export function createAdminSession(user: string, rememberDevice: boolean): void {
  const cleanDisplay = user.replace(/^user\s*:\s*/i, '').trim() || 'Urskiee';
  const payload: AuthSessionPayload = {
    user: cleanDisplay,
    tokenHash: SESSION_TOKEN_SIG,
    expiresAt: Date.now() + (rememberDevice ? REMEMBER_TTL_MS : TAB_TTL_MS),
  };
  const serialized = JSON.stringify(payload);
  try {
    sessionStorage.setItem(SESSION_KEY, serialized);
    if (rememberDevice) {
      localStorage.setItem(SESSION_KEY, serialized);
    } else {
      localStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // ignore
  }
}

export function clearAdminSession(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // ignore
  }
}
