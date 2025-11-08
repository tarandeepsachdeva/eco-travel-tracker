import { useState, useEffect } from 'react';
import { Profile } from '../lib/supabase';
import { getJSON } from '../lib/api';
import { Trophy, Medal, Award, TrendingUp, Users, Building2 } from 'lucide-react';

type LeaderboardEntry = Profile & {
  rank: number;
};

export default function Leaderboard() {
  const [leaders, setLeaders] = useState<LeaderboardEntry[]>([]);
  const [blockLeaders, setBlockLeaders] = useState<Record<string, LeaderboardEntry[]>>({});
  const [view, setView] = useState<'overall' | 'blocks'>('overall');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    setLoading(true);

    try {
      const rankedData = await getJSON<LeaderboardEntry[]>('/leaderboard');
      setLeaders(rankedData);

      const byBlock: Record<string, LeaderboardEntry[]> = {
        ET: [],
        MT: [],
        HM: [],
        'B.Pharma': [],
      };

      rankedData.forEach((entry) => {
        if (entry.campus_block && byBlock[entry.campus_block]) {
          byBlock[entry.campus_block].push(entry);
        }
      });

      Object.keys(byBlock).forEach((block) => {
        byBlock[block] = byBlock[block]
          .sort((a, b) => b.total_co2_saved - a.total_co2_saved)
          .map((entry, index) => ({ ...entry, rank: index + 1 }))
          .slice(0, 10);
      });

      setBlockLeaders(byBlock);
    } catch (err) {
      console.error('Failed to load leaderboard', err);
    } finally {
      setLoading(false);
    }
  };

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Trophy className="w-6 h-6 text-yellow-500" />;
    if (rank === 2) return <Medal className="w-6 h-6 text-gray-400" />;
    if (rank === 3) return <Award className="w-6 h-6 text-amber-600" />;
    return <span className="text-lg font-bold text-gray-600">#{rank}</span>;
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return 'bg-gradient-to-r from-yellow-400 to-yellow-600';
    if (rank === 2) return 'bg-gradient-to-r from-gray-300 to-gray-500';
    if (rank === 3) return 'bg-gradient-to-r from-amber-400 to-amber-600';
    return 'bg-gray-100';
  };

  const getBlockColor = (block: string) => {
    const colors: Record<string, string> = {
      ET: 'bg-blue-100 text-blue-700 border-blue-300',
      MT: 'bg-green-100 text-green-700 border-green-300',
      HM: 'bg-purple-100 text-purple-700 border-purple-300',
      'B.Pharma': 'bg-orange-100 text-orange-700 border-orange-300',
    };
    return colors[block] || 'bg-gray-100 text-gray-700 border-gray-300';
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
          <Trophy className="w-8 h-8" />
          <h2 className="text-3xl font-bold">Eco Champions</h2>
        </div>
        <p className="text-green-100">Celebrating our top eco-friendly travelers at PCTE</p>
      </div>

      <div className="flex gap-2 bg-white rounded-xl shadow-lg p-2">
        <button
          onClick={() => setView('overall')}
          className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
            view === 'overall'
              ? 'bg-green-600 text-white'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Users className="w-5 h-5 inline mr-2" />
          Overall Rankings
        </button>
        <button
          onClick={() => setView('blocks')}
          className={`flex-1 py-3 px-4 rounded-lg font-semibold transition-all ${
            view === 'blocks'
              ? 'bg-green-600 text-white'
              : 'text-gray-600 hover:bg-gray-100'
          }`}
        >
          <Building2 className="w-5 h-5 inline mr-2" />
          Block-wise Rankings
        </button>
      </div>

      {view === 'overall' && (
        <div className="bg-white rounded-xl shadow-lg p-6">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-green-600" />
            Top 20 Eco-Friendly Travelers
          </h3>

          {leaders.length === 0 ? (
            <p className="text-center text-gray-500 py-8">
              No data yet. Be the first to log your eco-friendly travels!
            </p>
          ) : (
            <div className="space-y-3">
              {leaders.slice(0, 20).map((leader) => (
                <div
                  key={leader.id}
                  className={`flex items-center justify-between p-4 rounded-lg transition-all ${getRankBadge(
                    leader.rank
                  )} ${leader.rank <= 3 ? 'text-white' : 'hover:bg-gray-50'}`}
                >
                  <div className="flex items-center gap-4 flex-1">
                    <div className="flex items-center justify-center w-12 h-12">
                      {getRankIcon(leader.rank)}
                    </div>
                    <div className="flex-1">
                      <p className={`font-bold ${leader.rank <= 3 ? 'text-white' : 'text-gray-800'}`}>
                        {leader.full_name}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        {leader.student_id && (
                          <span className={`text-sm ${leader.rank <= 3 ? 'text-white/90' : 'text-gray-600'}`}>
                            {leader.student_id}
                          </span>
                        )}
                        {leader.campus_block && (
                          <span
                            className={`text-xs px-2 py-1 rounded border ${
                              leader.rank <= 3
                                ? 'bg-white/20 text-white border-white/30'
                                : getBlockColor(leader.campus_block)
                            }`}
                          >
                            {leader.campus_block} Block
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className={`text-2xl font-bold ${leader.rank <= 3 ? 'text-white' : 'text-green-600'}`}>
                      {leader.total_co2_saved.toFixed(2)} kg
                    </p>
                    <p className={`text-sm ${leader.rank <= 3 ? 'text-white/90' : 'text-gray-600'}`}>
                      {leader.total_distance.toFixed(1)} km
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'blocks' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {Object.entries(blockLeaders).map(([block, leaders]) => (
            <div key={block} className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <Building2 className="w-6 h-6 text-green-600" />
                {block} Block Champions
              </h3>

              {leaders.length === 0 ? (
                <p className="text-center text-gray-500 py-8 text-sm">
                  No data for this block yet
                </p>
              ) : (
                <div className="space-y-2">
                  {leaders.map((leader) => (
                    <div
                      key={leader.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="flex items-center justify-center w-8">
                          {leader.rank <= 3 ? (
                            getRankIcon(leader.rank)
                          ) : (
                            <span className="text-sm font-bold text-gray-500">#{leader.rank}</span>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-800 text-sm">{leader.full_name}</p>
                          {leader.student_id && (
                            <p className="text-xs text-gray-500">{leader.student_id}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-green-600">{leader.total_co2_saved.toFixed(2)} kg</p>
                        <p className="text-xs text-gray-500">{leader.total_distance.toFixed(1)} km</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
