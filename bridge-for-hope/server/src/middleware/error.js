import { Prisma } from '@prisma/client';
import { HttpError } from '../utils/http-error.js';
import { isProduction } from '../config/env.js';

export function notFoundHandler(req, _res, next) {
  next(HttpError.notFound(`No route matches ${req.method} ${req.originalUrl}`));
}

export function errorHandler(error, _req, res, _next) {
  if (error instanceof HttpError) {
    return res.status(error.status).json({
      error: { message: error.message, details: error.details ?? null }
    });
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const field = error.meta?.target?.[0] ?? 'value';
      return res.status(409).json({
        error: { message: `That ${field} is already in use.`, details: null }
      });
    }
    if (error.code === 'P2025') {
      return res.status(404).json({ error: { message: 'Not found', details: null } });
    }
  }

  if (!isProduction) {
    console.error(error);
  }

  res.status(500).json({
    error: {
      message: 'Something went wrong on our side. Try again in a moment.',
      details: isProduction ? null : error.message
    }
  });
}
