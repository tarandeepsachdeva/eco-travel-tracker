import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';

const router = Router();

// GET /api/profiles/:id - Get user profile
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Profile not found' });

    res.json(data);
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ error: 'Failed to fetch profile' });
  }
});

// GET /api/profiles/:id/stats - Get user statistics with achievements
router.get('/:id/stats', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Get profile
    const { data: profile, error: profileError } = await supabaseAdmin
      .from('profiles')
      .select('*')
      .eq('id', id)
      .single();

    if (profileError) throw profileError;
    if (!profile) return res.status(404).json({ error: 'Profile not found' });

    // Get achievements
    const { data: achievements } = await supabaseAdmin
      .from('user_achievements')
      .select(`
        id,
        unlocked_at,
        progress,
        achievement:achievements (
          id,
          code,
          name,
          description,
          icon,
          points,
          tier
        )
      `)
      .eq('user_id', id)
      .order('unlocked_at', { ascending: false });

    // Get travel logs count
    const { count: logsCount } = await supabaseAdmin
      .from('travel_logs')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', id);

    // Get active challenges
    const { data: challenges } = await supabaseAdmin
      .from('challenge_participants')
      .select(`
        id,
        progress,
        completed,
        joined_at,
        challenge:challenges (
          id,
          title,
          description,
          goal_type,
          goal_value,
          end_date
        )
      `)
      .eq('user_id', id)
      .eq('completed', false);

    res.json({
      profile,
      achievements: achievements || [],
      stats: {
        totalLogs: logsCount || 0,
        totalDistance: profile.total_distance,
        totalCo2Saved: profile.total_co2_saved,
        currentStreak: profile.current_streak,
        longestStreak: profile.longest_streak,
        totalPoints: profile.total_points,
      },
      activeChallenges: challenges || [],
    });
  } catch (error) {
    console.error('Error fetching profile stats:', error);
    res.status(500).json({ error: 'Failed to fetch profile statistics' });
  }
});

// PUT /api/profiles/:id - Update profile
router.put('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Prevent updating sensitive fields
    delete updates.id;
    delete updates.total_distance;
    delete updates.total_co2_saved;
    delete updates.total_points;
    delete updates.is_admin;

    const { data, error } = await supabaseAdmin
      .from('profiles')
      .update({ ...updates, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    res.json(data);
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
});

export default router;
