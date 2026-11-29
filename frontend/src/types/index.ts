export type UserRole = 'Admin' | 'AML Analyst' | 'Investigator' | 'Viewer';

export interface User {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: UserRole;
  department?: string;
  is_active: boolean;
  created_at?: string;
  last_login?: string;
}

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';
export type TransactionType = 'Wire Transfer' | 'ACH' | 'Cash Deposit' | 'Cash Withdrawal' | 'International Transfer' | 'Crypto Purchase' | 'Internal Transfer';
export type TransactionStatus = 'Completed' | 'Flagged' | 'Under Review' | 'Blocked' | 'Reversed';

export interface RiskIndicator {
  indicator: string;
  severity: string;
  description: string;
  confidence_score: number;
  contribution?: number;
}

export interface Transaction {
  id: number;
  transaction_id: string;
  timestamp: string;
  amount: number;
  currency: string;
  sender_account_id: number;
  receiver_account_id: number;
  sender_name: string;
  receiver_name: string;
  sender_country: string;
  receiver_country: string;
  transaction_type: TransactionType;
  status: TransactionStatus;
  risk_score: number;
  risk_level: RiskLevel;
  rule_score: number;
  ml_score: number;
  customer_score: number;
  network_score: number;
  geo_score: number;
  pattern_detected?: string;
  rule_violations?: any[];
  risk_indicators?: RiskIndicator[];
  ml_feature_importances?: Record<string, number>;
}

export interface Account {
  id: number;
  account_number: string;
  account_type: string;
  currency: string;
  balance: number;
  status: string;
  is_shell_suspect: number;
  created_at: string;
}

export interface Customer {
  id: number;
  customer_id: string;
  name: string;
  customer_type: 'Individual' | 'Corporate' | 'Money Services Business' | 'Trust / Fund';
  email?: string;
  phone?: string;
  country_code: string;
  kyc_status: 'Verified' | 'Pending' | 'Enhanced Due Diligence' | 'Expired' | 'Suspended';
  occupation_industry?: string;
  expected_monthly_turnover: number;
  avg_transaction_amount: number;
  total_volume: number;
  transaction_count: number;
  suspicious_transaction_count: number;
  risk_score: number;
  risk_level: RiskLevel;
  behavioral_profile?: Record<string, any>;
  created_at: string;
  last_activity: string;
  accounts: Account[];
  recent_counterparties?: any[];
  historical_anomalies?: any[];
  normal_transaction_range?: { min: number; max: number; avg: number };
}

export type AlertStatus = 'New' | 'Investigating' | 'Escalated' | 'Resolved' | 'False Positive';
export type AlertSeverity = 'Low' | 'Medium' | 'High' | 'Critical';
export type FeedbackDisposition = 'True Positive' | 'False Positive' | 'Needs Investigation' | 'Confirmed Suspicious';

export interface AnalystFeedback {
  id: number;
  alert_id: number;
  analyst_id: number;
  analyst_name?: string;
  disposition: FeedbackDisposition;
  comments?: string;
  override_reason?: string;
  created_at: string;
}

export interface Alert {
  id: number;
  alert_id: string;
  transaction_id?: number;
  transaction_amount?: number;
  currency?: string;
  country?: string;
  customer_id: number;
  customer_name?: string;
  customer_risk_score?: number;
  alert_type: string;
  description: string;
  severity: AlertSeverity;
  risk_score: number;
  status: AlertStatus;
  assigned_to_id?: number;
  assignee_name?: string;
  evidence_summary?: Record<string, any>;
  age_hours?: number;
  created_at: string;
  updated_at: string;
  feedbacks?: AnalystFeedback[];
}

export type CaseStatus = 'Open' | 'Under Investigation' | 'Escalated' | 'Confirmed Suspicious' | 'Closed' | 'False Positive';

export interface CaseNote {
  id: number;
  case_id: number;
  author_id: number;
  author_name?: string;
  note: string;
  note_type: string;
  created_at: string;
}

export interface InvestigationCase {
  id: number;
  case_id: string;
  title: string;
  summary: string;
  customer_id: number;
  customer_name?: string;
  customer_country?: string;
  alert_id?: number;
  assigned_to_id?: number;
  assignee_name?: string;
  status: CaseStatus;
  risk_level: RiskLevel;
  total_suspicious_amount: number;
  transaction_count: number;
  evidence_payload?: Record<string, any>;
  sar_filing_status: string;
  sar_reference_number?: string;
  days_open?: number;
  is_overdue?: boolean;
  created_at: string;
  updated_at: string;
  notes?: CaseNote[];
  notes_count?: number;
}

