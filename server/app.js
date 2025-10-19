// File: app.js

import dotenv from 'dotenv';
dotenv.config();
console.log('App loaded DATABASE_URL:', process.env.DATABASE_URL); // Debug
import express from 'express';
import http from 'http';
import { Server as IOServer } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

import prisma from './prisma.js';
import { authenticateToken } from './middleware/authenticateToken.js';
import { authorizeRole } from './middleware/authorizeRole.js';

import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import {
  publicRouter as tournamentPublicRouter,
  protectedRouter as tournamentProtectedRouter
} from './routes/tournamentRoutes.js';
import {
  publicRouter as matchPublicRouter,
  protectedRouter as matchProtectedRouter
} from './routes/matchRoutes.js';
import bulkUploadRoutes from './routes/bulkUploadRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import parentRoutes from './routes/parentRoutes.js';
import wrestlerRoutes from './routes/wrestlerRoutes.js';
import coachRoutes from './routes/coachRoutes.js';
import teamClubRoutes from './routes/teamClubRoutes.js';
import bracketRoutes from './routes/bracketRoutes.js';

import swaggerJsdoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

import registerMatchSockets from './controllers/matchSocketController.js'; // new import

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();
const server = http.createServer(app);
const io = new IOServer(server, { cors: { origin: '*' } });

const allowedOrigins = [
  'http://localhost:3000',
  'https://smart-wrestler.vercel.app',
  'https://smart-wrestler-beta.vercel.app',
  'https://smart-wrestler-q00ogeen4-smart-wrestlers-projects.vercel.app',
  'https://smart-wrestler-oqcht7c6z-smart-wrestlers-projects.vercel.app',
  'https://smartwrestlingtracker.com'
];

const corsOptions = {
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET','POST','PUT','DELETE','OPTIONS','PATCH'],
  allowedHeaders: ['Content-Type','Authorization']
};

console.log('🧠 Running CORS test build - May 12');

// ─── GLOBAL MIDDLEWARE ─────────────────────────────────────────────────────────
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json());

// ─── DEBUG/TEST ROUTES ──────────────────────────────────────────────────────────
app.get('/debug-now',   (req, res) => res.json({ ok:true, path:'/debug-now', ts:Date.now() }));
app.get('/__debug',     (req, res) => res.json({ deployed:true, cors:true, timestamp:Date.now() }));
app.get('/test-cors',   (req, res) => res.json({ ok:true, cors:true, origin:req.headers.origin, headers:req.headers, timestamp:Date.now() }));

// ─── MOUNT API ROUTERS ──────────────────────────────────────────────────────────
app.use('/api/auth', authRoutes);

app.use(
  '/api/users',
  authenticateToken,
  userRoutes
);

app.use('/api/tournaments', tournamentPublicRouter);
app.use(
  '/api/tournaments',
  authenticateToken,
  authorizeRole(['Coach','Staff','Admin','SuperAdmin']),
  tournamentProtectedRouter
);

app.use('/api/matches', matchPublicRouter);
app.use(
  '/api/matches',
  authenticateToken,
  authorizeRole(['Coach','Staff','Admin','SuperAdmin','Wrestler']),
  matchProtectedRouter
);

app.use(
  '/api/bulk-upload',
  authenticateToken,
  authorizeRole(['Coach','Staff','Admin','SuperAdmin']),
  bulkUploadRoutes
);

app.use(
  '/api/admin',
  authenticateToken,
  authorizeRole(['Admin','SuperAdmin']),
  adminRoutes
);

app.use('/api/parents',   parentRoutes);
app.use('/api/wrestlers', wrestlerRoutes);
app.use(
  '/api/coaches',
  authenticateToken,
  authorizeRole(['Coach','SuperAdmin']),
  coachRoutes
);
app.use('/api/teams',      teamClubRoutes);

// Mount bracketRouter under /api/brackets — bracketRouter handles its own auth
app.use('/api/brackets', bracketRoutes);

// ─── SWAGGER SETUP ──────────────────────────────────────────────────────────────
const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Smart Wrestler API',
    version: '1.0.0',
    description: 'API documentation for the Smart Wrestler app'
  },
  servers: [{ url: `http://localhost:${process.env.PORT||3001}` }]
};

const swaggerOptions = {
  swaggerDefinition,
  apis: [path.join(__dirname, 'routes/*.js'), path.join(__dirname, 'controllers/*.js')]
};

const swaggerSpec = swaggerJsdoc(swaggerOptions);
app.use('/api/documentation', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ─── HEALTH CHECK & FALLBACK ────────────────────────────────────────────────────
app.get('/',     (req, res) => res.send('Hello, Smart Wrestler!'));
app.use('*',     (req, res) => {
  res.status(404).json({ error:'Route not found', path:req.originalUrl, method:req.method });
});

// ─── SOCKET.IO REAL-TIME SCORING ─────────────────────────────────────────────────
// replaced inline handler with controller
registerMatchSockets(io);

// ─── START SERVER ────────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3001;
server.listen(PORT, () => console.log(`🚀 Server listening on port ${PORT}`));
 