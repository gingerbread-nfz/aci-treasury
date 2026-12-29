// PIN and recovery code. Only salted hashes are stored.
import { get, put } from './db.js';

const hex = bytes => [...new Uint8Array(bytes)].map(b => b.toString(16).padStart(2, '0')).join('');
const randomSalt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
const normalCode = c => c.toUpperCase().replace(/[^A-Z0-9]/g, '');

async function hash(secret, salt) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 200000 }, key, 256));
}

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 characters, no 0/O/1/I
  const raw = [...crypto.getRandomValues(new Uint8Array(12))].map(b => chars[b % 32]).join('');
  return raw.match(/.{4}/g).join('-');
}

export const getPin = () => get('local', 'pin');
export const validPin = p => /^\d{4,8}$/.test(p);

// Saves a new PIN and returns a new recovery code (the old one stops working).
export async function setPin(pin) {
  const code = makeCode();
  const salt = randomSalt(), codeSalt = randomSalt();
  await put('local', {
    salt, hash: await hash(pin, salt),
    codeSalt, codeHash: await hash(normalCode(code), codeSalt),
    fails: 0, waitUntil: 0
  }, 'pin');
  return code;
}

// kind is "pin" or "code". Returns '' if correct, otherwise an error message.
export async function check(kind, value) {
  const s = await getPin();
  const wait = Math.ceil((s.waitUntil - Date.now()) / 1000);
  if (wait > 0) return `Too many tries. Wait ${wait} seconds.`;
  const ok = kind === 'pin'
    ? await hash(value, s.salt) === s.hash
    : await hash(normalCode(value), s.codeSalt) === s.codeHash;
  s.fails = ok ? 0 : s.fails + 1;
  s.waitUntil = !ok && s.fails % 5 === 0 ? Date.now() + 30000 : 0;
  await put('local', s, 'pin');
  return ok ? '' : kind === 'pin' ? 'Wrong PIN.' : 'Wrong recovery code.';
}
