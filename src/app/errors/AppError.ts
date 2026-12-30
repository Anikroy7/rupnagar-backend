class AppError extends Error {
  public statusCode: number;
  /** Optional machine-readable reason, so the client need not match on the message. */
  public code?: string;

  constructor(statusCode: number, message: string, stack = "", code?: string) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;

    if (stack) {
      this.stack = stack;
    } else {
      Error.captureStackTrace(this, this.constructor);
    }
  }
}

export default AppError;
