import type { Request, Response, NextFunction } from 'express';
import { ZodSchema } from 'zod';

export function paramStr(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] || '';
  return value || '';
}

export function sanitizePlainText(input: string): string {
  return input
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<[^>]*>/g, '')
    .trim();
}

export function isBotSubmission(body: {
  website?: unknown;
  formRenderedAt?: unknown;
}): string | null {
  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return 'Automated submission rejected.';
  }
  if (typeof body.formRenderedAt === 'number' && Number.isFinite(body.formRenderedAt)) {
    const elapsed = Date.now() - body.formRenderedAt;
    if (elapsed >= 0 && elapsed < 600) {
      return 'Submission too fast. Please wait a moment and try again.';
    }
  }
  return null;
}

export function validateBody<T>(schema: ZodSchema<T>) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          message: issue.message,
        })),
      });
      return;
    }
    req.body = result.data;
    next();
  };
}
