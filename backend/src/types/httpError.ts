export class HttpError extends Error {
  readonly status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

export function getErrorStatus(err: unknown, fallback = 500): number {
  if (err instanceof HttpError) return err.status;
  if (err && typeof err === 'object' && 'status' in err && typeof (err as { status: unknown }).status === 'number') {
    return (err as { status: number }).status;
  }
  return fallback;
}

export function getErrorMessage(err: unknown, fallback = 'Server error'): string {
  if (err instanceof Error) return err.message;
  return fallback;
}
