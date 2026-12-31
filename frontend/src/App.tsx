import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.js';
import { SocketProvider } from './context/SocketContext.js';
import { CallProvider } from './context/CallContext.js';

import { Navbar } from './components/layout/Navbar.js';
import { Sidebar } from './components/layout/Sidebar.js';
import { CampusAIChatModal } from './components/ai/CampusAIChatModal.js';
import { WebRTCCallModal } from './components/webrtc/WebRTCCallModal.js';

import { LoginPage } from './pages/LoginPage.js';
import { RegisterPage } from './pages/RegisterPage.js';
import { DashboardPage } from './pages/DashboardPage.js';
import { DiscoverPage } from './pages/DiscoverPage.js';
import { ProfilePage } from './pages/ProfilePage.js';
import { ConnectionsPage } from './pages/ConnectionsPage.js';
import { ChatPage } from './pages/ChatPage.js';
import { MentorshipPage } from './pages/MentorshipPage.js';
import { ProjectsPage } from './pages/ProjectsPage.js';
import { NotificationsPage } from './pages/NotificationsPage.js';
import { AdminPage } from './pages/AdminPage.js';

// Protected Route Component
const ProtectedLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isLoading } = useAuth();
  const [isAIOpen, setIsAIOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center text-white">
        <div className="flex items-center space-x-3">
          <div className="w-4 h-4 rounded-full bg-indigo-500 animate-ping"></div>
          <span className="text-sm font-semibold tracking-wide">Connecting to CollegeMax...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <Navbar onOpenAI={() => setIsAIOpen(true)} />
      <div className="flex-1 flex max-w-7xl w-full mx-auto">
        <Sidebar />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>

      {/* Global AI Assistant Modal */}
      <CampusAIChatModal isOpen={isAIOpen} onClose={() => setIsAIOpen(false)} />

      {/* Global WebRTC Voice & Video Call Modal */}
      <WebRTCCallModal />
    </div>
  );
};

export function App() {
  return (
    <Router>
      <AuthProvider>
        <SocketProvider>
          <CallProvider>
            <Routes>
              {/* Public Routes */}
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              {/* Protected Full-Stack Routes */}
              <Route
                path="/"
                element={
                  <ProtectedLayout>
                    <DashboardPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/discover"
                element={
                  <ProtectedLayout>
                    <DiscoverPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/profile/:userId"
                element={
                  <ProtectedLayout>
                    <ProfilePage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/connections"
                element={
                  <ProtectedLayout>
                    <ConnectionsPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/chat"
                element={
                  <ProtectedLayout>
                    <ChatPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/mentors"
                element={
                  <ProtectedLayout>
                    <MentorshipPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/projects"
                element={
                  <ProtectedLayout>
                    <ProjectsPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/notifications"
                element={
                  <ProtectedLayout>
                    <NotificationsPage />
                  </ProtectedLayout>
                }
              />
              <Route
                path="/admin"
                element={
                  <ProtectedLayout>
                    <AdminPage />
                  </ProtectedLayout>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </CallProvider>
        </SocketProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
