import { ContractStatus, RiskLevel, MilestoneStatus } from '../types';

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  DRAFT: '草稿',
  UNDER_REVIEW: '评审中',
  SIGNED: '已签署',
  IN_PERFORMANCE: '履约中',
  COMPLETED: '已完成',
  TERMINATED: '已终止',
};

export const CONTRACT_STATUS_COLORS: Record<ContractStatus, string> = {
  DRAFT: '#6b7280',
  UNDER_REVIEW: '#3b82f6',
  SIGNED: '#22c55e',
  IN_PERFORMANCE: '#f59e0b',
  COMPLETED: '#10b981',
  TERMINATED: '#ef4444',
};

export const RISK_LEVEL_LABELS: Record<RiskLevel, string> = {
  LOW: '低风险',
  MEDIUM: '中风险',
  HIGH: '高风险',
  CRITICAL: '严重风险',
};

export const RISK_LEVEL_COLORS: Record<RiskLevel, string> = {
  LOW: '#10b981',
  MEDIUM: '#f59e0b',
  HIGH: '#ef4444',
  CRITICAL: '#dc2626',
};

export const MILESTONE_STATUS_LABELS: Record<MilestoneStatus, string> = {
  NOT_STARTED: '未开始',
  IN_PROGRESS: '进行中',
  COMPLETED: '已完成',
  OVERDUE: '已逾期',
};

export const MILESTONE_STATUS_COLORS: Record<MilestoneStatus, string> = {
  NOT_STARTED: '#6b7280',
  IN_PROGRESS: '#3b82f6',
  COMPLETED: '#10b981',
  OVERDUE: '#ef4444',
};

export const ROLE_LABELS: Record<string, string> = {
  ADMIN: '管理员',
  USER: '普通用户',
};

export const API_BASE_URL = '/api';
