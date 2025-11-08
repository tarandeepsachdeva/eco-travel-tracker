import { useState } from 'react';
import { Routes, Route, Navigate, useLocation, Link, Outlet, useOutlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import Auth from './components/Auth';
import ProfileSetup from './components/ProfileSetup';
import Dashboard from './components/Dashboard';
import TravelLogForm from './components/TravelLogForm';
import Leaderboard from './components/Leaderboard';
import Analytics from './components/Analytics';
import { Leaf, LayoutDashboard, Plus, Trophy, BarChart3, LogOut, Menu, X } from 'lucide-react';

function AppLayout() {
  const { signOut, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();
  
  // Get active tab from path
  const activeTab = location.pathname.split('/')[1] || 'dashboard';
  
  // We don't need to store children in a variable since we're using Outlet directly

  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: LayoutDashboard },
    { id: 'log' as const, label: 'Log Travel', icon: Plus },
    { id: 'leaderboard' as const, label: 'Leaderboard', icon: Trophy },
    { id: 'analytics' as const, label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50">
      <nav className="bg-white shadow-lg sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0 flex items-center">
                <Leaf className="h-8 w-8 text-green-600" />
                <span className="ml-2 text-xl font-bold text-gray-800">Eco Travel</span>
              </div>
              <div className="hidden md:ml-6 md:flex md:space-x-8">
                {navItems.map((item) => (
                  <Link
                    key={item.id}
                    to={`/${item.id === 'dashboard' ? '' : item.id}`}
                    className={`inline-flex items-center px-1 pt-1 border-b-2 text-sm font-medium ${
                      activeTab === item.id || (item.id === 'dashboard' && location.pathname === '/')
                        ? 'border-green-500 text-gray-900'
                        : 'border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-700'
                    }`}
                  >
                    <item.icon className="h-5 w-5 mr-1.5" />
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="hidden md:ml-6 md:flex md:items-center">
              <button
                onClick={signOut}
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
              >
                <LogOut className="h-4 w-4 mr-2" />
                Sign Out
              </button>
            </div>
            <div className="-mr-2 flex items-center md:hidden">
              <button
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-green-500"
              >
                <span className="sr-only">Open main menu</span>
                {mobileMenuOpen ? (
                  <X className="block h-6 w-6" aria-hidden="true" />
                ) : (
                  <Menu className="block h-6 w-6" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile menu */}
        <div className={`${mobileMenuOpen ? 'block' : 'hidden'} md:hidden`}>
          <div className="pt-2 pb-3 space-y-1">
            {navItems.map((item) => (
              <Link
                key={item.id}
                to={`/${item.id === 'dashboard' ? '' : item.id}`}
                className={`w-full text-left group flex items-center px-3 py-2 text-base font-medium rounded-md ${
                  activeTab === item.id || (item.id === 'dashboard' && location.pathname === '/')
                    ? 'bg-green-50 border-green-500 text-green-700 border-l-4'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 hover:border-gray-300 hover:border-l-4'
                }`}
                onClick={() => setMobileMenuOpen(false)}
              >
                <item.icon
                  className={`mr-3 h-6 w-6 ${
                    activeTab === item.id ? 'text-green-500' : 'text-gray-400 group-hover:text-gray-500'
                  }`}
                  aria-hidden="true"
                />
                {item.label}
              </Link>
            ))}
            <div className="pt-4 pb-3 border-t border-gray-200">
              <div className="px-4">
                <div className="text-base font-medium text-gray-800">{user?.email}</div>
                <div className="text-sm font-medium text-gray-500">Student</div>
              </div>
              <div className="mt-3 px-2 space-y-1">
                <button
                  onClick={signOut}
                  className="w-full text-left block px-3 py-2 text-base font-medium text-red-600 hover:bg-red-50 hover:text-red-900 rounded-md"
                >
                  Sign Out
                </button>
              </div>
            </div>
          </div>
        </div>
      </nav>

      <main>
        <div className="max-w-7xl mx-auto py-6 sm:px-6 lg:px-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

function AppContent() {
  const { user, profile, loading } = useAuth();
  const [refreshKey, setRefreshKey] = useState(0);
  const location = useLocation();

  const handleTravelLogSuccess = () => {
    setRefreshKey((prev) => prev + 1);
  };

  // Show loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
          <p className="text-sm text-gray-500 mt-2">Checking authentication state...</p>
        </div>
      </div>
    );
  }

  // If we're on the auth page and user is logged in, redirect to home
  if ((location.pathname === '/login' || location.pathname === '/signup') && user) {
    return <Navigate to="/" replace />;
  }

  // If we're not on the auth page and user is not logged in, redirect to login
  if (!user && !['/login', '/signup'].includes(location.pathname)) {
    return <Navigate to="/login" replace />;
  }

  // If user is logged in but hasn't completed profile, redirect to profile setup
  if (user && !profile?.campus_block && location.pathname !== '/profile-setup') {
    return <Navigate to="/profile-setup" replace />;
  }

  // If user is logged in and has completed profile but is on login/signup, redirect to home
  if (user && profile?.campus_block && ['/login', '/signup', '/profile-setup'].includes(location.pathname)) {
    return <Navigate to="/" replace />;
  }

  // Main app routes
  return (
    <Routes>
      {/* Public routes */}
      <Route path="/login" element={<Auth isLogin={true} />} />
      <Route path="/signup" element={<Auth isLogin={false} />} />
      
      {/* Protected routes */}
      {user && (
        <Route element={<AppLayout />}>
        <Route path="/profile-setup" element={<ProfileSetup />} />
        <Route path="/" element={<Dashboard key={refreshKey} />} />
        <Route path="/log" element={<TravelLogForm onSuccess={handleTravelLogSuccess} />} />
        <Route path="/leaderboard" element={<Leaderboard />} />
        <Route path="/analytics" element={<Analytics />} />
      </Route>
      )}
      
      {/* Catch all */}
      <Route path="*" element={<Navigate to={user ? "/" : "/login"} replace />} />
    </Routes>
  );
}

function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}

export default App;
