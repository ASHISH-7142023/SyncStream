import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { WebRTCProvider } from './context/WebRTCContext';
import { VoiceLoungeProvider } from './context/VoiceLoungeContext';
import { NotificationProvider } from './context/NotificationContext';
import { ToastProvider } from './context/ToastContext';
import SystemStatusBanner from './components/ui/SystemStatusBanner';

// Layout wrappers
import PublicLayout from './layouts/PublicLayout';
import AppLayout from './layouts/AppLayout';

// Lazy-loaded Page components for route-level code splitting
const LandingPage = lazy(() => import('./pages/LandingPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const RoomsPage = lazy(() => import('./pages/RoomsPage'));
const RoomChatPage = lazy(() => import('./pages/RoomChatPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const FriendsPage = lazy(() => import('./pages/FriendsPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const DocsPage = lazy(() => import('./pages/DocsPage'));
const InvitePage = lazy(() => import('./pages/InvitePage'));

const RouteLoader = () => (
  <div className="min-h-screen bg-[#09090B] flex flex-col justify-center items-center gap-3">
    <div className="w-7 h-7 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
    <span className="text-xs text-[#94A3B8]">Loading view...</span>
  </div>
);

const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[#09090B] flex flex-col justify-center items-center gap-4">
        <div className="w-8 h-8 border-4 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
        <span className="text-xs text-[#94A3B8]">Resuming your session...</span>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

// Main routing configuration and layout provider hierarchy
function AppContent() {
  return (
    <Router>
      <Suspense fallback={<RouteLoader />}>
        <Routes>
        {/* Unauthenticated routes inside PublicLayout */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/docs" element={<DocsPage />} />
        </Route>
        
        {/* Authenticated routes inside AppLayout sharing SocketProvider */}
        <Route element={
          <ProtectedRoute>
            <SocketProvider>
              <VoiceLoungeProvider>
                <WebRTCProvider>
                  <NotificationProvider>
                    <AppLayout />
                  </NotificationProvider>
                </WebRTCProvider>
              </VoiceLoungeProvider>
            </SocketProvider>
          </ProtectedRoute>
        }>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/rooms" element={<RoomsPage />} />
          <Route path="/rooms/:roomId" element={<RoomChatPage />} />
          <Route path="/invite/:roomId" element={<InvitePage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/friends" element={<FriendsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Router>
  );
}

function App() {
  React.useEffect(() => {
    const savedTheme = localStorage.getItem('app-theme') || 'default';
    document.documentElement.setAttribute('data-theme', savedTheme);
  }, []);

  return (
    <ToastProvider>
      <AuthProvider>
        <SystemStatusBanner />
        <AppContent />
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;

