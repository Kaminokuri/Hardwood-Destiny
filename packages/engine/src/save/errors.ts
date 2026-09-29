export class SaveError extends Error {
  constructor(
    message: string,
    readonly reason: 'corrupted' | 'tampered' | 'invalid' | 'obsolete',
  ) {
    super(message);
    this.name = 'SaveError';
  }
}
