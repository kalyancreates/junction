export function createParticipantIdentity(): string {
  return `p_${crypto.randomUUID()}`;
}

export function isParticipantIdentity(value: string): boolean {
  return /^p_[0-9a-f-]{36}$/i.test(value);
}
