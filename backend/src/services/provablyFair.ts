import crypto from 'crypto';

export function randomServerSeed(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function hashServerSeed(serverSeed: string): string {
  return crypto.createHash('sha256').update(serverSeed, 'utf8').digest('hex');
}

export function fairFloat(serverSeed: string, clientSeed: string, nonce: number, label = ''): number {
  const h = crypto
    .createHmac('sha256', serverSeed)
    .update(`${clientSeed}:${nonce}:${label}`)
    .digest('hex');
  const slice = h.slice(0, 8);
  const int = parseInt(slice, 16);
  return int / 0xffffffff;
}

export function fairInt(
  serverSeed: string,
  clientSeed: string,
  nonce: number,
  label: string,
  min: number,
  maxInclusive: number
): number {
  const f = fairFloat(serverSeed, clientSeed, nonce, label);
  return min + Math.floor(f * (maxInclusive - min + 1));
}
