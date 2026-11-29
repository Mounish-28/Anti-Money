import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { AdminDashboard } from '../components/dashboards/AdminDashboard';
import { AnalystDashboard } from '../components/dashboards/AnalystDashboard';
import { InvestigatorDashboard } from '../components/dashboards/InvestigatorDashboard';
import { ViewerDashboard } from '../components/dashboards/ViewerDashboard';
import { QuickActionsBar } from '../components/common/QuickActionsBar';

export const Dashboard: React.FC = () => {
  const { user } = useAuth();
  
  const currentRole = user?.role || 'AML Analyst';

  return (
    <div className="space-y-6">
      {/* Global Quick Actions Hub */}
      <QuickActionsBar />

      {/* Render Selected Role-Optimized Dashboard */}
      {currentRole === 'Admin' && <AdminDashboard />}
      {currentRole === 'AML Analyst' && <AnalystDashboard />}
      {currentRole === 'Investigator' && <InvestigatorDashboard />}
      {currentRole === 'Viewer' && <ViewerDashboard />}
    </div>
  );
};

export default Dashboard;
