import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { contractApi } from '../services/api';
import { Contract, ContractStatus, RiskLevel, User } from '../types';
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_COLORS,
  RISK_LEVEL_LABELS,
  RISK_LEVEL_COLORS,
} from '../utils/constants';
import { formatDate, formatCurrency } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

const ContractList: React.FC = () => {
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState<{
    status?: ContractStatus;
    responsibleId?: string;
    riskLevel?: RiskLevel;
    search?: string;
  }>({});
  const navigate = useNavigate();
  const { isAdmin } = useAuth();

  useEffect(() => {
    loadData();
  }, [filters]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [contractsRes, usersRes] = await Promise.all([
        contractApi.getContracts(filters),
        contractApi.getUsers(),
      ]);
      setContracts(contractsRes.contracts);
      setUsers(usersRes.users);
    } catch (error) {
      console.error('加载合同列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (window.confirm(`确定要删除合同"${name}"吗？此操作不可撤销。`)) {
      try {
        await contractApi.deleteContract(id);
        loadData();
      } catch (error: any) {
        alert(error.response?.data?.error || '删除失败');
      }
    }
  };

  const handleStatusChange = async (id: string, newStatus: ContractStatus) => {
    try {
      await contractApi.updateContractStatus(id, newStatus);
      loadData();
    } catch (error: any) {
      alert(error.response?.data?.error || '状态更新失败');
    }
  };

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">合同列表</h1>
        <button className="btn btn-primary" onClick={() => navigate('/contracts/new')}>
          + 新建合同
        </button>
      </div>

      <div className="card mb-16">
        <div className="filter-bar">
          <input
            type="text"
            className="form-input"
            style={{ width: '200px' }}
            placeholder="搜索合同名称/编号/甲乙双方"
            value={filters.search || ''}
            onChange={(e) => setFilters({ ...filters, search: e.target.value || undefined })}
          />

          <select
            className="form-select"
            style={{ width: '140px' }}
            value={filters.status || ''}
            onChange={(e) =>
              setFilters({ ...filters, status: (e.target.value as ContractStatus) || undefined })
            }
          >
            <option value="">全部状态</option>
            {Object.entries(CONTRACT_STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          {isAdmin() && (
            <select
              className="form-select"
              style={{ width: '140px' }}
              value={filters.responsibleId || ''}
              onChange={(e) =>
                setFilters({ ...filters, responsibleId: e.target.value || undefined })
              }
            >
              <option value="">全部负责人</option>
              {users.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name}
                </option>
              ))}
            </select>
          )}

          <select
            className="form-select"
            style={{ width: '140px' }}
            value={filters.riskLevel || ''}
            onChange={(e) =>
              setFilters({ ...filters, riskLevel: (e.target.value as RiskLevel) || undefined })
            }
          >
            <option value="">全部风险</option>
            {Object.entries(RISK_LEVEL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>

          <button
            className="btn btn-secondary btn-sm"
            onClick={() => setFilters({})}
          >
            重置筛选
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loading">
          <div className="spinner"></div>
        </div>
      ) : contracts.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📄</div>
            <div className="empty-state-text">暂无合同数据</div>
          </div>
        </div>
      ) : (
        <div className="card">
          <table className="table">
            <thead>
              <tr>
                <th>合同名称</th>
                <th>合同编号</th>
                <th>甲方</th>
                <th>乙方</th>
                <th>金额</th>
                <th>负责人</th>
                <th>状态</th>
                <th>风险等级</th>
                <th>到期日期</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {contracts.map((contract) => (
                <tr key={contract.id}>
                  <td>
                    <button
                      className="btn btn-link"
                      onClick={() => navigate(`/contracts/${contract.id}`)}
                    >
                      {contract.name}
                    </button>
                  </td>
                  <td>{contract.contractNumber}</td>
                  <td>{contract.partyA}</td>
                  <td>{contract.partyB}</td>
                  <td>{formatCurrency(contract.amount)}</td>
                  <td>{contract.responsible.name}</td>
                  <td>
                    <span
                      className="badge"
                      style={{ backgroundColor: CONTRACT_STATUS_COLORS[contract.status] }}
                    >
                      {CONTRACT_STATUS_LABELS[contract.status]}
                    </span>
                  </td>
                  <td>
                    <span
                      className="badge"
                      style={{ backgroundColor: RISK_LEVEL_COLORS[contract.riskLevel] }}
                    >
                      {RISK_LEVEL_LABELS[contract.riskLevel]}
                    </span>
                  </td>
                  <td>{formatDate(contract.expiryDate)}</td>
                  <td>
                    <div className="d-flex gap-8">
                      <button
                        className="btn btn-primary btn-sm"
                        onClick={() => navigate(`/contracts/${contract.id}`)}
                      >
                        详情
                      </button>
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => navigate(`/contracts/${contract.id}/edit`)}
                      >
                        编辑
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDelete(contract.id, contract.name)}
                      >
                        删除
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Layout>
  );
};

export default ContractList;
