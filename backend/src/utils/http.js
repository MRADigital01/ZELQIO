import { ZodError } from 'zod';

export function asyncRoute(handler) {
  return (req, res, next) => Promise.resolve(handler(req, res, next)).catch(next);
}

export function parseBody(schema, req) {
  try {
    return schema.parse(req.body);
  } catch (error) {
    if (error instanceof ZodError) {
      const validation = new Error(error.issues.map((issue) => `${issue.path.join('.') || 'body'}: ${issue.message}`).join('; '));
      validation.code = 'VALIDATION_ERROR';
      validation.status = 400;
      throw validation;
    }
    throw error;
  }
}

export function cleanText(value, max = 12000) {
  return String(value || '').trim().slice(0, max);
}
