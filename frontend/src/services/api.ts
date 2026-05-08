import axios from 'axios';
import { API_BASE_URL } from '../utils/constants';
import {
  User,
  Contract,
  Milestone,
  AIReview,
  ContractFile,
  LoginResponse,
  ContractFilter,
} from '../types';

const api = axios.create({
  baseURL: API_BASE_URL,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export const authApi = {
  login: async (username: string, password: string): Promise<LoginResponse> => {
    const response = await api.post('/auth/login', { username, password });
    return response.data;
  },

  getCurrentUser: async (): Promise<{ user: User }> => {
    const response = await api.get('/auth/me');
    return response.data;
  },
};

export const contractApi = {
  getContracts: async (filter?: ContractFilter): Promise<{ contracts: Contract[] }> => {
    const params = new URLSearchParams();
    if (filter?.status) params.append('status', filter.status);
    if (filter?.responsibleId) params.append('responsibleId', filter.responsibleId);
    if (filter?.riskLevel) params.append('riskLevel', filter.riskLevel);
    if (filter?.search) params.append('search', filter.search);
    if (filter?.expiryFrom) params.append('expiryFrom', filter.expiryFrom);
    if (filter?.expiryTo) params.append('expiryTo', filter.expiryTo);

    const queryString = params.toString();
    const url = queryString ? `/contracts?${queryString}` : '/contracts';
    const response = await api.get(url);
    return response.data;
  },

  getContract: async (id: string): Promise<{ contract: Contract }> => {
    const response = await api.get(`/contracts/${id}`);
    return response.data;
  },

  createContract: async (data: Partial<Contract>): Promise<{ contract: Contract }> => {
    const response = await api.post('/contracts', data);
    return response.data;
  },

  updateContract: async (id: string, data: Partial<Contract>): Promise<{ contract: Contract }> => {
    const response = await api.put(`/contracts/${id}`, data);
    return response.data;
  },

  updateContractStatus: async (id: string, status: string): Promise<{ contract: Contract }> => {
    const response = await api.patch(`/contracts/${id}/status`, { status });
    return response.data;
  },

  deleteContract: async (id: string): Promise<void> => {
    await api.delete(`/contracts/${id}`);
  },

  uploadFile: async (contractId: string, file: File): Promise<{ file: ContractFile }> => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/contracts/${contractId}/files`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  },

  deleteFile: async (fileId: string): Promise<void> => {
    await api.delete(`/contracts/files/${fileId}`);
  },

  getUsers: async (): Promise<{ users: User[] }> => {
    const response = await api.get('/contracts/users');
    return response.data;
  },
};

export const aiReviewApi = {
  runReview: async (contractId: string): Promise<{ aiReview: AIReview }> => {
    const response = await api.post(`/ai-review/${contractId}`);
    return response.data;
  },

  getReview: async (contractId: string): Promise<{ aiReview: AIReview | null }> => {
    const response = await api.get(`/ai-review/${contractId}`);
    return response.data;
  },
};

export const milestoneApi = {
  getMilestones: async (contractId: string): Promise<{ milestones: Milestone[] }> => {
    const response = await api.get(`/milestones/contract/${contractId}`);
    return response.data;
  },

  createMilestone: async (contractId: string, data: Partial<Milestone>): Promise<{ milestone: Milestone }> => {
    const response = await api.post(`/milestones/contract/${contractId}`, data);
    return response.data;
  },

  updateMilestone: async (id: string, data: Partial<Milestone>): Promise<{ milestone: Milestone }> => {
    const response = await api.put(`/milestones/${id}`, data);
    return response.data;
  },

  updateMilestoneStatus: async (id: string, status: string): Promise<{ milestone: Milestone }> => {
    const response = await api.patch(`/milestones/${id}/status`, { status });
    return response.data;
  },

  deleteMilestone: async (id: string): Promise<void> => {
    await api.delete(`/milestones/${id}`);
  },
};

export default api;
