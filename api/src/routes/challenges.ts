import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';

const router = Router();

// GET /api/challenges - Get all active challenges
router.get('/', async (req: Request, res: Response) => {
  try {
    const { active_only = 'true', challenge_type } = req.query;

    let query = supabaseAdmin
      .from('challenges')
      .select('*')
      .order('start_date', { ascending: false });

    if (active_only === 'true') {
      query = query.eq('is_active', true);
    }

    if (challenge_type) {
      query = query.eq('challenge_type', challenge_type as string);
    }

    const { data, error } = await query;

    if (error) throw error;

    res.json(data);
  } catch (error) {
    console.error('Error fetching challenges:', error);
    res.status(500).json({ error: 'Failed to fetch challenges' });
  }
});

// GET /api/challenges/:id - Get single challenge with participants
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data: challenge, error: challengeError } = await supabaseAdmin
      .from('challenges')
      .select('*')
      .eq('id', id)
      .single();

    if (challengeError) throw challengeError;
    if (!challenge) return res.status(404).json({ error: 'Challenge not found' });

    // Get participants with profiles
    const { data: participants } = await supabaseAdmin
      .from('challenge_participants')
      .select(`
        id,
        progress,
        completed,
        joined_at,
        profile:profiles (
          id,
          full_name,
          department,
          campus_block
        )
      `)
      .eq('challenge_id', id)
      .order('progress', { ascending: false });

    res.json({ ...challenge, participants: participants || [] });
  } catch (error) {
    console.error('Error fetching challenge:', error);
    res.status(500).json({ error: 'Failed to fetch challenge' });
  }
});

// POST /api/challenges - Create new challenge (admin only)
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, description, challenge_type, goal_type, goal_value, target_mode, start_date, end_date, prize_description, created_by } = req.body;

    // Validate required fields
    if (!title || !description || !challenge_type || !goal_type || !goal_value || !start_date || !end_date) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const { data, error } = await supabaseAdmin
      .from('challenges')
      .insert({
        title,
        description,
        challenge_type,
        goal_type,
        goal_value,
        target_mode,
        start_date,
        end_date,
        prize_description,
        created_by,
        is_active: true,
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(data);
  } catch (error) {
    console.error('Error creating challenge:', error);
    res.status(500).json({ error: 'Failed to create challenge' });
  }
});

// POST /api/challenges/:id/join - Join a challenge
router.post('/:id/join', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    if (!user_id) {
      return res.status(400).json({ error: 'user_id is required' });
    }

    // Check if already joined
    const { data: existing } = await supabaseAdmin
      .from('challenge_participants')
      .select('id')
      .eq('challenge_id', id)
      .eq('user_id', user_id)
      .single();

    if (existing) {
      return res.status(400).json({ error: 'Already joined this challenge' });
    }

    const { data, error } = await supabaseAdmin
      .from('challenge_participants')
      .insert({
        challenge_id: id,
        user_id,
        progress: 0,
        completed: false,
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(data);
  } catch (error) {
    console.error('Error joining challenge:', error);
    res.status(500).json({ error: 'Failed to join challenge' });
  }
});

// GET /api/challenges/:id/leaderboard - Get challenge leaderboard
router.get('/:id/leaderboard', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('challenge_participants')
      .select(`
        id,
        progress,
        completed,
        completed_at,
        profile:profiles (
          id,
          full_name,
          department,
          campus_block
        )
      `)
      .eq('challenge_id', id)
      .order('progress', { ascending: false })
      .limit(100);

    if (error) throw error;

    res.json(data);
  } catch (error) {
    console.error('Error fetching challenge leaderboard:', error);
    res.status(500).json({ error: 'Failed to fetch challenge leaderboard' });
  }
});

export default router;
