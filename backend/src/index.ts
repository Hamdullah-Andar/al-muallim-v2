import './config/env';
import express from 'express';
import cors from 'cors';
import { connectDB } from './config/database';
import './models'
import authRoutes from './routes/authRoutes'; // 👈 1. Import auth routes
import classRoutes from './routes/classRoutes';
import enrollmentRoutes from './routes/enrollmentRoutes';
import curriculumRoutes from './routes/curriculumRoutes';
import attendanceRoutes from './routes/attendanceRoutes';
import assignmentRoutes from './routes/assignmentRoutes';
import quizRoutes from './routes/quizRoutes';
import discussionRoutes from './routes/discussionRoutes';
import notificationRoutes from './routes/notificationRoutes';
import bookProgressRoutes from './routes/bookProgressRoutes';
import adminRoutes from './routes/adminRoutes';
import reportRoutes from './routes/reportRoutes';
import taskCatalogRoutes from './routes/taskCatalogRoutes';
import libraryRoutes from './routes/libraryRoutes';
import supportRoutes from './routes/supportRoutes';

// 1. Dynamic env is loaded via ./config/env at startup

// 2. Initialize the Express application
const app = express();
const PORT = process.env.PORT || 5000;

let dbInitPromise: Promise<void> | null = null;
const ensureDB = () => {
  if (!dbInitPromise) {
    dbInitPromise = connectDB();
  }
  return dbInitPromise;
};

// 3. Middlewares:
const allowedOrigins = new Set(
  [
    'http://localhost:3000',
    process.env.FRONTEND_URL,
    ...(process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',') : []),
  ]
    .map((o) => o?.trim())
    .filter(Boolean) as string[]
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.has(origin) || allowedOrigins.has('*')) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    credentials: true,
  })
);
// Automatically parse incoming JSON data in request bodies
app.use(express.json({ limit: '10mb' }));
app.use(async (_req, _res, next) => {
  await ensureDB();
  next();
});

// 4. A simple test route (health check)
app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    env: process.env.APP_ENV || process.env.NODE_ENV || 'development',
    message: 'Al-Muallim V2 Express API is running smoothly!'
  });
});

app.use('/api/auth', authRoutes); // 👈 2. Connect routes to /api/auth

app.use('/api/classes', classRoutes);

app.use('/api/enrollments', enrollmentRoutes);

app.use('/api/subjects', curriculumRoutes);

app.use('/api/attendance', attendanceRoutes);

app.use('/api/assignments', assignmentRoutes);

app.use('/api/quizzes', quizRoutes);

app.use('/api/discussions', discussionRoutes);

app.use('/api/notifications', notificationRoutes);

app.use('/api/book-progress', bookProgressRoutes);

app.use('/api/admin', adminRoutes);

app.use('/api/reports', reportRoutes);

app.use('/api/task-catalog', taskCatalogRoutes);
app.use('/api/library', libraryRoutes);
app.use('/api/support', supportRoutes);

// 5. Start listening locally / on VPS / Render (Vercel uses serverless export)
if (!process.env.VERCEL) {
  app.listen(PORT, async () => {
    await ensureDB();
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
  });
}

export default app;
