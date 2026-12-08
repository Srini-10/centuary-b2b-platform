import type { ErrorCode, Problem } from '@cz/contracts';
import { HttpException } from '@nestjs/common';

export class AppError extends HttpException {
  constructor(
    readonly code: ErrorCode,
    status: number,
    message: string,
    readonly errors?: Problem['errors'],
  ) {
    super(message, status);
  }
}

export const notFound = (what: string) => new AppError('not_found', 404, `${what} not found.`);

// A unique index rejected the write; the caller turns it into a field error.
export const isUniqueViolation = (error: unknown) => {
  const { code, cause } = (error ?? {}) as { code?: string; cause?: { code?: string } };
  return code === '23505' || cause?.code === '23505';
};

export const fieldConflict = (path: string, message: string) => new AppError('conflict', 409, message, [{ path, message }]);
