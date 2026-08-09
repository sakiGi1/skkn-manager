import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useToast } from '@/hooks/useToast';
import { ToastContainer } from '@/components/ui/ToastContainer';
import { AppLayout } from '@/components/layout/AppLayout';
import { PageLoader } from '@/components/ui/Loading';
import { LoginPage } from '@/pages/LoginPage';
import { DashboardPage } from '@/pages/DashboardPage';
import { OrdersPage } from '@/pages/OrdersPage';
import { OrderDetailPage } from '@/pages/OrderDetailPage';
import { HistoryPage } from '@/pages/HistoryPage';
import { UsersPage } from '@/pages/UsersPage';
import { SyncPage } from '@/pages/SyncPage';

function App() {
  const { user, loading, login, logout, isAdmin } = useAuth();
  const { toasts, showToast, removeToast } = useToast();

  if (loading) return <PageLoader />;

  return (
    <BrowserRouter>
      <ToastContainer toasts={toasts} onRemove={removeToast} />
      <Routes>
        {/* Public route */}
        <Route
          path="/login"
          element={
            user ? (
              <Navigate to="/" replace />
            ) : (
              <LoginPage onLogin={login} />
            )
          }
        />

        {/* Protected routes */}
        {user ? (
          <Route element={<AppLayout user={user} onLogout={logout} />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/orders" element={<OrdersPage />} />
            <Route
              path="/orders/:code"
              element={<OrderDetailPage currentUser={user} showToast={showToast} />}
            />
            <Route path="/history" element={<HistoryPage />} />

            {/* Admin-only routes */}
            <Route
              path="/users"
              element={isAdmin ? <UsersPage /> : <Navigate to="/" replace />}
            />
            <Route
              path="/sync"
              element={isAdmin ? <SyncPage showToast={showToast} /> : <Navigate to="/" replace />}
            />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        ) : (
          <Route path="*" element={<Navigate to="/login" replace />} />
        )}
      </Routes>
    </BrowserRouter>
  );
}

export default App;
