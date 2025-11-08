import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  student_id?: string;
  full_name: string;
  department?: string;
  campus_block?: 'ET' | 'MT' | 'HM' | 'B.Pharma';
  total_distance: number;
  total_co2_saved: number;
  created_at: string;
  updated_at: string;
};

export type TravelLog = {
  id: string;
  user_id: string;
  travel_date: string;
  transport_mode: 'walking' | 'bicycle' | 'bus' | 'ev' | 'carpool' | 'metro' | 'e-rickshaw';
  from_location?: string;
  to_location: string;
  distance_km: number;
  co2_saved_kg: number;
  created_at: string;
};

export type EmissionFactor = {
  id: string;
  mode: string;
  co2_per_km: number;
  description: string;
};
