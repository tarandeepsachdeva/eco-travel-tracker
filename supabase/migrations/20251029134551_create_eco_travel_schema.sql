/*
  # Eco-Friendly Travel Tracker Schema for PCTE Group of Institutes

  1. New Tables
    - `profiles`
      - `id` (uuid, primary key, references auth.users)
      - `student_id` (text, unique, optional)
      - `full_name` (text, required)
      - `department` (text, optional)
      - `campus_block` (text, one of: ET, MT, HM, B.Pharma)
      - `total_distance` (numeric, default 0)
      - `total_co2_saved` (numeric, default 0)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)
    
    - `travel_logs`
      - `id` (uuid, primary key)
      - `user_id` (uuid, references profiles)
      - `travel_date` (date, required)
      - `transport_mode` (text, required: walking, bicycle, bus, ev, carpool, metro, e-rickshaw)
      - `from_location` (text, optional)
      - `to_location` (text, required: ET Block, MT Block, HM Block, B.Pharma Block)
      - `distance_km` (numeric, required)
      - `co2_saved_kg` (numeric, calculated)
      - `created_at` (timestamptz)
    
    - `transport_emission_factors`
      - `id` (uuid, primary key)
      - `mode` (text, unique)
      - `co2_per_km` (numeric, CO₂ emissions in kg per km)
      - `description` (text)
  
  2. Security
    - Enable RLS on all tables
    - Policies for authenticated users to manage their own data
    - Public read access to leaderboard data
    - Public read access to emission factors

  3. Important Notes
    - CO₂ savings calculated as: (car_emission - mode_emission) * distance
    - Standard car emission: 0.171 kg CO₂/km (baseline)
    - Walking and cycling: 0 emissions = full savings
*/

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  student_id text UNIQUE,
  full_name text NOT NULL,
  department text,
  campus_block text CHECK (campus_block IN ('ET', 'MT', 'HM', 'B.Pharma')),
  total_distance numeric DEFAULT 0,
  total_co2_saved numeric DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Create travel_logs table
CREATE TABLE IF NOT EXISTS travel_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  travel_date date NOT NULL DEFAULT CURRENT_DATE,
  transport_mode text NOT NULL CHECK (transport_mode IN ('walking', 'bicycle', 'bus', 'ev', 'carpool', 'metro', 'e-rickshaw')),
  from_location text,
  to_location text NOT NULL,
  distance_km numeric NOT NULL CHECK (distance_km > 0),
  co2_saved_kg numeric NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

-- Create transport_emission_factors table
CREATE TABLE IF NOT EXISTS transport_emission_factors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mode text UNIQUE NOT NULL,
  co2_per_km numeric NOT NULL,
  description text
);

-- Insert emission factors (baseline: car = 0.171 kg CO₂/km)
INSERT INTO transport_emission_factors (mode, co2_per_km, description) VALUES
  ('walking', 0.000, 'Zero emissions - full carbon savings'),
  ('bicycle', 0.000, 'Zero emissions - full carbon savings'),
  ('bus', 0.089, 'Public transport - 48% less than car'),
  ('ev', 0.053, 'Electric vehicle - 69% less than car'),
  ('carpool', 0.057, 'Shared ride - 67% less than car (4 people avg)'),
  ('metro', 0.041, 'Metro rail - 76% less than car'),
  ('e-rickshaw', 0.035, 'Electric rickshaw - 80% less than car'),
  ('car', 0.171, 'Baseline emission standard')
ON CONFLICT (mode) DO NOTHING;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_travel_logs_user_id ON travel_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_travel_logs_date ON travel_logs(travel_date);
CREATE INDEX IF NOT EXISTS idx_profiles_block ON profiles(campus_block);

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE travel_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE transport_emission_factors ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Public can view leaderboard profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

-- Travel logs policies
CREATE POLICY "Users can view own travel logs"
  ON travel_logs FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can insert own travel logs"
  ON travel_logs FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own travel logs"
  ON travel_logs FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete own travel logs"
  ON travel_logs FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

-- Emission factors policies (read-only for all authenticated users)
CREATE POLICY "Anyone can view emission factors"
  ON transport_emission_factors FOR SELECT
  TO authenticated
  USING (true);

-- Function to update profile totals when travel log is inserted
CREATE OR REPLACE FUNCTION update_profile_totals()
RETURNS TRIGGER AS $$
BEGIN
  UPDATE profiles
  SET 
    total_distance = total_distance + NEW.distance_km,
    total_co2_saved = total_co2_saved + NEW.co2_saved_kg,
    updated_at = now()
  WHERE id = NEW.user_id;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger for auto-updating profile totals
DROP TRIGGER IF EXISTS trigger_update_profile_totals ON travel_logs;
CREATE TRIGGER trigger_update_profile_totals
  AFTER INSERT ON travel_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_profile_totals();
