import { Request } from 'express';
import { User } from '@prisma/client';

export type UserRole = 'ADMIN' | 'USER';
export type ContractStatus = 'DRAFT' | 'UNDER_REVIEW' | 'SIGNED' | 'IN_PERFORMANCE' | 'COMPLETED' | 'TERMINATED';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type MilestoneStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    name: string;
    role: UserRole;
  };
}

export interface JwtPayload {
  userId: string;
  username: string;
  name: string;
  role: UserRole;
}

export interface AIReviewResult {
  summary: string;
  riskClauses: string;
  paymentNodes: string;
  deliveryObligations: string;
  breachLiability: string;
  keyDates: string;
  overallRisk: string;
  suggestions: string;
}

export interface IAIProvider {
  reviewContract(content: string, contractName: string): Promise<AIReviewResult>;
}