export interface GraphNode {
  id: string;
  label: string;
  type: string;
  account_number?: string;
  customer_name?: string;
  customer_id?: string;
  risk_score: number;
  risk_level: string;
  country: string;
  balance?: number;
  is_suspicious?: boolean;
  details?: Record<string, any>;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  amount: number;
  currency: string;
  transaction_id: string;
  timestamp: string;
  transaction_type: string;
  risk_score: number;
  is_suspicious: boolean;
  pattern?: string;
}

export interface NetworkGraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
  total_nodes: number;
  total_edges: number;
  detected_patterns: any[];
  summary_metrics: Record<string, any>;
}

export interface DetectionRule {
  id: number;
  rule_code: string;
  name: string;
  description: string;
  category: string;
  severity: AlertSeverity;
  weight: number;
  is_active: boolean;
  parameters: Record<string, any>;
  created_at: string;
  updated_at: string;
}

export interface MLModelInfo {
  id: number;
  model_name: string;
  model_type: string;
  version: string;
  status: string;
  precision: number;
  recall: number;
  f1_score: number;
  auc_roc: number;
  false_positive_rate: number;
  training_samples_count: number;
  hyperparameters?: Record<string, any>;
  feature_names?: string[];
  trained_at: string;
}

export interface DashboardSummary {
  total_transactions_analyzed: number;
  suspicious_transactions_count: number;
  high_risk_customers_count: number;
  open_aml_alerts_count: number;
  confirmed_suspicious_cases_count: number;
  false_positive_rate: number;
  total_transaction_value: number;
  average_risk_score: number;
  detection_rate: number;
  model_precision: number;
  model_recall: number;
  model_f1: number;
}

export interface InAppNotification {
  id: number;
  user_id?: number;
  title: string;
  message: string;
  notification_type: 'ALERT' | 'CASE' | 'SYSTEM' | 'RULE' | 'SECURITY';
  link?: string;
  is_read: boolean;
  created_at: string;
}

export interface SearchResultItem {
  id: number | string;
  title: string;
  subtitle: string;
  risk_score?: number;
  risk_level?: string;
  severity?: string;
  link: string;
  type: 'customer' | 'account' | 'transaction' | 'alert' | 'case' | 'user';
}

export interface UniversalSearchResult {
  query: string;
  total_matches: number;
  results: {
    customers: SearchResultItem[];
    accounts: SearchResultItem[];
    transactions: SearchResultItem[];
    alerts: SearchResultItem[];
    cases: SearchResultItem[];
    users: SearchResultItem[];
  };
}

export interface RuleEffectivenessStat {
  rule_id: number;
  rule_code: string;
  rule_name: string;
  category: string;
  severity: string;
  weight: number;
  is_active: boolean;
  alerts_generated: number;
  true_positive_rate: number;
  false_positive_rate: number;
  effectiveness_rating: 'HIGH' | 'MEDIUM' | 'REVIEW_NEEDED';
  last_triggered: string;
}

export interface SystemHealthMetrics {
  status: string;
  api_health: string;
  database_health: string;
  database_latency_ms: number;
  database_size_mb: number;
  processing_queue: {
    pending_alerts_backlog: number;
    alerts_in_triage: number;
    active_investigations: number;
    total_transactions_ingested: number;
    queue_throughput_per_sec: number;
  };
  failed_jobs_count: number;
  active_integrations: Array<{ name: string; status: string; latency_ms: number }>;
  uptime: string;
  server_timestamp: string;
}

export interface AnalystSummaryMetrics {
  new_alerts_count: number;
  critical_alerts_count: number;
  high_risk_alerts_count: number;
  pending_review_count: number;
  escalated_count: number;
  my_assigned_count: number;
  avg_review_time_mins: number;
}

export interface InvestigatorSummaryMetrics {
  open_investigations_count: number;
  high_priority_cases_count: number;
  overdue_cases_count: number;
  escalated_cases_count: number;
  cases_awaiting_review_count: number;
  closed_cases_count: number;
}

export interface RecommendedAlertResponse {
  has_recommended: boolean;
  priority_rank?: number;
  urgency_label?: string;
  why_suspicious?: string[];
  alert?: {
    id: number;
    alert_id: string;
    alert_type: string;
    description: string;
    risk_score: number;
    severity: string;
    status: string;
    customer_id: number;
    customer_name: string;
    customer_country: string;
    transaction_amount: number;
    currency: string;
    created_at: string;
  };
}

export interface CaseEntityNode {
  id: string;
  label: string;
  type: 'customer' | 'account' | 'beneficiary' | 'device' | 'ip_address' | 'company';
  risk_score?: number;
  risk_level?: string;
  details?: string;
}

export interface CaseEntityLink {
  source: string;
  target: string;
  type: string;
  amount?: number;
  currency?: string;
}

export interface CaseEntityGraph {
  case_id: string;
  nodes: CaseEntityNode[];
  links: CaseEntityLink[];
}

export interface CaseTimelineEvent {
  stage: string;
  title: string;
  description: string;
  timestamp: string;
  actor: string;
}
