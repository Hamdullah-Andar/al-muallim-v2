import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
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

// 1. Load environment variables from a .env file (if one exists)
dotenv.config();

// 2. Initialize the Express application
const app = express();
const PORT = process.env.PORT || 5000;

// 3. Middlewares:
// Allow requests from other origins (like our Next.js frontend on localhost:3000)
app.use(cors());
// Automatically parse incoming JSON data in request bodies
app.use(express.json());

// 4. A simple test route (health check)
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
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

// 5. Start listening for incoming connections
app.listen(PORT, async () => {
  await connectDB();
  console.log(`🚀 Server is running on http://localhost:${PORT}`);
});
