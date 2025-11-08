/*
  # Enhanced Features for PCTE Eco Travel Tracker
  
  1. New Tables
    - achievements: Badge definitions
    - user_achievements: Track unlocked achievements
    - challenges: Monthly/weekly challenges
    - challenge_participants: User participation in challenges
    - admin_roles: Admin access control
    - notifications: In-app notifications
    - department_stats: Aggregated department statistics
    - travel_log_reports: Flag suspicious logs for admin review
  
  2. Enhanced Features
    - Gamification (achievements, badges, streaks)
    - Challenge system
    - Admin moderation
    - Department competitions
    - Notification system
*/

-- ============================================
-- ACHIEVEMENTS SYSTEM
-- ============================================

CREATE TABLE IF NOT EXISTS achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text UNIQUE NOT NULL,
  name text NOT NULL,
  description text NOT NULL,
  icon text, -- emoji or icon name
  requirement_type text NOT NULL CHECK (requirement_type IN ('distance', 'logs_count', 'streak', 'co2_saved', 'mode_specific', 'manual')),
  requirement_value numeric,
  requirement_mode text, -- for mode_specific achievements
  points integer DEFAULT 10,
  tier text CHECK (tier IN ('bronze', 'silver', 'gold', 'platinum')) DEFAULT 'bronze',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  achievement_id uuid NOT NULL REFERENCES achievements(id) ON DELETE CASCADE,
  unlocked_at timestamptz DEFAULT now(),
  progress numeric DEFAULT 0,
  UNIQUE(user_id, achievement_id)
);

-- ============================================
-- CHALLENGES SYSTEM
-- ============================================

CREATE TABLE IF NOT EXISTS challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  challenge_type text NOT NULL CHECK (challenge_type IN ('individual', 'department', 'campus_wide')),
  goal_type text NOT NULL CHECK (goal_type IN ('distance', 'co2_saved', 'logs_count', 'mode_usage')),
  goal_value numeric NOT NULL,
  target_mode text, -- specific transport mode if applicable
  start_date date NOT NULL,
  end_date date NOT NULL,
  prize_description text,
  is_active boolean DEFAULT true,
  created_by uuid REFERENCES profiles(id),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS challenge_participants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  challenge_id uuid NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  progress numeric DEFAULT 0,
  completed boolean DEFAULT false,
  completed_at timestamptz,
  joined_at timestamptz DEFAULT now(),
  UNIQUE(challenge_id, user_id)
);

-- ============================================
-- ADMIN SYSTEM
-- ============================================

CREATE TABLE IF NOT EXISTS admin_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('super_admin', 'moderator', 'viewer')) DEFAULT 'viewer',
  permissions jsonb DEFAULT '{"can_edit_users": false, "can_delete_logs": false, "can_create_challenges": false, "can_export_data": false}'::jsonb,
  assigned_by uuid REFERENCES profiles(id),
  assigned_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS travel_log_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  travel_log_id uuid NOT NULL REFERENCES travel_logs(id) ON DELETE CASCADE,
  reported_by uuid REFERENCES profiles(id),
  reason text,
  status text CHECK (status IN ('pending', 'approved', 'rejected')) DEFAULT 'pending',
  reviewed_by uuid REFERENCES profiles(id),
  reviewed_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES profiles(id),
  action text NOT NULL,
  target_type text, -- 'user', 'travel_log', 'challenge', etc.
  target_id uuid,
  details jsonb,
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- NOTIFICATIONS SYSTEM
-- ============================================

CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('achievement', 'challenge', 'admin', 'system', 'leaderboard')),
  title text NOT NULL,
  message text NOT NULL,
  link text,
  read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- ============================================
-- DEPARTMENT STATISTICS
-- ============================================

CREATE TABLE IF NOT EXISTS department_stats (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  department text NOT NULL,
  campus_block text CHECK (campus_block IN ('ET', 'MT', 'HM', 'B.Pharma')),
  stat_date date NOT NULL DEFAULT CURRENT_DATE,
  total_distance numeric DEFAULT 0,
  total_co2_saved numeric DEFAULT 0,
  total_logs integer DEFAULT 0,
  unique_users integer DEFAULT 0,
  top_transport_mode text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(department, campus_block, stat_date)
);

