export function toggleLocalMute(
  mutedIdentities: ReadonlySet<string>,
  identity: string,
): Set<string> {
  const next = new Set(mutedIdentities);
  if (next.has(identity)) {
    next.delete(identity);
  } else {
    next.add(identity);
  }
  return next;
}
