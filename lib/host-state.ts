export type RoomHostState = {
  hostIdentity: string | null;
};

export function parseHostMetadata(raw: string | undefined | null): RoomHostState {
  if (!raw) {
    return { hostIdentity: null };
  }
  try {
    const parsed = JSON.parse(raw) as { hostIdentity?: unknown };
    if (typeof parsed.hostIdentity === "string") {
      return { hostIdentity: parsed.hostIdentity };
    }
    return { hostIdentity: null };
  } catch {
    return { hostIdentity: null };
  }
}

export function serializeHostMetadata(state: RoomHostState): string {
  return JSON.stringify({ hostIdentity: state.hostIdentity });
}
