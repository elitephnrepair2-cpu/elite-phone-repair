export function kioskPairExpired(pair: { expiresAt?: string } | null): boolean {
  if (!pair) return false;
  const expiry = Date.parse(pair.expiresAt || '');
  return !Number.isFinite(expiry) || expiry <= Date.now();
}
