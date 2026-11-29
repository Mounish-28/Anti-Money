import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import { ToastProvider } from './contexts/ToastContext';
import { ToastContainer } from './components/common/ToastContainer';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { Layout } from './components/layout/Layout';

// Lazy-loaded pages for ultra-fast initial bundle loading (< 80KB)
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const TransactionList = lazy(() => import('./pages/Transactions/TransactionList').then((m) => ({ default: m.TransactionList })));
const TransactionDetail = lazy(() => import('./pages/Transactions/TransactionDetail').then((m) => ({ default: m.TransactionDetail })));
const CustomerList = lazy(() => import('./pages/Customers/CustomerList').then((m) => ({ default: m.CustomerList })));
const CustomerDetail = lazy(() => import('./pages/Customers/CustomerDetail').then((m) => ({ default: m.CustomerDetail })));
const NetworkAnalysisPage = lazy(() => import('./pages/NetworkAnalysis/NetworkAnalysisPage').then((m) => ({ default: m.NetworkAnalysisPage })));
const AlertList = lazy(() => import('./pages/Alerts/AlertList').then((m) => ({ default: m.AlertList })));
const AlertDetail = lazy(() => import('./pages/Alerts/AlertDetail').then((m) => ({ default: m.AlertDetail })));
const CaseList = lazy(() => import('./pages/Investigations/CaseList').then((m) => ({ default: m.CaseList })));
const CaseDetail = lazy(() => import('./pages/Investigations/CaseDetail').then((m) => ({ default: m.CaseDetail })));
const LiveDetectionPage = lazy(() => import('./pages/LiveDetection/LiveDetectionPage').then((m) => ({ default: m.LiveDetectionPage })));
const GeoAnalysisPage = lazy(() => import('./pages/Geographic/GeoAnalysisPage').then((m) => ({ default: m.GeoAnalysisPage })));
const ReportsPage = lazy(() => import('./pages/Reports/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const AdminUsersPage = lazy(() => import('./pages/Admin/AdminUsersPage').then((m) => ({ default: m.AdminUsersPage })));
const AdminRulesPage = lazy(() => import('./pages/Admin/AdminRulesPage').then((m) => ({ default: m.AdminRulesPage })));
const AdminModelsPage = lazy(() => import('./pages/Admin/AdminModelsPage').then((m) => ({ default: m.AdminModelsPage })));

const PageLoaderFallback = () => (
  <div className="p-6 space-y-6 max-w-7xl mx-auto animate-pulse">
    <div className="flex items-center justify-between">
      <div className="h-7 bg-slate-800 rounded w-1/3"></div>
      <div className="h-9 bg-slate-800 rounded w-28"></div>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: 4 }).map((_, i) => (
        <div key={i} className="p-5 rounded-2xl border border-slate-800 bg-slate-900/60 h-28"></div>
      ))}
    </div>
    <div className="h-64 rounded-2xl border border-slate-800 bg-slate-900/60"></div>
  </div>
);

export function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <Router>
          <Suspense fallback={<PageLoaderFallback />}>
            <Routes>
              {/* Public Login */}
              <Route path="/login" element={<Login />} />

              {/* Protected Application Routes */}
              <Route element={<ProtectedRoute />}>
                <Route element={<Layout />}>
                  <Route path="/dashboard" element={<Dashboard />} />
                  <Route path="/transactions" element={<TransactionList />} />
                  <Route path="/transactions/:id" element={<TransactionDetail />} />
                  <Route path="/customers" element={<CustomerList />} />
                  <Route path="/customers/:id" element={<CustomerDetail />} />
                  <Route path="/network-analysis" element={<NetworkAnalysisPage />} />
                  <Route path="/alerts" element={<AlertList />} />
                  <Route path="/alerts/:id" element={<AlertDetail />} />
                  <Route path="/investigations" element={<CaseList />} />
                  <Route path="/investigations/:id" element={<CaseDetail />} />
                  <Route path="/live-detection" element={<LiveDetectionPage />} />
                  <Route path="/geographic" element={<GeoAnalysisPage />} />
                  <Route path="/reports" element={<ReportsPage />} />

                  {/* Admin Protected Routes */}
                  <Route element={<ProtectedRoute allowedRoles={['Admin']} />}>
                    <Route path="/admin/users" element={<AdminUsersPage />} />
                    <Route path="/admin/rules" element={<AdminRulesPage />} />
                    <Route path="/admin/models" element={<AdminModelsPage />} />
                  </Route>
                </Route>
              </Route>

              {/* Default Fallback */}
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </Suspense>
          <ToastContainer />
        </Router>
      </ToastProvider>
    </AuthProvider>
  );
}

export default App;
