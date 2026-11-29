import api from './client';
import {
  User, Transaction, Customer, Alert, InvestigationCase,
  NetworkGraphData, DetectionRule, MLModelInfo, DashboardSummary,
  InAppNotification, UniversalSearchResult, RuleEffectivenessStat,
  SystemHealthMetrics, AnalystSummaryMetrics, InvestigatorSummaryMetrics,
  RecommendedAlertResponse, CaseEntityGraph, CaseTimelineEvent
} from '../types';

export const authService = {
  login: async (credentials: { username_or_email: string; password: string; remember_me?: boolean }) => {
    const res = await api.post<{ access_token: string; token_type: string; user: User }>('/auth/login', credentials);
    return res.data;
  },
  register: async (userData: any) => {
    const res = await api.post<User>('/auth/register', userData);
    return res.data;
  },
  getCurrentUser: async () => {
    const res = await api.get<User>('/auth/me');
    return res.data;
  },
};

export const dashboardService = {
  getSummary: async (params?: Record<string, any>) => {
    const res = await api.get<DashboardSummary>('/dashboard/summary', { params });
    return res.data;
  },
  getTrends: async (days: number = 30) => {
    const res = await api.get<any[]>('/dashboard/trends', { params: { days } });
    return res.data;
  },
  getRiskDistribution: async () => {
    const res = await api.get<any[]>('/dashboard/risk-distribution');
    return res.data;
  },
  getAlertsBySeverity: async () => {
    const res = await api.get<any[]>('/dashboard/alerts-by-severity');
    return res.data;
  },
  getGeographicRisk: async () => {
    const res = await api.get<any[]>('/dashboard/geographic-risk');
    return res.data;
  },
  getTopSuspiciousCustomers: async (limit: number = 10) => {
    const res = await api.get<any[]>('/dashboard/top-suspicious-customers', { params: { limit } });
    return res.data;
  },
  getTypologies: async () => {
    const res = await api.get<any[]>('/dashboard/typologies');
    return res.data;
  },
};

export const transactionService = {
  list: async (params?: Record<string, any>) => {
    const res = await api.get<{ items: Transaction[]; total: number; page: number; limit: number; total_pages: number }>('/transactions', { params });
    return res.data;
  },
  getById: async (id: number | string) => {
    const res = await api.get<Transaction>(`/transactions/${id}`);
    return res.data;
  },
};

export const customerService = {
  list: async (params?: Record<string, any>) => {
    const res = await api.get<{ items: Customer[]; total: number; page: number; limit: number; total_pages: number }>('/customers', { params });
    return res.data;
  },
  getById: async (id: number | string) => {
    const res = await api.get<Customer>(`/customers/${id}`);
    return res.data;
  },
  getTransactions: async (id: number | string, limit: number = 50) => {
    const res = await api.get<Transaction[]>(`/customers/${id}/transactions`, { params: { limit } });
    return res.data;
  },
};

export const alertService = {
  list: async (params?: Record<string, any>) => {
    const res = await api.get<{ items: Alert[]; total: number; page: number; limit: number; total_pages: number }>('/alerts', { params });
    return res.data;
  },
  getById: async (id: number | string) => {
    const res = await api.get<any>(`/alerts/${id}`);
    return res.data;
  },
  getMetricsSummary: async () => {
    const res = await api.get<AnalystSummaryMetrics>('/alerts/metrics/summary');
    return res.data;
  },
  getRecommendedNext: async () => {
    const res = await api.get<RecommendedAlertResponse>('/alerts/recommended-next');
    return res.data;
  },
  getRelated: async (id: number | string) => {
    const res = await api.get<any[]>(`/alerts/${id}/related`);
    return res.data;
  },
  bulkTriage: async (payload: { alert_ids: number[]; action: string; assigned_to_id?: number; new_severity?: string; comments?: string }) => {
    const res = await api.post<any>('/alerts/bulk-triage', payload);
    return res.data;
  },
  updateStatus: async (id: number | string, data: { status: string; assigned_to_id?: number; notes?: string }) => {
    const res = await api.patch(`/alerts/${id}/status`, data);
    return res.data;
  },
  submitFeedback: async (id: number | string, feedback: { disposition: string; comments?: string; override_reason?: string }) => {
    const res = await api.post(`/alerts/${id}/feedback`, feedback);
    return res.data;
  },
};

export const caseService = {
  list: async (params?: Record<string, any>) => {
    const res = await api.get<{ items: InvestigationCase[]; total: number; page: number; limit: number; total_pages: number }>('/cases', { params });
    return res.data;
  },
  getById: async (id: number | string) => {
    const res = await api.get<any>(`/cases/${id}`);
    return res.data;
  },
  getMetricsSummary: async () => {
    const res = await api.get<InvestigatorSummaryMetrics>('/cases/metrics/summary');
    return res.data;
  },
  getEntityGraph: async (id: number | string) => {
    const res = await api.get<CaseEntityGraph>(`/cases/${id}/entity-graph`);
    return res.data;
  },
  getTimeline: async (id: number | string) => {
    const res = await api.get<CaseTimelineEvent[]>(`/cases/${id}/timeline`);
    return res.data;
  },
  addEvidence: async (id: number | string, evidenceData: any) => {
    const res = await api.post<any>(`/cases/${id}/evidence`, evidenceData);
    return res.data;
  },
  getSummaryReport: async (id: number | string) => {
    const res = await api.get<any>(`/cases/${id}/summary-report`);
    return res.data;
  },
  create: async (caseData: any) => {
    const res = await api.post<any>('/cases', caseData);
    return res.data;
  },
  update: async (id: number | string, caseData: any) => {
    const res = await api.patch<any>(`/cases/${id}`, caseData);
    return res.data;
  },
  addNote: async (id: number | string, noteData: { note: string; note_type?: string }) => {
    const res = await api.post<any>(`/cases/${id}/notes`, noteData);
    return res.data;
  },
};

