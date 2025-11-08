import { supabaseAdmin } from '../lib/supabase';

/**
 * Update department statistics for all departments
 * Called daily via cron job
 */
export async function updateDepartmentStats(): Promise<void> {
  const today = new Date().toISOString().split('T')[0];
  
  // Get all unique department/block combinations
  const { data: profiles, error: profilesError } = await supabaseAdmin
    .from('profiles')
    .select('department, campus_block')
    .not('department', 'is', null)
    .not('campus_block', 'is', null);

  if (profilesError) {
    console.error('Error fetching profiles:', profilesError);
    throw profilesError;
  }

  const combinations = Array.from(
    new Set(profiles.map(p => `${p.department}|${p.campus_block}`))
  ).map(combo => {
    const [department, campus_block] = combo.split('|');
    return { department, campus_block };
  });

  // Calculate stats for each combination
  for (const { department, campus_block } of combinations) {
    try {
      // Get profiles for this department/block
      const { data: deptProfiles } = await supabaseAdmin
        .from('profiles')
        .select('id')
        .eq('department', department)
        .eq('campus_block', campus_block);

      if (!deptProfiles || deptProfiles.length === 0) continue;

      const userIds = deptProfiles.map(p => p.id);

      // Get travel logs for today
      const { data: logs } = await supabaseAdmin
        .from('travel_logs')
        .select('distance_km, co2_saved_kg, transport_mode, user_id')
        .in('user_id', userIds)
        .eq('travel_date', today);

      if (!logs) continue;

      const totalDistance = logs.reduce((sum, log) => sum + Number(log.distance_km), 0);
      const totalCo2Saved = logs.reduce((sum, log) => sum + Number(log.co2_saved_kg), 0);
      const totalLogs = logs.length;
      const uniqueUsers = new Set(logs.map(l => l.user_id)).size;

      // Find most used transport mode
      const modeCounts: Record<string, number> = {};
      logs.forEach(log => {
        modeCounts[log.transport_mode] = (modeCounts[log.transport_mode] || 0) + 1;
      });
      const topTransportMode = Object.entries(modeCounts)
        .sort(([, a], [, b]) => b - a)[0]?.[0] || null;

      // Upsert stats
      await supabaseAdmin
        .from('department_stats')
        .upsert({
          department,
          campus_block,
          stat_date: today,
          total_distance: totalDistance,
          total_co2_saved: totalCo2Saved,
          total_logs: totalLogs,
          unique_users: uniqueUsers,
          top_transport_mode: topTransportMode,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'department,campus_block,stat_date',
        });

      console.log(`Updated stats for ${department} - ${campus_block}`);
    } catch (error) {
      console.error(`Error updating stats for ${department} - ${campus_block}:`, error);
    }
  }
}

/**
 * Get aggregated statistics for a specific period
 */
export async function getAggregatedStats(startDate: string, endDate: string) {
  const { data, error } = await supabaseAdmin
    .from('department_stats')
    .select('*')
    .gte('stat_date', startDate)
    .lte('stat_date', endDate)
    .order('stat_date', { ascending: false });

  if (error) throw error;
  return data;
}

/**
 * Get campus-wide statistics
 */
export async function getCampusStats(startDate?: string, endDate?: string) {
  let query = supabaseAdmin
    .from('travel_logs')
    .select('distance_km, co2_saved_kg, transport_mode, travel_date');

  if (startDate) query = query.gte('travel_date', startDate);
  if (endDate) query = query.lte('travel_date', endDate);

  const { data, error } = await query;

  if (error) throw error;

  const totalDistance = data.reduce((sum, log) => sum + Number(log.distance_km), 0);
  const totalCo2Saved = data.reduce((sum, log) => sum + Number(log.co2_saved_kg), 0);
  const totalTrips = data.length;

  const modeBreakdown: Record<string, { count: number; distance: number; co2: number }> = {};
  data.forEach(log => {
    if (!modeBreakdown[log.transport_mode]) {
      modeBreakdown[log.transport_mode] = { count: 0, distance: 0, co2: 0 };
    }
    modeBreakdown[log.transport_mode].count++;
    modeBreakdown[log.transport_mode].distance += Number(log.distance_km);
    modeBreakdown[log.transport_mode].co2 += Number(log.co2_saved_kg);
  });

  return {
    totalDistance,
    totalCo2Saved,
    totalTrips,
    modeBreakdown,
    period: { startDate, endDate },
  };
}
