import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, MapPin, Calendar, Gauge } from 'lucide-react';

interface TravelLogFormProps {
  onSuccess: () => void;
}

const CAMPUS_BLOCKS = [
  { value: 'ET', label: 'ET Block (Engineering & Technology)' },
  { value: 'MT', label: 'MT Block (Management & Technology)' },
  { value: 'HM', label: 'HM Block (Hotel Management)' },
  { value: 'B.Pharma', label: 'B.Pharma Block (Pharmacy)' },
];

const TRANSPORT_MODES = [
  { value: 'walking', label: 'Walking', icon: '🚶' },
  { value: 'bicycle', label: 'Bicycle', icon: '🚴' },
  { value: 'bus', label: 'Bus', icon: '🚌' },
  { value: 'metro', label: 'Metro', icon: '🚇' },
  { value: 'carpool', label: 'Carpool', icon: '🚗' },
  { value: 'ev', label: 'Electric Vehicle', icon: '⚡' },
  { value: 'e-rickshaw', label: 'E-Rickshaw', icon: '🛺' },
];

export default function TravelLogForm({ onSuccess }: TravelLogFormProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [emissionFactors, setEmissionFactors] = useState<Record<string, number>>({});

  const [formData, setFormData] = useState({
    travel_date: new Date().toISOString().split('T')[0],
    transport_mode: 'walking',
    from_location: '',
    to_location: 'ET',
    distance_km: '',
  });

  useEffect(() => {
    loadEmissionFactors();
  }, []);

  const loadEmissionFactors = async () => {
    const { data } = await supabase
      .from('transport_emission_factors')
      .select('mode, co2_per_km');

    if (data) {
      const factors = data.reduce((acc, item) => {
        acc[item.mode] = item.co2_per_km;
        return acc;
      }, {} as Record<string, number>);
      setEmissionFactors(factors);
    }
  };

  const calculateCO2Saved = (mode: string, distance: number): number => {
    const carEmission = emissionFactors['car'] || 0.171;
    const modeEmission = emissionFactors[mode] || 0;
    return (carEmission - modeEmission) * distance;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    setLoading(true);
    setError('');

    try {
      const distance = parseFloat(formData.distance_km);
      if (isNaN(distance) || distance <= 0) {
        setError('Please enter a valid distance');
        setLoading(false);
        return;
      }

      const co2Saved = calculateCO2Saved(formData.transport_mode, distance);

      const { error: insertError } = await supabase
        .from('travel_logs')
        .insert({
          user_id: user.id,
          travel_date: formData.travel_date,
          transport_mode: formData.transport_mode,
          from_location: formData.from_location || null,
          to_location: `${formData.to_location} Block`,
          distance_km: distance,
          co2_saved_kg: co2Saved,
        });

      if (insertError) {
        setError(insertError.message);
      } else {
        setFormData({
          travel_date: new Date().toISOString().split('T')[0],
          transport_mode: 'walking',
          from_location: '',
          to_location: 'ET',
          distance_km: '',
        });
        onSuccess();
      }
    } catch {
      setError('Failed to log travel');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-lg p-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="bg-green-100 p-2 rounded-lg">
          <Plus className="w-6 h-6 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-800">Log Your Travel</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Calendar className="w-4 h-4 inline mr-1" />
              Travel Date
            </label>
            <input
              type="date"
              value={formData.travel_date}
              onChange={(e) => setFormData({ ...formData, travel_date: e.target.value })}
              max={new Date().toISOString().split('T')[0]}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Gauge className="w-4 h-4 inline mr-1" />
              Distance (km)
            </label>
            <input
              type="number"
              step="0.1"
              min="0.1"
              value={formData.distance_km}
              onChange={(e) => setFormData({ ...formData, distance_km: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="e.g., 5.2"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Transport Mode
          </label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {TRANSPORT_MODES.map((mode) => (
              <button
                key={mode.value}
                type="button"
                onClick={() => setFormData({ ...formData, transport_mode: mode.value })}
                className={`p-3 rounded-lg border-2 transition-all ${
                  formData.transport_mode === mode.value
                    ? 'border-green-500 bg-green-50'
                    : 'border-gray-200 hover:border-green-300'
                }`}
              >
                <div className="text-2xl mb-1">{mode.icon}</div>
                <div className="text-xs font-medium text-gray-700">{mode.label}</div>
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 inline mr-1" />
            From Location (Optional)
          </label>
          <input
            type="text"
            value={formData.from_location}
            onChange={(e) => setFormData({ ...formData, from_location: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            placeholder="e.g., Home, Hostel"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            <MapPin className="w-4 h-4 inline mr-1" />
            To Campus Block
          </label>
          <select
            value={formData.to_location}
            onChange={(e) => setFormData({ ...formData, to_location: e.target.value })}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            required
          >
            {CAMPUS_BLOCKS.map((block) => (
              <option key={block.value} value={block.value}>
                {block.label}
              </option>
            ))}
          </select>
        </div>

        {formData.distance_km && (
          <div className="bg-green-50 border border-green-200 rounded-lg p-4">
            <p className="text-sm text-green-800">
              Estimated CO₂ Saved: <strong>{calculateCO2Saved(formData.transport_mode, parseFloat(formData.distance_km)).toFixed(3)} kg</strong>
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Logging...' : 'Log Travel'}
        </button>
      </form>
    </div>
  );
}
