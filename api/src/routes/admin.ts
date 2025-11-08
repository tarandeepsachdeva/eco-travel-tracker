import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';

const router = Router();

// Middleware to check admin role (simplified - should use proper auth)
const checkAdmin = async (userId: string): Promise<boolean> => {
  const { data } = await supabaseAdmin
    .from('admin_roles')
    .select('role')
    .eq('user_id', userId)
    .single();

  return !!data;
};

// GET /api/admin/users - Get all users (admin only)
router.get('/users', async (req: Request, res: Response) => {
  try {
    const { limit = 100, offset = 0, campus_block, department } = req.query;

    let query = supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false });

    if (campus_block) query = query.eq('campus_block', campus_block as string);
    if (department) query = query.eq('department', department as string);

    query = query.range(Number(offset), Number(offset) + Number(limit) - 1);

    const { data, error, count } = await query;

    if (error) throw error;

    res.json({ data, total: count, limit: Number(limit), offset: Number(offset) });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

// GET /api/admin/reports - Get flagged travel logs
router.get('/reports', async (req: Request, res: Response) => {
  try {
    const { status = 'pending' } = req.query;

    const { data, error } = await supabaseAdmin
      .from('travel_log_reports')
      .select(`
        id,
        reason,
        status,
        created_at,
        travel_log:travel_logs (
          id,
          travel_date,
          transport_mode,
          distance_km,
          co2_saved_kg,
          from_location,
          to_location,
          profile:profiles (
            id,
            full_name,
            department,
            campus_block
          )
        )
      `)
      .eq('status', status as string)
      .order('created_at', { ascending: false });

    if (error) throw error;

    res.json(data);
  } catch (error) {
    console.error('Error fetching reports:', error);
    res.status(500).json({ error: 'Failed to fetch reports' });
  }
});

// POST /api/admin/reports/:id/review - Review a flagged log
router.post('/reports/:id/review', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status, reviewed_by } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Invalid status' });
    }

    const { data, error } = await supabaseAdmin
      .from('travel_log_reports')
      .update({
        status,
        reviewed_by,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;

    // Log admin action
    await supabaseAdmin
      .from('admin_logs')
      .insert({
        admin_id: reviewed_by,
        action: 'review_report',
        target_type: 'travel_log_report',
        target_id: id,
        details: { status },
      });

    res.json(data);
  } catch (error) {
    console.error('Error reviewing report:', error);
    res.status(500).json({ error: 'Failed to review report' });
  }
});

// GET /api/admin/stats - Get admin dashboard stats
router.get('/stats', async (_req: Request, res: Response) => {
  try {
    // Get counts
    const { count: totalUsers } = await supabaseAdmin
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    const { count: totalLogs } = await supabaseAdmin
      .from('travel_logs')
      .select('*', { count: 'exact', head: true });

    const { count: pendingReports } = await supabaseAdmin
      .from('travel_log_reports')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'pending');

    const { count: activeChallenges } = await supabaseAdmin
      .from('challenges')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    // Get total CO2 saved
    const { data: totals } = await supabaseAdmin
      .from('profiles')
      .select('total_distance, total_co2_saved');

    const totalDistance = totals?.reduce((sum, p) => sum + Number(p.total_distance || 0), 0) || 0;
    const totalCo2 = totals?.reduce((sum, p) => sum + Number(p.total_co2_saved || 0), 0) || 0;

    res.json({
      totalUsers: totalUsers || 0,
      totalLogs: totalLogs || 0,
      pendingReports: pendingReports || 0,
      activeChallenges: activeChallenges || 0,
      totalDistance,
      totalCo2Saved: totalCo2,
    });
  } catch (error) {
    console.error('Error fetching admin stats:', error);
    res.status(500).json({ error: 'Failed to fetch admin stats' });
  }
});

// POST /api/admin/grant-role - Grant admin role to user
router.post('/grant-role', async (req: Request, res: Response) => {
  try {
    const { user_id, role, assigned_by, permissions } = req.body;

    if (!user_id || !role) {
      return res.status(400).json({ error: 'user_id and role are required' });
    }

    const { data, error } = await supabaseAdmin
      .from('admin_roles')
      .insert({
        user_id,
        role,
        assigned_by,
        permissions: permissions || {},
      })
      .select()
      .single();

    if (error) throw error;

    // Update profile is_admin flag
    await supabaseAdmin
      .from('profiles')
      .update({ is_admin: true })
      .eq('id', user_id);

    res.status(201).json(data);
  } catch (error) {
    console.error('Error granting admin role:', error);
    res.status(500).json({ error: 'Failed to grant admin role' });
  }
});

export default router;
