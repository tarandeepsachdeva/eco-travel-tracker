import { useState, useEffect } from 'react';
import { supabase, TravelLog } from '../lib/supabase';
import { getJSON } from '../lib/api';
import { useAuth } from '../contexts/AuthContext';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line, Bar, Doughnut } from 'react-chartjs-2';
import { BarChart3, TrendingUp, PieChart } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

export default function Analytics() {
  const { profile } = useAuth();
  const [trips, setTrips] = useState<TravelLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'year'>('month');
  const [campusSummary, setCampusSummary] = useState<{ totalDistance: number; totalCo2Saved: number; totalTrips: number } | null>(null);

  useEffect(() => {
    if (profile) {
      loadTrips();
    }
  }, [profile, timeRange]);

  const loadTrips = async () => {
    if (!profile) return;

    setLoading(true);

    const daysAgo = timeRange === 'week' ? 7 : timeRange === 'month' ? 30 : 365;
    const startDate = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000)
      .toISOString()
      .split('T')[0];

    const { data } = await supabase
      .from('travel_logs')
      .select('*')
      .eq('user_id', profile.id)
      .gte('travel_date', startDate)
      .order('travel_date', { ascending: true });

    if (data) setTrips(data);

    // Load campus-wide summary from backend API
    const endDate = new Date().toISOString().split('T')[0];
    try {
      const campus = await getJSON<{ totalDistance: number; totalCo2Saved: number; totalTrips: number }>(
        `/analytics/campus?start_date=${startDate}&end_date=${endDate}`
      );
      setCampusSummary({
        totalDistance: campus.totalDistance,
        totalCo2Saved: campus.totalCo2Saved,
        totalTrips: campus.totalTrips,
      });
    } catch {
      setCampusSummary(null);
    }

    setLoading(false);
  };

  const getDailyData = () => {
    const dailyStats: Record<string, { distance: number; co2: number }> = {};

    trips.forEach((trip) => {
      const date = trip.travel_date;
      if (!dailyStats[date]) {
        dailyStats[date] = { distance: 0, co2: 0 };
      }
      dailyStats[date].distance += Number(trip.distance_km);
      dailyStats[date].co2 += Number(trip.co2_saved_kg);
    });

    const dates = Object.keys(dailyStats).sort();
    const distances = dates.map((date) => dailyStats[date].distance);
    const co2Values = dates.map((date) => dailyStats[date].co2);

    return { dates, distances, co2Values };
  };

  const getTransportModeData = () => {
    const modeStats: Record<string, { count: number; co2: number }> = {};

    trips.forEach((trip) => {
      const mode = trip.transport_mode;
      if (!modeStats[mode]) {
        modeStats[mode] = { count: 0, co2: 0 };
      }
      modeStats[mode].count += 1;
      modeStats[mode].co2 += Number(trip.co2_saved_kg);
    });

    return modeStats;
  };

  const { dates, distances, co2Values } = getDailyData();
  const modeStats = getTransportModeData();

  const lineChartData = {
    labels: dates.map((date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
    datasets: [
      {
        label: 'CO₂ Saved (kg)',
        data: co2Values,
        borderColor: 'rgb(34, 197, 94)',
        backgroundColor: 'rgba(34, 197, 94, 0.1)',
        tension: 0.4,
      },
    ],
  };

  const barChartData = {
    labels: dates.map((date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })),
    datasets: [
      {
        label: 'Distance (km)',
        data: distances,
        backgroundColor: 'rgba(59, 130, 246, 0.6)',
        borderColor: 'rgb(59, 130, 246)',
        borderWidth: 1,
      },
    ],
  };

  const modeLabels = Object.keys(modeStats).map((mode) => mode.replace('-', ' ').toUpperCase());
  const modeCounts = Object.values(modeStats).map((stat) => stat.count);

  const doughnutData = {
    labels: modeLabels,
    datasets: [
      {
        label: 'Trips by Mode',
        data: modeCounts,
        backgroundColor: [
          'rgba(34, 197, 94, 0.8)',
          'rgba(59, 130, 246, 0.8)',
          'rgba(234, 179, 8, 0.8)',
          'rgba(239, 68, 68, 0.8)',
          'rgba(168, 85, 247, 0.8)',
          'rgba(236, 72, 153, 0.8)',
          'rgba(249, 115, 22, 0.8)',
        ],
        borderWidth: 2,
        borderColor: '#fff',
      },
    ],
  };

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
      },
    },
    scales: {
      y: {
        beginAtZero: true,
      },
    },
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'right' as const,
      },
    },
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-green-600 to-emerald-600 rounded-xl shadow-lg p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <BarChart3 className="w-8 h-8" />
          <h2 className="text-3xl font-bold">Travel Analytics</h2>
        </div>
        <p className="text-green-100">Visualize your eco-friendly journey</p>
        {campusSummary && (
          <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div className="bg-white/10 rounded-lg p-3">
              <p className="uppercase text-white/80">Campus Trips</p>
              <p className="text-2xl font-bold">{campusSummary.totalTrips}</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3">
              <p className="uppercase text-white/80">Campus CO₂ Saved</p>
              <p className="text-2xl font-bold">{campusSummary.totalCo2Saved.toFixed(1)} kg</p>
            </div>
            <div className="bg-white/10 rounded-lg p-3">
              <p className="uppercase text-white/80">Campus Distance</p>
              <p className="text-2xl font-bold">{campusSummary.totalDistance.toFixed(1)} km</p>
            </div>
          </div>
        )}
      </div>

      <div className="flex gap-2 bg-white rounded-xl shadow-lg p-2">
        <button
          onClick={() => setTimeRange('week')}
          className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all ${
            timeRange === 'week' ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Last 7 Days
        </button>
        <button
          onClick={() => setTimeRange('month')}
          className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all ${
            timeRange === 'month' ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Last 30 Days
        </button>
        <button
          onClick={() => setTimeRange('year')}
          className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all ${
            timeRange === 'year' ? 'bg-green-600 text-white' : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          Last Year
        </button>
      </div>

      {trips.length === 0 ? (
        <div className="bg-white rounded-xl shadow-lg p-12 text-center">
          <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 text-lg">No travel data available for the selected period</p>
          <p className="text-gray-400 text-sm mt-2">Start logging your trips to see analytics</p>
        </div>
      ) : (
        <>
          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <h3 className="text-xl font-bold text-gray-800">CO₂ Savings Over Time</h3>
            </div>
            <div className="h-80">
              <Line data={lineChartData} options={chartOptions} />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-blue-600" />
              <h3 className="text-xl font-bold text-gray-800">Daily Distance Traveled</h3>
            </div>
            <div className="h-80">
              <Bar data={barChartData} options={chartOptions} />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <div className="flex items-center gap-2 mb-4">
              <PieChart className="w-5 h-5 text-purple-600" />
              <h3 className="text-xl font-bold text-gray-800">Travel Mode Distribution</h3>
            </div>
            <div className="h-80">
              <Doughnut data={doughnutData} options={doughnutOptions} />
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-xl font-bold text-gray-800 mb-4">Transport Mode Statistics</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {Object.entries(modeStats).map(([mode, stats]) => (
                <div key={mode} className="p-4 bg-gray-50 rounded-lg">
                  <p className="font-semibold text-gray-800 capitalize mb-2">
                    {mode.replace('-', ' ')}
                  </p>
                  <div className="space-y-1 text-sm text-gray-600">
                    <p>Trips: <span className="font-bold text-gray-800">{stats.count}</span></p>
                    <p>CO₂ Saved: <span className="font-bold text-green-600">{stats.co2.toFixed(2)} kg</span></p>
                    <p>Avg per Trip: <span className="font-bold text-blue-600">{(stats.co2 / stats.count).toFixed(3)} kg</span></p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
