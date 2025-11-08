import { Router, Request, Response } from 'express';
import { getCampusStats, getAggregatedStats } from '../services/stats-service';

const router = Router();

// GET /api/analytics/campus - Get campus-wide analytics
router.get('/campus', async (req: Request, res: Response) => {
  try {
    const { start_date, end_date } = req.query;

    const stats = await getCampusStats(
      start_date as string | undefined,
      end_date as string | undefined
    );

    res.json(stats);
  } catch (error) {
    console.error('Error fetching campus analytics:', error);
    res.status(500).json({ error: 'Failed to fetch campus analytics' });
  }
});

// GET /api/analytics/trends - Get trend data over time
router.get('/trends', async (req: Request, res: Response) => {
  try {
    const { start_date, end_date, granularity = 'daily' } = req.query;

    if (!start_date || !end_date) {
      return res.status(400).json({ error: 'start_date and end_date are required' });
    }

    const stats = await getAggregatedStats(start_date as string, end_date as string);

    // Group by granularity if needed
    res.json(stats);
  } catch (error) {
    console.error('Error fetching trend analytics:', error);
    res.status(500).json({ error: 'Failed to fetch trend analytics' });
  }
});

// GET /api/analytics/user/:userId - Get user analytics
router.get('/user/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { start_date, end_date } = req.query;

    // This would be implemented with user-specific logic
    // For now, return a placeholder
    res.json({
      userId,
      message: 'User analytics endpoint - to be implemented',
      filters: { start_date, end_date },
    });
  } catch (error) {
    console.error('Error fetching user analytics:', error);
    res.status(500).json({ error: 'Failed to fetch user analytics' });
  }
});

export default router;
