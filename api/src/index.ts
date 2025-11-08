import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import cron from 'node-cron';

// Load environment variables
dotenv.config();

// Import routes
import profilesRouter from './routes/profiles';
import travelLogsRouter from './routes/travel-logs';
import achievementsRouter from './routes/achievements';
import challengesRouter from './routes/challenges';
import leaderboardRouter from './routes/leaderboard';
import analyticsRouter from './routes/analytics';
import adminRouter from './routes/admin';
import notificationsRouter from './routes/notifications';

// Import services
import { updateDepartmentStats } from './services/stats-service';

const app: Express = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.ALLOWED_ORIGINS?.split(',') || ['http://localhost:5173'],
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (_req: Request, res: Response) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'PCTE Eco Travel Tracker API',
  });
});

// API Routes
app.use('/api/profiles', profilesRouter);
app.use('/api/travel-logs', travelLogsRouter);
app.use('/api/achievements', achievementsRouter);
app.use('/api/challenges', challengesRouter);
app.use('/api/leaderboard', leaderboardRouter);
app.use('/api/analytics', analyticsRouter);
app.use('/api/admin', adminRouter);
app.use('/api/notifications', notificationsRouter);

// 404 handler
app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

// Error handler
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error('Error:', err);
  res.status(500).json({ 
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Scheduled tasks
// Update department statistics daily at midnight
cron.schedule('0 0 * * *', async () => {
  console.log('Running daily department stats update...');
  try {
    await updateDepartmentStats();
    console.log('Department stats updated successfully');
  } catch (error) {
    console.error('Error updating department stats:', error);
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 PCTE Eco Travel Tracker API running on port ${PORT}`);
  console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`🌍 CORS allowed origins: ${process.env.ALLOWED_ORIGINS}`);
});

export default app;