export const networkService = {
  getGlobalGraph: async (limit: number = 400) => {
    const res = await api.get<NetworkGraphData>('/network', { params: { limit } });
    return res.data;
  },
  getCustomerSubgraph: async (customerId: number | string, depth: number = 2) => {
    const res = await api.get<NetworkGraphData>(`/network/${customerId}`, { params: { depth } });
    return res.data;
  },
  getPatterns: async () => {
    const res = await api.get<any>('/network/patterns/detected');
    return res.data;
  },
};

export const detectionService = {
  analyzeSingle: async (transactionData: any) => {
    const res = await api.post<any>('/detection/analyze', transactionData);
    return res.data;
  },
  analyzeBatch: async (transactionsList: any[]) => {
    const res = await api.post<any>('/detection/batch', transactionsList);
    return res.data;
  },
};

export const reportService = {
  generate: async (params: { report_type: string; format?: string; start_date?: string; end_date?: string }) => {
    const res = await api.post<any>('/reports/generate', params);
    return res.data;
  },
  getExportCsvUrl: (reportType: string = 'DAILY_AML') => {
    return `/api/reports/export/csv?report_type=${reportType}`;
  },
  getExportPdfUrl: (reportType: string = 'DAILY_AML') => {
    return `/api/reports/export/pdf?report_type=${reportType}`;
  },
};

export const notificationService = {
  list: async (unreadOnly: boolean = false, limit: number = 25) => {
    const res = await api.get<{ items: InAppNotification[]; unread_count: number; total: number }>('/notifications', {
      params: { unread_only: unreadOnly, limit }
    });
    return res.data;
  },
  markAsRead: async (id: number) => {
    const res = await api.post<any>(`/notifications/${id}/read`);
    return res.data;
  },
  markAllAsRead: async () => {
    const res = await api.post<any>('/notifications/read-all');
    return res.data;
  },
};

export const searchService = {
  universalSearch: async (q: string) => {
    const res = await api.get<UniversalSearchResult>('/search', { params: { q } });
    return res.data;
  },
};

export const adminService = {
  getSystemHealth: async () => {
    const res = await api.get<SystemHealthMetrics>('/admin/system-health');
    return res.data;
  },
  getPermissions: async () => {
    const res = await api.get<Record<string, Record<string, boolean>>>('/admin/permissions');
    return res.data;
  },
  updatePermissions: async (matrix: Record<string, Record<string, boolean>>) => {
    const res = await api.put<any>('/admin/permissions', matrix);
    return res.data;
  },
  getConfig: async () => {
    const res = await api.get<Record<string, any>>('/admin/config');
    return res.data;
  },
  updateConfig: async (config: Record<string, any>) => {
    const res = await api.put<any>('/admin/config', config);
    return res.data;
  },
  getRules: async () => {
    const res = await api.get<DetectionRule[]>('/admin/rules');
    return res.data;
  },
  getRulesStats: async () => {
    const res = await api.get<RuleEffectivenessStat[]>('/admin/rules/stats');
    return res.data;
  },
  createRule: async (ruleData: any) => {
    const res = await api.post<DetectionRule>('/admin/rules', ruleData);
    return res.data;
  },
  updateRule: async (id: number, ruleData: any) => {
    const res = await api.patch<DetectionRule>(`/admin/rules/${id}`, ruleData);
    return res.data;
  },
  deleteRule: async (id: number) => {
    const res = await api.delete(`/admin/rules/${id}`);
    return res.data;
  },
  getUsers: async () => {
    const res = await api.get<User[]>('/admin/users');
    return res.data;
  },
  createUser: async (userData: any) => {
    const res = await api.post<User>('/admin/users/create', userData);
    return res.data;
  },
  bulkUserAction: async (actionData: { user_ids: number[]; action: string; new_role?: string }) => {
    const res = await api.post<any>('/admin/users/bulk', actionData);
    return res.data;
  },
  updateUser: async (id: number, userData: any) => {
    const res = await api.patch<User>(`/admin/users/${id}`, userData);
    return res.data;
  },
  deleteUser: async (id: number) => {
    const res = await api.delete(`/admin/users/${id}`);
    return res.data;
  },
  getAuditLogs: async (params?: number | Record<string, any>) => {
    const queryParams = typeof params === 'number' ? { limit: params } : params;
    const res = await api.get<any[]>('/admin/audit-logs', { params: queryParams });
    return res.data;
  },
  getModels: async () => {
    const res = await api.get<MLModelInfo[]>('/admin/models');
    return res.data;
  },
  retrainModel: async () => {
    const res = await api.post<any>('/admin/models/retrain');
    return res.data;
  },
};
