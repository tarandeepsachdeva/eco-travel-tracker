import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { Building2, BookOpen } from 'lucide-react';
import type { Profile } from '../lib/supabase';
import { useNavigate } from 'react-router-dom';

export default function ProfileSetup() {
  const { updateProfile } = useAuth();
  const [formData, setFormData] = useState({
    department: '',
    campus_block: 'ET',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      console.log('Submitting profile data:', formData);
      
      // Ensure we have the required fields
      if (!formData.campus_block) {
        throw new Error('Please select a campus block');
      }
      
      // Update the profile
      await updateProfile({
        ...formData,
        // Ensure we're only sending valid profile fields
        department: formData.department || null,
        campus_block: formData.campus_block
      });
      
      console.log('Profile update successful, redirecting to dashboard...');
      
      // Redirect to dashboard after successful update
      navigate('/');
    } catch (err) {
      const error = err as Error;
      console.error('Profile update error:', error);
      setError(error.message || 'Failed to update profile. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8">
        <div className="text-center mb-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Complete Your Profile</h2>
          <p className="text-gray-600">Help us personalize your experience</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <BookOpen className="w-4 h-4 inline mr-1" />
              Department (Optional)
            </label>
            <input
              type="text"
              value={formData.department}
              onChange={(e) => setFormData({ ...formData, department: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="e.g., Computer Science & Engineering"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Building2 className="w-4 h-4 inline mr-1" />
              Your Campus Block
            </label>
            <select
              value={formData.campus_block}
              onChange={(e) => setFormData({ ...formData, campus_block: e.target.value })}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="ET">ET Block - Engineering & Technology</option>
              <option value="MT">MT Block - Management & Technology</option>
              <option value="HM">HM Block - Hotel Management</option>
              <option value="B.Pharma">B.Pharma Block - Pharmacy</option>
            </select>
          </div>

          {error && (
            <div className="p-3 bg-red-50 text-red-700 rounded-lg text-sm">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  );
}
