import { useState, useEffect } from 'react';
import { supabase, TravelLog, Profile } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Leaf, TrendingUp, Route, Calendar, Edit2, Building2 } from 'lucide-react';

interface Stats {
  today: { distance: number; co2: number; trips: number };
  week: { distance: number; co2: number; trips: number };
  month: { distance: number; co2: number; trips: number };
  total: { distance: number; co2: number; trips: number };
}

export default function Dashboard() {
  const { profile, updateProfile } = useAuth();
  const [stats, setStats] = useState<Stats>({
    today: { distance: 0, co2: 0, trips: 0 },
    week: { distance: 0, co2: 0, trips: 0 },
    month: { distance: 0, co2: 0, trips: 0 },
    total: { distance: 0, co2: 0, trips: 0 },
  });
  const [recentTrips, setRecentTrips] = useState<TravelLog[]>([]);
  const [editingProfile, setEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({
    department: profile?.department || '',
    campus_block: profile?.campus_block || 'ET',
  });

  useEffect(() => {
    if (profile) {
      loadStats();
      loadRecentTrips();
    }
  }, [profile]);

  const loadStats = async () => {
    if (!profile) return;

    const today = new Date().toISOString().split('T')[0];
    const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const monthAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const { data: allTrips } = await supabase
      .from('travel_logs')
      .select('*')
      .eq('user_id', profile.id)
      .order('travel_date', { ascending: false });

    if (allTrips) {
      const todayTrips = allTrips.filter(t => t.travel_date === today);
      const weekTrips = allTrips.filter(t => t.travel_date >= weekAgo);
      const monthTrips = allTrips.filter(t => t.travel_date >= monthAgo);

      setStats({
        today: calculatePeriodStats(todayTrips),
        week: calculatePeriodStats(weekTrips),
        month: calculatePeriodStats(monthTrips),
        total: {
          distance: profile.total_distance,
          co2: profile.total_co2_saved,
          trips: allTrips.length,
        },
      });
    }
  };

  const calculatePeriodStats = (trips: TravelLog[]) => ({
    distance: trips.reduce((sum, t) => sum + Number(t.distance_km), 0),
    co2: trips.reduce((sum, t) => sum + Number(t.co2_saved_kg), 0),
    trips: trips.length,
  });

  const loadRecentTrips = async () => {
    if (!profile) return;

    const { data } = await supabase
      .from('travel_logs')
      .select('*')
      .eq('user_id', profile.id)
      .order('travel_date', { ascending: false })
      .limit(5);

    if (data) setRecentTrips(data);
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateProfile(profileForm as Partial<Profile>);
    setEditingProfile(false);
  };

  const getTransportIcon = (mode: string) => {
    const icons: Record<string, string> = {
      walking: '🚶',
      bicycle: '🚴',
      bus: '🚌',
      metro: '🚇',
      carpool: '🚗',
      ev: '⚡',
      'e-rickshaw': '🛺',
    };
    return icons[mode] || '🚗';
  };

  const equivalentTrees = (stats.total.co2 / 21).toFixed(1);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-3xl font-bold mb-2">Welcome back, {profile?.full_name}!</h2>
            <p className="text-green-100">
              {profile?.student_id && `Student ID: ${profile.student_id}`}
            </p>
          </div>
          <button
            onClick={() => setEditingProfile(true)}
            className="bg-white/20 hover:bg-white/30 p-2 rounded-lg transition-colors"
          >
            <Edit2 className="w-5 h-5" />
          </button>
        </div>

        {profile?.department && (
          <div className="flex items-center gap-2 text-green-100">
            <Building2 className="w-4 h-4" />
            <span>{profile.department} {profile.campus_block && `• ${profile.campus_block} Block`}</span>
          </div>
        )}
      </div>

      {editingProfile && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold mb-4">Update Profile</h3>
          <form onSubmit={handleProfileUpdate} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Department
              </label>
              <input
                type="text"
                value={profileForm.department}
                onChange={(e) => setProfileForm({ ...profileForm, department: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                placeholder="e.g., Computer Science"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Campus Block
              </label>
              <select
                value={profileForm.campus_block}
                onChange={(e) => setProfileForm({ ...profileForm, campus_block: e.target.value as 'ET' | 'MT' | 'HM' | 'B.Pharma' })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
              >
                <option value="ET">ET Block</option>
                <option value="MT">MT Block</option>
                <option value="HM">HM Block</option>
                <option value="B.Pharma">B.Pharma Block</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 transition-colors"
              >
                Save Changes
              </button>
              <button
                type="button"
                onClick={() => setEditingProfile(false)}
                className="flex-1 bg-gray-200 text-gray-700 py-2 rounded-lg hover:bg-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Today"
          distance={stats.today.distance}
          co2={stats.today.co2}
          trips={stats.today.trips}
          icon={<Calendar className="w-6 h-6" />}
          color="blue"
        />
        <StatCard
          title="This Week"
          distance={stats.week.distance}
          co2={stats.week.co2}
          trips={stats.week.trips}
          icon={<TrendingUp className="w-6 h-6" />}
          color="green"
        />
        <StatCard
          title="This Month"
          distance={stats.month.distance}
          co2={stats.month.co2}
          trips={stats.month.trips}
          icon={<Route className="w-6 h-6" />}
          color="orange"
        />
        <StatCard
          title="All Time"
          distance={stats.total.distance}
          co2={stats.total.co2}
          trips={stats.total.trips}
          icon={<Leaf className="w-6 h-6" />}
          color="emerald"
        />
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-green-100 p-2 rounded-lg">
            <Leaf className="w-6 h-6 text-green-600" />
          </div>
          <div>
            <h3 className="text-xl font-bold text-gray-800">Environmental Impact</h3>
            <p className="text-sm text-gray-600">Your contribution to a greener campus</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <div className="text-4xl mb-2">🌳</div>
            <div className="text-3xl font-bold text-green-600">{equivalentTrees}</div>
            <p className="text-sm text-gray-600 mt-1">Trees Worth of CO₂ Saved</p>
            <p className="text-xs text-gray-500 mt-1">(1 tree absorbs ~21kg CO₂/year)</p>
          </div>

          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <div className="text-4xl mb-2">🚗</div>
            <div className="text-3xl font-bold text-blue-600">
              {(stats.total.distance * 0.171).toFixed(1)}
            </div>
            <p className="text-sm text-gray-600 mt-1">kg CO₂ Avoided</p>
            <p className="text-xs text-gray-500 mt-1">(vs. driving alone)</p>
          </div>

          <div className="text-center p-4 bg-amber-50 rounded-lg">
            <div className="text-4xl mb-2">⛽</div>
            <div className="text-3xl font-bold text-amber-600">
              {(stats.total.distance / 15).toFixed(1)}
            </div>
            <p className="text-sm text-gray-600 mt-1">Liters of Fuel Saved</p>
            <p className="text-xs text-gray-500 mt-1">(avg. 15 km/L)</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-lg p-6">
        <h3 className="text-xl font-bold text-gray-800 mb-4">Recent Trips</h3>
        {recentTrips.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No trips logged yet. Start tracking your eco-friendly travels!</p>
        ) : (
          <div className="space-y-3">
            {recentTrips.map((trip) => (
              <div key={trip.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="text-3xl">{getTransportIcon(trip.transport_mode)}</div>
                  <div>
                    <p className="font-medium text-gray-800 capitalize">
                      {trip.transport_mode.replace('-', ' ')}
                    </p>
                    <p className="text-sm text-gray-600">
                      {trip.from_location ? `${trip.from_location} → ` : ''}{trip.to_location}
                    </p>
                    <p className="text-xs text-gray-500">{new Date(trip.travel_date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-green-600">{Number(trip.co2_saved_kg).toFixed(3)} kg</p>
                  <p className="text-sm text-gray-600">{Number(trip.distance_km).toFixed(1)} km</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

interface StatCardProps {
  title: string;
  distance: number;
  co2: number;
  trips: number;
  icon: React.ReactNode;
  color: 'blue' | 'green' | 'orange' | 'emerald';
}

function StatCard({ title, distance, co2, trips, icon, color }: StatCardProps) {
  const colorClasses = {
    blue: 'bg-blue-100 text-blue-600',
    green: 'bg-green-100 text-green-600',
    orange: 'bg-orange-100 text-orange-600',
    emerald: 'bg-emerald-100 text-emerald-600',
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-gray-600 font-medium">{title}</h3>
        <div className={`p-2 rounded-lg ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
      <div className="space-y-2">
        <div>
          <p className="text-2xl font-bold text-gray-800">{distance.toFixed(1)} km</p>
          <p className="text-xs text-gray-500">Distance Traveled</p>
        </div>
        <div>
          <p className="text-xl font-bold text-green-600">{co2.toFixed(2)} kg</p>
          <p className="text-xs text-gray-500">CO₂ Saved</p>
        </div>
        <div>
          <p className="text-lg font-semibold text-gray-700">{trips} trips</p>
        </div>
      </div>
    </div>
  );
}
