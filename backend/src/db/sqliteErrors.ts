/**
 * Shared SQLite error check so repositories can convert UNIQUE constraint
 * violations into 409 ConflictError without repeating error-shape checks.
 */
export function isUniqueConstraintError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    typeof (err as { code: unknown }).code === 'string' &&
    (err as { code: string }).code.startsWith('SQLITE_CONSTRAINT')
  );
}
