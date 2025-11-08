import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';

const router = Router();

// GET /api/leaderboard - Get main leaderboard
router.get('/', async (req: Request, res: Response) => {
  try {
    const { type = 'distance', period = 'all_time', limit = 50, campus_block, department } = req.query;

    let query = supabaseAdmin
      .from('profiles')
      .select('id, full_name, student_id, department, campus_block, total_distance, total_co2_saved, total_points, current_streak');

    // Filter by campus block or department if specified
    if (campus_block) query = query.eq('campus_block', campus_block as string);
    if (department) query = query.eq('department', department as string);

    // Order by type
    if (type === 'distance') {
      query = query.order('total_distance', { ascending: false });
    } else if (type === 'co2') {
      query = query.order('total_co2_saved', { ascending: false });
    } else if (type === 'points') {
      query = query.order('total_points', { ascending: false });
    } else if (type === 'streak') {
      query = query.order('current_streak', { ascending: false });
    }

    query = query.limit(Number(limit));

    const { data, error } = await query;

    if (error) throw error;

    // Add rank
    const rankedData = data?.map((profile, index) => ({
      ...profile,
      rank: index + 1,
    }));

    res.json(rankedData);
  } catch (error) {
    console.error('Error fetching leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch leaderboard' });
  }
});

// GET /api/leaderboard/departments - Get department leaderboard
router.get('/departments', async (_req: Request, res: Response) => {
  try {
    const { data, error } = await supabaseAdmin.rpc('get_department_leaderboard');

    if (error) {
      // Fallback if function doesn't exist
      const { data: profiles } = await supabaseAdmin
        .from('profiles')
        .select('department, campus_block, total_distance, total_co2_saved');

      if (!profiles) throw new Error('No profiles found');

      // Group by department
      const deptStats: Record<string, { totalDistance: number; totalCo2: number; userCount: number }> = {};

      profiles.forEach(profile => {
        const key = `${profile.department}|${profile.campus_block}`;
        if (!deptStats[key]) {
          deptStats[key] = { totalDistance: 0, totalCo2: 0, userCount: 0 };
        }
        deptStats[key].totalDistance += Number(profile.total_distance || 0);
        deptStats[key].totalCo2 += Number(profile.total_co2_saved || 0);
        deptStats[key].userCount++;
      });

      const result = Object.entries(deptStats).map(([key, stats]) => {
        const [department, campus_block] = key.split('|');
        return {
          department,
          campus_block,
          total_distance: stats.totalDistance,
          total_co2_saved: stats.totalCo2,
          user_count: stats.userCount,
        };
      }).sort((a, b) => b.total_co2_saved - a.total_co2_saved);

      return res.json(result);
    }

    res.json(data);
  } catch (error) {
    console.error('Error fetching department leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch department leaderboard' });
  }
});

// GET /api/leaderboard/blocks - Get campus block leaderboard
router.get('/blocks', async (_req: Request, res: Response) => {
  try {
    const { data: profiles, error } = await supabaseAdmin
      .from('profiles')
      .select('campus_block, total_distance, total_co2_saved');

    if (error) throw error;

    // Group by block
    const blockStats: Record<string, { totalDistance: number; totalCo2: number; userCount: number }> = {};

    profiles?.forEach(profile => {
      const block = profile.campus_block;
      if (!block) return;

      if (!blockStats[block]) {
        blockStats[block] = { totalDistance: 0, totalCo2: 0, userCount: 0 };
      }
      blockStats[block].totalDistance += Number(profile.total_distance || 0);
      blockStats[block].totalCo2 += Number(profile.total_co2_saved || 0);
      blockStats[block].userCount++;
    });

    const result = Object.entries(blockStats).map(([block, stats]) => ({
      campus_block: block,
      total_distance: stats.totalDistance,
      total_co2_saved: stats.totalCo2,
      user_count: stats.userCount,
      avg_distance_per_user: stats.userCount > 0 ? stats.totalDistance / stats.userCount : 0,
    })).sort((a, b) => b.total_co2_saved - a.total_co2_saved);

    res.json(result);
  } catch (error) {
    console.error('Error fetching block leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch block leaderboard' });
  }
});

// GET /api/leaderboard/weekly - Get weekly leaderboard
router.get('/weekly', async (_req: Request, res: Response) => {
  try {
    const today = new Date();
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const startDate = weekAgo.toISOString().split('T')[0];

    const { data: logs, error } = await supabaseAdmin
      .from('travel_logs')
      .select('user_id, distance_km, co2_saved_kg')
      .gte('travel_date', startDate);

    if (error) throw error;

    // Aggregate by user
    const userStats: Record<string, { distance: number; co2: number }> = {};
    logs?.forEach(log => {
      if (!userStats[log.user_id]) {
        userStats[log.user_id] = { distance: 0, co2: 0 };
      }
      userStats[log.user_id].distance += Number(log.distance_km);
      userStats[log.user_id].co2 += Number(log.co2_saved_kg);
    });

    // Get profiles for these users
    const userIds = Object.keys(userStats);
    const { data: profiles } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, department, campus_block')
      .in('id', userIds);

    const result = profiles?.map(profile => ({
      ...profile,
      weekly_distance: userStats[profile.id].distance,
      weekly_co2_saved: userStats[profile.id].co2,
    })).sort((a, b) => b.weekly_co2_saved - a.weekly_co2_saved);

    res.json(result);
  } catch (error) {
    console.error('Error fetching weekly leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch weekly leaderboard' });
  }
});

export default router;
