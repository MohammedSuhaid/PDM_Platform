import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ThemeProvider } from './context/ThemeContext';
import Navbar from './components/Navbar';
import CommandPalette from './components/CommandPalette';
import MobileBottomNav from './components/MobileBottomNav';
import ErrorBoundary from './components/ErrorBoundary';
import HomePage from './pages/HomePage';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import SocialFeedPage from './pages/SocialFeedPage';
import ReelsPage from './pages/ReelsPage';
import NetworkPage from './pages/NetworkPage';
import UserTimelinePage from './pages/UserTimelinePage';
import BrowsePage from './pages/BrowsePage';
import MessagingPage from './pages/MessagingPage';
import TutoringPage from './pages/TutoringPage';
import TutoringDiscoveryPage from './pages/TutoringDiscoveryPage';
import PublicProfilePage from './pages/PublicProfilePage';
import CalendarPage from './pages/CalendarPage';
import SessionCalendarPage from './pages/SessionCalendarPage';
import ExamPage from './pages/ExamPage';
import LiveExamRoomPage from './pages/LiveExamRoomPage';
import InvigilatorDashboardPage from './pages/InvigilatorDashboardPage';
import PrivilegeShopPage from './pages/PrivilegeShopPage';
import AnalyticsDashboardPage from './pages/AnalyticsDashboardPage';
import AdminModerationPage from './pages/AdminModerationPage';
import TutoringRoomPage from './pages/TutoringRoomPage';

function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user || user.role !== 'admin') return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <ThemeProvider>
      <AuthProvider>
        <ToastProvider>
          <BrowserRouter>
            <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
              <Navbar onOpenCommandPalette={() => setCommandPaletteOpen(true)} />
              <CommandPalette isOpen={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />
              <main style={{ flex: 1 }}>
                <ErrorBoundary>
                  <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/feed" element={<SocialFeedPage />} />
                  <Route path="/reels" element={<ReelsPage />} />
                  <Route path="/explanations" element={<BrowsePage />} />

                  {/* Protected Routes */}
                  <Route path="/network" element={<ProtectedRoute><NetworkPage /></ProtectedRoute>} />
                  <Route path="/timeline" element={<ProtectedRoute><UserTimelinePage /></ProtectedRoute>} />
                  <Route path="/profile" element={<ProtectedRoute><UserTimelinePage /></ProtectedRoute>} />
                  <Route path="/profile/edit" element={<ProtectedRoute><UserTimelinePage /></ProtectedRoute>} />
                  <Route path="/profile/:id" element={<ProtectedRoute><PublicProfilePage /></ProtectedRoute>} />
                  <Route path="/users/:id" element={<ProtectedRoute><PublicProfilePage /></ProtectedRoute>} />
                  <Route path="/messages" element={<ProtectedRoute><MessagingPage /></ProtectedRoute>} />
                  <Route path="/tutoring" element={<ProtectedRoute><TutoringPage /></ProtectedRoute>} />
                  <Route path="/tutoring/room/:id" element={<ProtectedRoute><TutoringRoomPage /></ProtectedRoute>} />
                  <Route path="/tutoring/session/:id" element={<ProtectedRoute><TutoringRoomPage /></ProtectedRoute>} />
                  <Route path="/discovery" element={<ProtectedRoute><TutoringDiscoveryPage /></ProtectedRoute>} />
                  <Route path="/tutoring/discovery" element={<ProtectedRoute><TutoringDiscoveryPage /></ProtectedRoute>} />
                  <Route path="/calendar" element={<ProtectedRoute><CalendarPage /></ProtectedRoute>} />
                  <Route path="/sessions/calendar" element={<ProtectedRoute><SessionCalendarPage /></ProtectedRoute>} />
                  <Route path="/tutoring/calendar" element={<ProtectedRoute><SessionCalendarPage /></ProtectedRoute>} />
                  <Route path="/exams" element={<ProtectedRoute><ExamPage /></ProtectedRoute>} />
                  <Route path="/exams/:id/room" element={<ProtectedRoute><LiveExamRoomPage /></ProtectedRoute>} />
                  <Route path="/exams/:id/live" element={<ProtectedRoute><LiveExamRoomPage /></ProtectedRoute>} />
                  <Route path="/exams/dashboard" element={<ProtectedRoute><InvigilatorDashboardPage /></ProtectedRoute>} />
                  <Route path="/exams/invigilator" element={<ProtectedRoute><InvigilatorDashboardPage /></ProtectedRoute>} />
                  <Route path="/exams/:id/proctor" element={<ProtectedRoute><InvigilatorDashboardPage /></ProtectedRoute>} />
                  <Route path="/shop" element={<ProtectedRoute><PrivilegeShopPage /></ProtectedRoute>} />
                  <Route path="/tokens" element={<ProtectedRoute><PrivilegeShopPage /></ProtectedRoute>} />
                  <Route path="/analytics" element={<ProtectedRoute><AnalyticsDashboardPage /></ProtectedRoute>} />

                  {/* Admin Routes */}
                  <Route path="/admin" element={<AdminRoute><AdminModerationPage /></AdminRoute>} />
                </Routes>
                </ErrorBoundary>
              </main>
              <MobileBottomNav />
            </div>
          </BrowserRouter>
        </ToastProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
