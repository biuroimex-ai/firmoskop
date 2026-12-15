// S13: klucz sprzętowy (YubiKey i inne klucze FIDO2) jako drugi składnik logowania.
// Standard WebAuthn. Weryfikacja podpisu odbywa się w przeglądarce (WebCrypto),
// bo Firmoskop nie ma własnego serwera. Chroni to dostęp do aplikacji na tym urządzeniu;
// nie szyfruje danych i nie zastępuje weryfikacji po stronie serwera.

export interface SecurityKey {
  id: string;          // identyfikator poświadczenia (base64url)
  publicKey: string;   // klucz publiczny SPKI (base64url)
  alg: number;         // -7 = ES256, -257 = RS256, -8 = Ed25519
  name: string;
  createdAt: string;
  lastUsed?: string;
  signCount: number;
}

export interface SecondFactorConfig {
  required: boolean;
  keys: SecurityKey[];
  recoveryHashes: string[]; // SHA-256 kodów zapasowych (jednorazowych)
}

const CFG_PREFIX = 'eisma_2fa::';
const SESSION_PREFIX = 'eisma_2fa_ok::';

// ---------- pomocnicze ----------
const enc = new TextEncoder();

export function toB64u(buf: ArrayBuffer | Uint8Array): string {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
  return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function fromB64u(s: string): Uint8Array {
  const b = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function sha256(data: Uint8Array | string): Promise<Uint8Array> {
  const bytes = typeof data === 'string' ? enc.encode(data) : data;
  return new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
}

function randomBytes(n: number): Uint8Array {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return a;
}

function equalBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

// ---------- konfiguracja ----------
export function loadConfig(uid: string): SecondFactorConfig {
  try {
    const raw = localStorage.getItem(CFG_PREFIX + uid);
    if (raw) {
      const c = JSON.parse(raw);
      return { required: !!c.required, keys: c.keys || [], recoveryHashes: c.recoveryHashes || [] };
    }
  } catch { /* uszkodzony wpis — traktujemy jak brak */ }
  return { required: false, keys: [], recoveryHashes: [] };
}

export function saveConfig(uid: string, cfg: SecondFactorConfig): void {
  if (!cfg.keys.length) cfg.required = false;
  localStorage.setItem(CFG_PREFIX + uid, JSON.stringify(cfg));
}

export function isSecondFactorRequired(uid: string): boolean {
  const c = loadConfig(uid);
  return c.required && c.keys.length > 0;
}

export function isSessionVerified(uid: string): boolean {
  try { return sessionStorage.getItem(SESSION_PREFIX + uid) === '1'; } catch { return false; }
}

export function markSessionVerified(uid: string): void {
  try { sessionStorage.setItem(SESSION_PREFIX + uid, '1'); } catch { /* brak sessionStorage */ }
}

export function clearSession(uid: string): void {
  try { sessionStorage.removeItem(SESSION_PREFIX + uid); } catch { /* brak sessionStorage */ }
}

/** Po wylogowaniu: zapomnij potwierdzenia kluczem we wszystkich kontach tej karty. */
export function clearAllSessions(): void {
  try {
    Object.keys(sessionStorage).filter((k) => k.startsWith(SESSION_PREFIX)).forEach((k) => sessionStorage.removeItem(k));
  } catch { /* brak sessionStorage */ }
}

// ---------- obsługa przeglądarki ----------
export type SupportState = 'ok' | 'unsupported' | 'blocked-frame' | 'insecure';

export function supportState(): SupportState {
  if (typeof window === 'undefined' || !window.PublicKeyCredential || !navigator.credentials) return 'unsupported';
  if (!window.isSecureContext) return 'insecure';
  const fp = (document as unknown as { featurePolicy?: { allowsFeature: (f: string) => boolean } }).featurePolicy;
  if (fp && (!fp.allowsFeature('publickey-credentials-get') || !fp.allowsFeature('publickey-credentials-create'))) {
    return 'blocked-frame';
  }
  return 'ok';
}

export function supportMessage(s: SupportState): string {
  switch (s) {
    case 'unsupported': return 'Ta przeglądarka nie obsługuje kluczy sprzętowych (WebAuthn). Użyj aktualnego Chrome, Edge, Firefox lub Safari.';
    case 'insecure': return 'Klucze sprzętowe działają tylko przez bezpieczne połączenie (https).';
    case 'blocked-frame': return 'Aplikacja jest otwarta wewnątrz innej strony (np. podgląd AI Studio), która blokuje klucze sprzętowe. Otwórz Firmoskop w osobnej karcie lub jako zainstalowaną aplikację.';
    default: return '';
  }
}

export function explainError(e: unknown): string {
  const name = (e as { name?: string })?.name || '';
  const msg = (e as { message?: string })?.message || String(e);
  if (name === 'NotAllowedError') return 'Operację anulowano albo minął czas na dotknięcie klucza. Spróbuj ponownie.';
  if (name === 'InvalidStateError') return 'Ten klucz jest już dodany do tego konta.';
  if (name === 'SecurityError') return 'Przeglądarka zablokowała klucz na tej stronie. Otwórz Firmoskop w osobnej karcie.';
  if (name === 'NotSupportedError') return 'Ten klucz nie obsługuje wymaganego algorytmu.';
  if (name === 'AbortError') return 'Operację przerwano.';
  return msg;
}

// ---------- rejestracja ----------
export async function registerKey(uid: string, userLabel: string, keyName: string): Promise<SecurityKey> {
  const cfg = loadConfig(uid);
  const cred = (await navigator.credentials.create({
    publicKey: {
      challenge: randomBytes(32),
      rp: { name: 'Firmoskop' },
      user: { id: await sha256('eisma:' + uid), name: userLabel, displayName: userLabel },
      pubKeyCredParams: [
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      authenticatorSelection: { userVerification: 'discouraged', residentKey: 'discouraged' },
      excludeCredentials: cfg.keys.map((k) => ({ type: 'public-key' as const, id: fromB64u(k.id) })),
      attestation: 'none',
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('Nie otrzymano poświadczenia z klucza.');

  const resp = cred.response as AuthenticatorAttestationResponse;
  const clientData = JSON.parse(new TextDecoder().decode(resp.clientDataJSON));
  if (clientData.type !== 'webauthn.create' || clientData.origin !== location.origin) {
    throw new Error('Odpowiedź klucza nie pasuje do tej strony.');
  }
  const spki = resp.getPublicKey ? resp.getPublicKey() : null;
  const alg = resp.getPublicKeyAlgorithm ? resp.getPublicKeyAlgorithm() : -7;
  if (!spki) throw new Error('Przeglądarka nie udostępnia klucza publicznego. Zaktualizuj przeglądarkę.');
  if (alg !== -7 && alg !== -257) throw new Error('Nieobsługiwany algorytm klucza (' + alg + ').');

  const key: SecurityKey = {
    id: toB64u(cred.rawId),
    publicKey: toB64u(spki),
    alg,
    name: keyName.trim() || 'Klucz sprzętowy',
    createdAt: new Date().toISOString(),
    signCount: 0,
  };
  cfg.keys.push(key);
  saveConfig(uid, cfg);
  return key;
}

// ---------- weryfikacja ----------
/** Zamienia podpis ECDSA w formacie DER na surowy r||s (64 bajty) dla WebCrypto. */
function derToRaw(der: Uint8Array): Uint8Array {
  let p = 2;
  if (der[1] & 0x80) p = 2 + (der[1] & 0x7f);
  const readInt = (): Uint8Array => {
    if (der[p] !== 0x02) throw new Error('Nieprawidłowy podpis klucza.');
    const len = der[p + 1];
    let v = der.slice(p + 2, p + 2 + len);
    p += 2 + len;
    while (v.length > 32 && v[0] === 0) v = v.slice(1);
    const out = new Uint8Array(32);
    out.set(v, 32 - v.length);
    return out;
  };
  const r = readInt();
  const s = readInt();
  const raw = new Uint8Array(64);
  raw.set(r, 0);
  raw.set(s, 32);
  return raw;
}

export interface VerifyResult {
  key: SecurityKey;
  cloneWarning: boolean;
}

export async function verifyWithKey(uid: string): Promise<VerifyResult> {
  const cfg = loadConfig(uid);
  if (!cfg.keys.length) throw new Error('Brak zarejestrowanych kluczy.');
  const challenge = randomBytes(32);
  const cred = (await navigator.credentials.get({
    publicKey: {
      challenge,
      allowCredentials: cfg.keys.map((k) => ({ type: 'public-key' as const, id: fromB64u(k.id) })),
      userVerification: 'discouraged',
      timeout: 60000,
    },
  })) as PublicKeyCredential | null;
  if (!cred) throw new Error('Nie otrzymano odpowiedzi z klucza.');

  const key = cfg.keys.find((k) => k.id === toB64u(cred.rawId));
  if (!key) throw new Error('Użyto klucza, który nie jest przypisany do tego konta.');

  const resp = cred.response as AuthenticatorAssertionResponse;
  const clientDataBytes = new Uint8Array(resp.clientDataJSON);
  const clientData = JSON.parse(new TextDecoder().decode(clientDataBytes));
  if (clientData.type !== 'webauthn.get') throw new Error('Nieprawidłowy typ odpowiedzi klucza.');
  if (clientData.challenge !== toB64u(challenge)) throw new Error('Wyzwanie nie zgadza się — odrzucono.');
  if (clientData.origin !== location.origin) throw new Error('Odpowiedź pochodzi z innej strony — odrzucono.');

  const authData = new Uint8Array(resp.authenticatorData);
  if (!equalBytes(authData.slice(0, 32), await sha256(location.hostname))) {
    throw new Error('Klucz został zarejestrowany dla innej domeny.');
  }
  if (!(authData[32] & 0x01)) throw new Error('Klucz nie potwierdził obecności użytkownika (dotknięcia).');
  const signCount = ((authData[33] << 24) >>> 0) + (authData[34] << 16) + (authData[35] << 8) + authData[36];

  const signed = new Uint8Array(authData.length + 32);
  signed.set(authData, 0);
  signed.set(await sha256(clientDataBytes), authData.length);
  let sig = new Uint8Array(resp.signature);

  let ok: boolean;
  if (key.alg === -7) {
    const pub = await crypto.subtle.importKey('spki', fromB64u(key.publicKey), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    sig = derToRaw(sig);
    ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, sig, signed);
  } else {
    const pub = await crypto.subtle.importKey('spki', fromB64u(key.publicKey), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', pub, sig, signed);
  }
  if (!ok) throw new Error('Podpis klucza jest nieprawidłowy — odrzucono.');

  const cloneWarning = signCount > 0 && key.signCount > 0 && signCount <= key.signCount;
  key.signCount = Math.max(signCount, key.signCount);
  key.lastUsed = new Date().toISOString();
  saveConfig(uid, cfg);
  markSessionVerified(uid);
  return { key, cloneWarning };
}

// ---------- kody zapasowe ----------
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function normalizeCode(code: string): string {
  return code.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

/** Tworzy 8 nowych kodów (unieważnia poprzednie). Kody pokazuje się tylko raz. */
export async function generateRecoveryCodes(uid: string): Promise<string[]> {
  const codes: string[] = [];
  for (let i = 0; i < 8; i++) {
    const b = randomBytes(10);
    let c = '';
    for (let j = 0; j < 10; j++) c += CODE_ALPHABET[b[j] % CODE_ALPHABET.length];
    codes.push(c.slice(0, 5) + '-' + c.slice(5));
  }
  const cfg = loadConfig(uid);
  cfg.recoveryHashes = await Promise.all(codes.map(async (c) => toB64u(await sha256('eisma-rc:' + uid + ':' + normalizeCode(c)))));
  saveConfig(uid, cfg);
  return codes;
}

/** Sprawdza kod zapasowy; poprawny kod zostaje zużyty. */
export async function redeemRecoveryCode(uid: string, code: string): Promise<boolean> {
  const cfg = loadConfig(uid);
  const h = toB64u(await sha256('eisma-rc:' + uid + ':' + normalizeCode(code)));
  const i = cfg.recoveryHashes.indexOf(h);
  if (i < 0) return false;
  cfg.recoveryHashes.splice(i, 1);
  saveConfig(uid, cfg);
  markSessionVerified(uid);
  return true;
}
