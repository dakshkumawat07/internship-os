export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly fields?: Record<string, string[]>;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    fields?: Record<string, string[]>
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.fields = fields;
  }
}

export function badRequest(
  code: string,
  message: string,
  fields?: Record<string, string[]>
): AppError {
  return new AppError(400, code, message, fields);
}

export function unauthorized(message = 'Authentication required.'): AppError {
  return new AppError(401, 'UNAUTHORIZED', message);
}

export function forbidden(message = 'You do not have permission to perform this action.'): AppError {
  return new AppError(403, 'FORBIDDEN', message);
}

/**
 * Authorization/ownership failures return 404 so callers cannot enumerate
 * whether another student's resource exists (API_SPEC.md §9).
 */
export function notFound(resource = 'Resource'): AppError {
  return new AppError(404, 'NOT_FOUND', `${resource} not found.`);
}

export function conflict(code: string, message: string): AppError {
  return new AppError(409, code, message);
}
