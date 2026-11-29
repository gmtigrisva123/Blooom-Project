import type { ApiError } from '../../shared/types.js';

type Status = 400 | 401 | 403 | 404 | 409 | 413 | 422 | 429 | 500 | 502 | 503;

/**
 * An error that is safe to show. `message` is written for the person using
 * the workspace, in plain Vietnamese: what happened and what to do next.
 */
export class AppError extends Error {
  readonly status: Status;
  readonly code: string;
  readonly fields: Record<string, string> | undefined;
  readonly retryAt: Date | undefined;

  constructor(
    status: Status,
    code: string,
    message: string,
    extra: { fields?: Record<string, string>; retryAt?: Date } = {}
  ) {
    super(message);
    this.name = 'AppError';
    this.status = status;
    this.code = code;
    this.fields = extra.fields;
    this.retryAt = extra.retryAt;
  }

  toBody(): ApiError {
    return {
      code: this.code,
      message: this.message,
      ...(this.fields ? { fields: this.fields } : {}),
      ...(this.retryAt ? { retryAt: this.retryAt.toISOString() } : {})
    };
  }
}

export const notFound = (what = 'Nội dung này') =>
  new AppError(404, 'not_found', `${what} không còn ở đây. Có thể nó đã bị xoá.`);

export const unauthorized = () =>
  new AppError(401, 'unauthorized', 'Phiên đăng nhập đã hết. Bạn đăng nhập lại nhé.');

export const invalid = (fields: Record<string, string>) =>
  new AppError(422, 'invalid_input', Object.values(fields)[0] ?? 'Thông tin chưa hợp lệ.', {
    fields
  });
