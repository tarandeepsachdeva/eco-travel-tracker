import { Router, Request, Response } from 'express';
import { supabaseAdmin } from '../lib/supabase';

const router = Router();

// GET /api/travel-logs - Get all travel logs (with filters)
router.get('/', async (req: Request, res: Response) => {
  try {
    const { user_id, start_date, end_date, transport_mode, limit = 50, offset = 0 } = req.query;

    let query = supabaseAdmin
      .from('travel_logs')
      .select('*', { count: 'exact' })
      .order('travel_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (user_id) query = query.eq('user_id', user_id as string);
    if (start_date) query = query.gte('travel_date', start_date as string);
    if (end_date) query = query.lte('travel_date', end_date as string);
    if (transport_mode) query = query.eq('transport_mode', transport_mode as string);

    query = query.range(Number(offset), Number(offset) + Number(limit) - 1);

    const { data, error, count } = await query;

    if (error) throw error;

    res.json({ data, total: count, limit: Number(limit), offset: Number(offset) });
  } catch (error) {
    console.error('Error fetching travel logs:', error);
    res.status(500).json({ error: 'Failed to fetch travel logs' });
  }
});

// GET /api/travel-logs/:id - Get single travel log
router.get('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabaseAdmin
      .from('travel_logs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) throw error;
    if (!data) return res.status(404).json({ error: 'Travel log not found' });

    res.json(data);
  } catch (error) {
    console.error('Error fetching travel log:', error);
    res.status(500).json({ error: 'Failed to fetch travel log' });
  }
});

// POST /api/travel-logs - Create new travel log
router.post('/', async (req: Request, res: Response) => {
  try {
    const { user_id, travel_date, transport_mode, from_location, to_location, distance_km } = req.body;

    // Validate required fields
    if (!user_id || !transport_mode || !to_location || !distance_km) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    // Get emission factor for transport mode
    const { data: emissionFactor } = await supabaseAdmin
      .from('transport_emission_factors')
      .select('co2_per_km')
      .eq('mode', transport_mode)
      .single();

    // Calculate CO2 saved (baseline car - mode emission) * distance
    const carEmission = 0.171; // kg CO2/km
    const modeEmission = emissionFactor?.co2_per_km || 0;
    const co2_saved_kg = (carEmission - modeEmission) * distance_km;

    const { data, error } = await supabaseAdmin
      .from('travel_logs')
      .insert({
        user_id,
        travel_date: travel_date || new Date().toISOString().split('T')[0],
        transport_mode,
        from_location,
        to_location,
        distance_km,
        co2_saved_kg,
      })
      .select()
      .single();

    if (error) throw error;

    res.status(201).json(data);
  } catch (error) {
    console.error('Error creating travel log:', error);
    res.status(500).json({ error: 'Failed to create travel log' });
  }
});

// DELETE /api/travel-logs/:id - Delete travel log
router.delete('/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const { error } = await supabaseAdmin
      .from('travel_logs')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({ message: 'Travel log deleted successfully' });
  } catch (error) {
    console.error('Error deleting travel log:', error);
    res.status(500).json({ error: 'Failed to delete travel log' });
  }
});

export default router;
