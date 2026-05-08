import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { contractApi } from '../services/api';
import { Contract, ContractStatus, RiskLevel, User } from '../types';
import {
  CONTRACT_STATUS_LABELS,
  RISK_LEVEL_LABELS,
} from '../utils/constants';
import { useAuth } from '../context/AuthContext';

const ContractForm: React.FC = () => {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [users, setUsers] = useState<User[]>([]);

  const [formData, setFormData] = useState({
    name: '',
    contractNumber: '',
    partyA: '',
    partyB: '',
    amount: '',
    effectiveDate: '',
    expiryDate: '',
    responsibleId: user?.id || '',
    status: 'DRAFT' as ContractStatus,
    riskLevel: 'LOW' as RiskLevel,
  });

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    setLoading(true);
    try {
      const usersRes = await contractApi.getUsers();
      setUsers(usersRes.users);

      if (isEdit && id) {
        const res = await contractApi.getContract(id);
        const contract = res.contract;
        setFormData({
          name: contract.name,
          contractNumber: contract.contractNumber,
          partyA: contract.partyA,
          partyB: contract.partyB,
          amount: contract.amount.toString(),
          effectiveDate: contract.effectiveDate.split('T')[0],
          expiryDate: contract.expiryDate.split('T')[0],
          responsibleId: contract.responsibleId,
          status: contract.status,
          riskLevel: contract.riskLevel,
        });
      }
    } catch (err: any) {
      setError(err.response?.data?.error || '加载数据失败');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const data = {
        ...formData,
        amount: parseFloat(formData.amount),
      };

      if (isEdit && id) {
        await contractApi.updateContract(id, data);
      } else {
        await contractApi.createContract(data);
      }
      navigate('/');
    } catch (err: any) {
      const errData = err.response?.data;
      if (errData.errors) {
        setError(errData.errors.map((e: any) => e.msg).join('; '));
      } else {
        setError(errData?.error || '保存失败');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value } as any));
  };

  if (loading) {
    return (
      <Layout>
        <div className="loading">
          <div className="spinner"></div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-header">
        <h1 className="page-title">{isEdit ? '编辑合同' : '新建合同'}</h1>
        <button className="btn btn-secondary" onClick={() => navigate('/')}>
          返回列表
        </button>
      </div>

      <div className="card">
        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">合同名称 *</label>
              <input
                type="text"
                className="form-input"
                name="name"
                value={formData.name}
                onChange={handleChange}
                required
                maxLength={200}
              />
            </div>

            <div className="form-group">
              <label className="form-label">合同编号 *</label>
              <input
                type="text"
                className="form-input"
                name="contractNumber"
                value={formData.contractNumber}
                onChange={handleChange}
                required
                maxLength={50}
                disabled={isEdit}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">甲方 *</label>
              <input
                type="text"
                className="form-input"
                name="partyA"
                value={formData.partyA}
                onChange={handleChange}
                required
                maxLength={200}
              />
            </div>

            <div className="form-group">
              <label className="form-label">乙方 *</label>
              <input
                type="text"
                className="form-input"
                name="partyB"
                value={formData.partyB}
                onChange={handleChange}
                required
                maxLength={200}
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">合同金额（元） *</label>
              <input
                type="number"
                className="form-input"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                required
                min={0}
                step={0.01}
              />
            </div>

            <div className="form-group">
              <label className="form-label">负责人 *</label>
              <select
                className="form-select"
                name="responsibleId"
                value={formData.responsibleId}
                onChange={handleChange}
                required
                disabled={!isAdmin()}
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">生效日期 *</label>
              <input
                type="date"
                className="form-input"
                name="effectiveDate"
                value={formData.effectiveDate}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">到期日期 *</label>
              <input
                type="date"
                className="form-input"
                name="expiryDate"
                value={formData.expiryDate}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">合同状态</label>
              <select
                className="form-select"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                {Object.entries(CONTRACT_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">风险等级</label>
              <select
                className="form-select"
                name="riskLevel"
                value={formData.riskLevel}
                onChange={handleChange}
              >
                {Object.entries(RISK_LEVEL_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="btn btn-secondary" onClick={() => navigate('/')}>
              取消
            </button>
            <button type="submit" className="btn btn-primary" disabled={saving}>
              {saving ? '保存中...' : '保存'}
            </button>
          </div>
        </form>
      </div>
    </Layout>
  );
};

export default ContractForm;