-- ============================================
-- USER STREAKS (Add to profiles)
-- ============================================

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS current_streak integer DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS longest_streak integer DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_log_date date;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS total_points integer DEFAULT 0;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_admin boolean DEFAULT false;

-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX IF NOT EXISTS idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX IF NOT EXISTS idx_challenge_participants_challenge ON challenge_participants(challenge_id);
CREATE INDEX IF NOT EXISTS idx_challenge_participants_user ON challenge_participants(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
CREATE INDEX IF NOT EXISTS idx_department_stats_date ON department_stats(stat_date);
CREATE INDEX IF NOT EXISTS idx_admin_logs_admin ON admin_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_travel_log_reports_status ON travel_log_reports(status);

-- ============================================
-- ROW LEVEL SECURITY
-- ============================================

ALTER TABLE achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenges ENABLE ROW LEVEL SECURITY;
ALTER TABLE challenge_participants ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE travel_log_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE department_stats ENABLE ROW LEVEL SECURITY;

-- Achievements: Everyone can view
CREATE POLICY "Anyone can view achievements"
  ON achievements FOR SELECT
  TO authenticated
  USING (true);

-- User achievements: Users can view their own
CREATE POLICY "Users can view own achievements"
  ON user_achievements FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can insert achievements"
  ON user_achievements FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Challenges: Everyone can view active challenges
CREATE POLICY "Anyone can view challenges"
  ON challenges FOR SELECT
  TO authenticated
  USING (true);

-- Challenge participants
CREATE POLICY "Users can view challenge participants"
  ON challenge_participants FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can join challenges"
  ON challenge_participants FOR INSERT
  TO authenticated
  WITH CHECK (user_id = auth.uid());

-- Notifications: Users can view their own
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- Department stats: Everyone can view
CREATE POLICY "Anyone can view department stats"
  ON department_stats FOR SELECT
  TO authenticated
  USING (true);

-- Admin roles: Only admins can view
CREATE POLICY "Admins can view admin roles"
  ON admin_roles FOR SELECT
  TO authenticated
  USING (EXISTS (
    SELECT 1 FROM admin_roles ar WHERE ar.user_id = auth.uid()
  ));

-- ============================================
-- INITIAL ACHIEVEMENTS DATA
-- ============================================

INSERT INTO achievements (code, name, description, icon, requirement_type, requirement_value, points, tier) VALUES
  ('first_log', 'First Step', 'Log your first eco-friendly trip', '🌱', 'logs_count', 1, 10, 'bronze'),
  ('early_bird', 'Early Bird', 'Complete 10 trips', '🐦', 'logs_count', 10, 25, 'bronze'),
  ('eco_warrior', 'Eco Warrior', 'Complete 50 trips', '⚔️', 'logs_count', 50, 100, 'silver'),
  ('century_club', '100 Club', 'Complete 100 trips', '💯', 'logs_count', 100, 250, 'gold'),
  ('distance_10k', '10km Milestone', 'Travel 10km sustainably', '🎯', 'distance', 10, 50, 'bronze'),
  ('distance_50k', '50km Champion', 'Travel 50km sustainably', '🏆', 'distance', 50, 150, 'silver'),
  ('distance_100k', '100km Legend', 'Travel 100km sustainably', '👑', 'distance', 100, 300, 'gold'),
  ('co2_saver_5', 'CO₂ Saver', 'Save 5kg of CO₂', '🌍', 'co2_saved', 5, 50, 'bronze'),
  ('co2_saver_25', 'Carbon Warrior', 'Save 25kg of CO₂', '♻️', 'co2_saved', 25, 150, 'silver'),
  ('co2_saver_100', 'Climate Hero', 'Save 100kg of CO₂', '🦸', 'co2_saved', 100, 400, 'gold'),
  ('cyclist', 'Pedal Power', 'Complete 20 trips by bicycle', '🚴', 'mode_specific', 20, 100, 'silver'),
  ('walker', 'Walking Champion', 'Complete 30 trips on foot', '🚶', 'mode_specific', 30, 80, 'silver'),
  ('streak_7', 'Week Warrior', 'Log trips for 7 consecutive days', '🔥', 'streak', 7, 100, 'silver'),
  ('streak_30', 'Month Master', 'Log trips for 30 consecutive days', '⭐', 'streak', 30, 500, 'platinum')
ON CONFLICT (code) DO NOTHING;

-- ============================================
-- FUNCTIONS & TRIGGERS
-- ============================================

-- Function to update streak when travel log is added
CREATE OR REPLACE FUNCTION update_user_streak()
RETURNS TRIGGER AS $$
DECLARE
  last_date date;
  current_date_val date;
BEGIN
  current_date_val := NEW.travel_date;
  
  SELECT last_log_date INTO last_date
  FROM profiles
  WHERE id = NEW.user_id;
  
  IF last_date IS NULL THEN
    -- First log
    UPDATE profiles
    SET current_streak = 1, 
        longest_streak = 1, 
        last_log_date = current_date_val
    WHERE id = NEW.user_id;
  ELSIF current_date_val = last_date + INTERVAL '1 day' THEN
    -- Consecutive day
    UPDATE profiles
    SET current_streak = current_streak + 1,
        longest_streak = GREATEST(longest_streak, current_streak + 1),
        last_log_date = current_date_val
    WHERE id = NEW.user_id;
  ELSIF current_date_val = last_date THEN
    -- Same day, no streak change
    UPDATE profiles
    SET last_log_date = current_date_val
    WHERE id = NEW.user_id;
  ELSE
    -- Streak broken
    UPDATE profiles
    SET current_streak = 1,
        last_log_date = current_date_val
    WHERE id = NEW.user_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_user_streak
  AFTER INSERT ON travel_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_user_streak();

-- Function to check and unlock achievements
CREATE OR REPLACE FUNCTION check_achievements()
RETURNS TRIGGER AS $$
DECLARE
  achievement_record RECORD;
  user_total_distance numeric;
  user_total_logs integer;
  user_total_co2 numeric;
  user_mode_count integer;
  user_streak integer;
BEGIN
  -- Get user stats
  SELECT total_distance, total_co2_saved, current_streak
  INTO user_total_distance, user_total_co2, user_streak
  FROM profiles
  WHERE id = NEW.user_id;
  
  SELECT COUNT(*) INTO user_total_logs
  FROM travel_logs
  WHERE user_id = NEW.user_id;
  
  -- Check all achievements
  FOR achievement_record IN 
    SELECT * FROM achievements
  LOOP
    -- Check if already unlocked
    IF NOT EXISTS (
      SELECT 1 FROM user_achievements 
      WHERE user_id = NEW.user_id 
      AND achievement_id = achievement_record.id
    ) THEN
      -- Check requirement
      IF (achievement_record.requirement_type = 'distance' AND user_total_distance >= achievement_record.requirement_value)
        OR (achievement_record.requirement_type = 'logs_count' AND user_total_logs >= achievement_record.requirement_value)
        OR (achievement_record.requirement_type = 'co2_saved' AND user_total_co2 >= achievement_record.requirement_value)
        OR (achievement_record.requirement_type = 'streak' AND user_streak >= achievement_record.requirement_value)
      THEN
        -- Unlock achievement
        INSERT INTO user_achievements (user_id, achievement_id, progress)
        VALUES (NEW.user_id, achievement_record.id, 100);
        
        -- Add points
        UPDATE profiles
        SET total_points = total_points + achievement_record.points
        WHERE id = NEW.user_id;
        
        -- Create notification
        INSERT INTO notifications (user_id, type, title, message)
        VALUES (
          NEW.user_id,
          'achievement',
          'Achievement Unlocked! 🎉',
          'You unlocked: ' || achievement_record.name || ' (+' || achievement_record.points || ' points)'
        );
      END IF;
      
      -- Check mode-specific achievements
      IF achievement_record.requirement_type = 'mode_specific' THEN
        SELECT COUNT(*) INTO user_mode_count
        FROM travel_logs
        WHERE user_id = NEW.user_id 
        AND transport_mode = achievement_record.requirement_mode;
        
        IF user_mode_count >= achievement_record.requirement_value THEN
          INSERT INTO user_achievements (user_id, achievement_id, progress)
          VALUES (NEW.user_id, achievement_record.id, 100)
          ON CONFLICT DO NOTHING;
          
          UPDATE profiles
          SET total_points = total_points + achievement_record.points
          WHERE id = NEW.user_id;
          
          INSERT INTO notifications (user_id, type, title, message)
          VALUES (
            NEW.user_id,
            'achievement',
            'Achievement Unlocked! 🎉',
            'You unlocked: ' || achievement_record.name || ' (+' || achievement_record.points || ' points)'
          );
        END IF;
      END IF;
    END IF;
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_check_achievements
  AFTER INSERT ON travel_logs
  FOR EACH ROW
  EXECUTE FUNCTION check_achievements();

-- Function to update challenge progress
CREATE OR REPLACE FUNCTION update_challenge_progress()
RETURNS TRIGGER AS $$
DECLARE
  challenge_record RECORD;
  user_progress numeric;
BEGIN
  -- Update progress for all active challenges user is participating in
  FOR challenge_record IN 
    SELECT c.*, cp.id as participant_id
    FROM challenges c
    JOIN challenge_participants cp ON cp.challenge_id = c.id
    WHERE cp.user_id = NEW.user_id
    AND c.is_active = true
    AND c.start_date <= NEW.travel_date
    AND c.end_date >= NEW.travel_date
    AND cp.completed = false
  LOOP
    user_progress := 0;
    
    -- Calculate progress based on goal type
    IF challenge_record.goal_type = 'distance' THEN
      SELECT COALESCE(SUM(distance_km), 0) INTO user_progress
      FROM travel_logs
      WHERE user_id = NEW.user_id
      AND travel_date BETWEEN challenge_record.start_date AND challenge_record.end_date
      AND (challenge_record.target_mode IS NULL OR transport_mode = challenge_record.target_mode);
      
    ELSIF challenge_record.goal_type = 'co2_saved' THEN
      SELECT COALESCE(SUM(co2_saved_kg), 0) INTO user_progress
      FROM travel_logs
      WHERE user_id = NEW.user_id
      AND travel_date BETWEEN challenge_record.start_date AND challenge_record.end_date;
      
    ELSIF challenge_record.goal_type = 'logs_count' THEN
      SELECT COALESCE(COUNT(*), 0) INTO user_progress
      FROM travel_logs
      WHERE user_id = NEW.user_id
      AND travel_date BETWEEN challenge_record.start_date AND challenge_record.end_date
      AND (challenge_record.target_mode IS NULL OR transport_mode = challenge_record.target_mode);
    END IF;
    
    -- Update progress
    UPDATE challenge_participants
    SET progress = user_progress,
        completed = (user_progress >= challenge_record.goal_value),
        completed_at = CASE 
          WHEN user_progress >= challenge_record.goal_value THEN now()
          ELSE NULL
        END
    WHERE id = challenge_record.participant_id;
    
    -- Notify if completed
    IF user_progress >= challenge_record.goal_value THEN
      INSERT INTO notifications (user_id, type, title, message)
      VALUES (
        NEW.user_id,
        'challenge',
        'Challenge Completed! 🏆',
        'You completed: ' || challenge_record.title
      )
      ON CONFLICT DO NOTHING;
    END IF;
  END LOOP;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_challenge_progress
  AFTER INSERT ON travel_logs
  FOR EACH ROW
  EXECUTE FUNCTION update_challenge_progress();

-- ============================================
-- SAMPLE CHALLENGE
-- ============================================

INSERT INTO challenges (title, description, challenge_type, goal_type, goal_value, start_date, end_date, prize_description, is_active)
VALUES (
  'Green November Challenge',
  'Save 50kg of CO₂ during November by choosing sustainable transport',
  'campus_wide',
  'co2_saved',
  50,
  '2025-11-01',
  '2025-11-30',
  'Certificate of Sustainability & Campus Recognition',
  true
)
ON CONFLICT DO NOTHING;
