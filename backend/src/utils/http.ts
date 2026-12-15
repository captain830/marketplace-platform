import { Response } from 'express';

export function ok<T>(res: Response, data: T, status = 200) {
  return res.status(status).json({ data });
}

export function fail(res: Response, message: string, status = 400) {
  return res.status(status).json({ error: message });
}

export function parsePagination(query: Record<string, unknown>) {
  const page = Math.max(1, Number(query.page ?? 1) || 1);
  const limit = Math.min(60, Math.max(1, Number(query.limit ?? 12) || 12));
  const from = (page - 1) * limit;
  const to = from + limit - 1;
  return { page, limit, from, to };
}