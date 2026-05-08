export interface User {
  id: string;
  username: string;
  name: string;
  role: 'ADMIN' | 'USER';
}

export type ContractStatus = 'DRAFT' | 'UNDER_REVIEW' | 'SIGNED' | 'IN_PERFORMANCE' | 'COMPLETED' | 'TERMINATED';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
export type MilestoneStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE';

export interface Contract {
  id: string;
  name: string;
  contractNumber: string;
  partyA: string;
  partyB: string;
  amount: number;
  effectiveDate: string;
  expiryDate: string;
  responsibleId: string;
  responsible: {
    id: string;
    name: string;
  };
  status: ContractStatus;
  riskLevel: RiskLevel;
  createdAt: string;
  updatedAt: string;
  files?: ContractFile[];
  aiReview?: AIReview;
  milestones?: Milestone[];
  logs?: ContractLog[];
  _count?: {
    milestones: number;
  };
}

export interface ContractFile {
  id: string;
  contractId: string;
  originalName: string;
  storedName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  createdAt: string;
}

export interface AIReview {
  id: string;
  contractId: string;
  summary: string;
  riskClauses: string;
  paymentNodes: string;
  deliveryObligations: string;
  breachLiability: string;
  keyDates: string;
  overallRisk: RiskLevel;
  suggestions: string;
  createdAt: string;
  updatedAt: string;
}

export interface Milestone {
  id: string;
  contractId: string;
  name: string;
  responsibleId: string;
  responsible: {
    id: string;
    name: string;
  };
  deadline: string;
  status: MilestoneStatus;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContractLog {
  id: string;
  contractId: string;
  action: string;
  description: string;
  userId: string;
  userName: string;
  createdAt: string;
}

export interface LoginResponse {
  token: string;
  user: User;
}

export interface ContractFilter {
  status?: ContractStatus;
  responsibleId?: string;
  riskLevel?: RiskLevel;
  search?: string;
  expiryFrom?: string;
  expiryTo?: string;
}
