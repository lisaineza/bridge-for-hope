import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { notFoundHandler, errorHandler } from './middleware/error.js';
import { env, isProduction } from './config/env.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  // The built client (served below in production) loads its typefaces from
  // Google Fonts and renders campaign cover images from arbitrary https hosts,
  // so the default helmet CSP has to be widened for those two sources.
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          ...helmet.contentSecurityPolicy.getDefaultDirectives(),
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
          'img-src': ["'self'", 'data:', 'https:'],
          'connect-src': ["'self'"]
        }
      }
    })
  );
  app.use(
    cors({
      origin: env.clientOrigin,
      credentials: true
    })
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use(morgan(isProduction ? 'combined' : 'dev'));

  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      limit: 120,
      standardHeaders: true,
      legacyHeaders: false
    })
  );

  app.use('/api', routes);

  // In production the API also serves the built React client from the same
  // origin, so the frontend and its /api calls share a host and no CORS or
  // separate static host is needed. Any non-/api path falls back to the SPA's
  // index.html so client-side routes resolve on a hard refresh.
  if (isProduction) {
    app.use(express.static(env.clientDistPath));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) return next();
      res.sendFile(path.join(env.clientDistPath, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
