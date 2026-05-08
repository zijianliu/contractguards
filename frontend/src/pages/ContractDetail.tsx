import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/Layout';
import { contractApi, aiReviewApi, milestoneApi } from '../services/api';
import {
  Contract,
  ContractStatus,
  Milestone,
  MilestoneStatus,
  RiskLevel,
  User,
} from '../types';
import {
  CONTRACT_STATUS_LABELS,
  CONTRACT_STATUS_COLORS,
  RISK_LEVEL_LABELS,
  RISK_LEVEL_COLORS,
  MILESTONE_STATUS_LABELS,
  MILESTONE_STATUS_COLORS,
} from '../utils/constants';
import { formatDate, formatDateTime, formatCurrency, formatFileSize } from '../utils/helpers';
import { useAuth } from '../context/AuthContext';

type TabType = 'info' | 'files' | 'ai' | 'milestones' | 'logs';

const ContractDetail: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAdmin } = useAuth();

  const [contract, setContract] = useState<Contract | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('info');
  const [users, setUsers] = useState<User[]>([]);

  const [aiReviewing, setAiReviewing] = useState(false);
  const [uploading, setUploading] = useState(false);

  const [showMilestoneModal, setShowMilestoneModal] = useState(false);
  const [editingMilestone, setEditingMilestone] = useState<Milestone | null>(null);
  const [milestoneForm, setMilestoneForm] = useState({
    name: '',
    responsibleId: '',
    deadline: '',
    status: 'NOT_STARTED' as MilestoneStatus,
    notes: '',
  });

  useEffect(() => {
    loadData();
  }, [id]);

  const loadData = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [contractRes, usersRes] = await Promise.all([
        contractApi.getContract(id),
        contractApi.getUsers(),
      ]);
      setContract(contractRes.contract);
      setUsers(usersRes.users);
    } catch (err: any) {
      alert(err.response?.data?.error || '加载合同详情失败');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;

    if (!file.type.includes('pdf') && !file.type.includes('text/plain')) {
      alert('仅支持 PDF 和 TXT 文件');
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      alert('文件大小不能超过 10MB');
      return;
    }

    setUploading(true);
    try {
      await contractApi.uploadFile(id, file);
      loadData();
      alert('上传成功');
    } catch (err: any) {
      alert(err.response?.data?.error || '上传失败');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDeleteFile = async (fileId: string, fileName: string) => {
    if (window.confirm(`确定删除文件"${fileName}"吗？`)) {
      try {
        await contractApi.deleteFile(fileId);
        loadData();
      } catch (err: any) {
        alert(err.response?.data?.error || '删除失败');
      }
    }
  };

  const handleAIReview = async () => {
    if (!id) return;
    if (!window.confirm('确定要运行 AI 合同评审吗？')) return;

    setAiReviewing(true);
    try {
      await aiReviewApi.runReview(id);
      loadData();
      alert('AI 评审完成');
    } catch (err: any) {
      alert(err.response?.data?.error || 'AI 评审失败');
    } finally {
      setAiReviewing(false);
    }
  };

  const handleStatusChange = async (newStatus: ContractStatus) => {
    if (!id) return;
    try {
      await contractApi.updateContractStatus(id, newStatus);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || '状态更新失败');
    }
  };

  const handleDeleteContract = () => {
    if (!contract) return;
    if (window.confirm(`确定删除合同"${contract.name}"吗？此操作不可撤销。`)) {
      try {
        contractApi.deleteContract(contract.id);
        navigate('/');
      } catch (err: any) {
        alert(err.response?.data?.error || '删除失败');
      }
    }
  };

  const openMilestoneModal = (milestone?: Milestone) => {
    if (milestone) {
      setEditingMilestone(milestone);
      setMilestoneForm({
        name: milestone.name,
        responsibleId: milestone.responsibleId,
        deadline: milestone.deadline.split('T')[0],
        status: milestone.status,
        notes: milestone.notes || '',
      });
    } else {
      setEditingMilestone(null);
      setMilestoneForm({
        name: '',
        responsibleId: user?.id || '',
        deadline: '',
        status: 'NOT_STARTED',
        notes: '',
      });
    }
    setShowMilestoneModal(true);
  };

  const handleSaveMilestone = async () => {
    if (!id) return;
    try {
      if (editingMilestone) {
        await milestoneApi.updateMilestone(editingMilestone.id, milestoneForm);
      } else {
        await milestoneApi.createMilestone(id, milestoneForm);
      }
      setShowMilestoneModal(false);
      loadData();
    } catch (err: any) {
      const errData = err.response?.data;
      if (errData.errors) {
        alert(errData.errors.map((e: any) => e.msg).join('; '));
      } else {
        alert(errData?.error || '保存失败');
      }
    }
  };

  const handleMilestoneStatusChange = async (milestoneId: string, newStatus: MilestoneStatus) => {
    try {
      await milestoneApi.updateMilestoneStatus(milestoneId, newStatus);
      loadData();
    } catch (err: any) {
      alert(err.response?.data?.error || '状态更新失败');
    }
  };

  const handleDeleteMilestone = async (milestone: Milestone) => {
    if (window.confirm(`确定删除履约节点"${milestone.name}"吗？`)) {
      try {
        await milestoneApi.deleteMilestone(milestone.id);
        loadData();
      } catch (err: any) {
        alert(err.response?.data?.error || '删除失败');
      }
    }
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

  if (!contract) {
    return (
      <Layout>
        <div className="card">
          <div className="empty-state">
            <div className="empty-state-icon">📄</div>
            <div className="empty-state-text">合同不存在</div>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="page-header">
        <div>
          <h1 className="page-title" style={{ marginBottom: 8 }}>
            {contract.name}
          </h1>
          <div style={{ color: '#6b7280', fontSize: 14 }}>
            合同编号：{contract.contractNumber}
          </div>
        </div>
        <div className="d-flex gap-12">
          <button className="btn btn-secondary" onClick={() => navigate('/')}>
            返回列表
          </button>
          <button
            className="btn btn-primary"
            onClick={() => navigate(`/contracts/${contract.id}/edit`)}
          >
            编辑合同
          </button>
          <button className="btn btn-danger" onClick={handleDeleteContract}>
            删除合同
          </button>
        </div>
      </div>

      <div className="card mb-16">
        <div className="detail-grid">
          <div className="detail-item">
            <div className="detail-label">合同状态</div>
            <div>
              <span
                className="badge"
                style={{ backgroundColor: CONTRACT_STATUS_COLORS[contract.status] }}
              >
                {CONTRACT_STATUS_LABELS[contract.status]}
              </span>
              <select
                className="form-select ml-8"
                style={{ width: 120 }}
                value={contract.status}
                onChange={(e) => handleStatusChange(e.target.value as ContractStatus)}
              >
                {Object.entries(CONTRACT_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">风险等级</div>
            <div>
              <span
                className="badge"
                style={{ backgroundColor: RISK_LEVEL_COLORS[contract.riskLevel] }}
              >
                {RISK_LEVEL_LABELS[contract.riskLevel]}
              </span>
            </div>
          </div>
          <div className="detail-item">
            <div className="detail-label">合同金额</div>
            <div className="detail-value">{formatCurrency(contract.amount)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">负责人</div>
            <div className="detail-value">{contract.responsible.name}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">生效日期</div>
            <div className="detail-value">{formatDate(contract.effectiveDate)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">到期日期</div>
            <div className="detail-value">{formatDate(contract.expiryDate)}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">甲方</div>
            <div className="detail-value">{contract.partyA}</div>
          </div>
          <div className="detail-item">
            <div className="detail-label">乙方</div>
            <div className="detail-value">{contract.partyB}</div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="tabs">
          <div
            className={`tab ${activeTab === 'info' ? 'active' : ''}`}
            onClick={() => setActiveTab('info')}
          >
            基础信息
          </div>
          <div
            className={`tab ${activeTab === 'files' ? 'active' : ''}`}
            onClick={() => setActiveTab('files')}
          >
            合同文件
          </div>
          <div
            className={`tab ${activeTab === 'ai' ? 'active' : ''}`}
            onClick={() => setActiveTab('ai')}
          >
            AI 评审
          </div>
          <div
            className={`tab ${activeTab === 'milestones' ? 'active' : ''}`}
            onClick={() => setActiveTab('milestones')}
          >
            履约节点 ({contract.milestones?.length || 0})
          </div>
          <div
            className={`tab ${activeTab === 'logs' ? 'active' : ''}`}
            onClick={() => setActiveTab('logs')}
          >
            操作记录
          </div>
        </div>

        {activeTab === 'info' && (
          <div>
            <div className="detail-section">
              <div className="detail-section-title">创建信息</div>
              <div className="detail-grid">
                <div className="detail-item">
                  <div className="detail-label">创建时间</div>
                  <div className="detail-value">{formatDateTime(contract.createdAt)}</div>
                </div>
                <div className="detail-item">
                  <div className="detail-label">更新时间</div>
                  <div className="detail-value">{formatDateTime(contract.updatedAt)}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'files' && (
          <div>
            <div className="d-flex justify-between items-center mb-16">
              <div className="detail-section-title" style={{ marginBottom: 0 }}>
                上传的文件
              </div>
              <label className="btn btn-primary">
                {uploading ? '上传中...' : '+ 上传文件'}
                <input
                  type="file"
                  accept=".pdf,.txt"
                  style={{ display: 'none' }}
                  onChange={handleFileUpload}
                  disabled={uploading}
                />
              </label>
            </div>

            {(!contract.files || contract.files.length === 0) ? (
              <div className="empty-state">
                <div className="empty-state-icon">📎</div>
                <div className="empty-state-text">暂无上传文件</div>
                <p style={{ marginTop: 8, fontSize: 14, color: '#9ca3af' }}>
                  支持 PDF 和 TXT 文件，最大 10MB
                </p>
              </div>
            ) : (
              <div className="file-list">
                {contract.files.map((file) => (
                  <div key={file.id} className="file-item">
                    <div className="file-info">
                      <span style={{ fontSize: 20 }}>
                        {file.mimeType.includes('pdf') ? '📕' : '📄'}
                      </span>
                      <div>
                        <div className="file-name">{file.originalName}</div>
                        <div className="file-meta">
                          {formatFileSize(file.fileSize)} · {formatDateTime(file.createdAt)}
                        </div>
                      </div>
                    </div>
                    <button
                      className="btn btn-danger btn-sm"
                      onClick={() => handleDeleteFile(file.id, file.originalName)}
                    >
                      删除
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'ai' && (
          <div>
            <div className="d-flex justify-between items-center mb-16">
              <div className="detail-section-title" style={{ marginBottom: 0 }}>
                AI 合同评审
              </div>
              <button
                className="btn btn-success"
                onClick={handleAIReview}
                disabled={aiReviewing}
              >
                {aiReviewing ? '评审中...' : '🚀 运行 AI 评审'}
              </button>
            </div>

            {!contract.aiReview ? (
              <div className="empty-state">
                <div className="empty-state-icon">🤖</div>
                <div className="empty-state-text">暂无 AI 评审结果</div>
                <p style={{ marginTop: 8, fontSize: 14, color: '#9ca3af' }}>
                  点击上方按钮运行 AI 合同评审
                </p>
              </div>
            ) : (
              <div className="ai-review-section">
                <div className="ai-review-item">
                  <div className="ai-review-label">📋 合同摘要</div>
                  <div className="ai-review-content">{contract.aiReview.summary}</div>
                </div>
                <div className="ai-review-item">
                  <div className="ai-review-label">⚠️ 风险条款</div>
                  <div className="ai-review-content">{contract.aiReview.riskClauses}</div>
                </div>
                <div className="ai-review-item">
                  <div className="ai-review-label">💰 付款节点</div>
                  <div className="ai-review-content">{contract.aiReview.paymentNodes}</div>
                </div>
                <div className="ai-review-item">
                  <div className="ai-review-label">📦 交付义务</div>
                  <div className="ai-review-content">{contract.aiReview.deliveryObligations}</div>
                </div>
                <div className="ai-review-item">
                  <div className="ai-review-label">⚖️ 违约责任</div>
                  <div className="ai-review-content">{contract.aiReview.breachLiability}</div>
                </div>
                <div className="ai-review-item">
                  <div className="ai-review-label">📅 关键日期</div>
                  <div className="ai-review-content">{contract.aiReview.keyDates}</div>
                </div>
                <div className="ai-review-item">
                  <div className="ai-review-label">🎯 整体风险等级</div>
                  <div className="ai-review-content">
                    <span
                      className="badge"
                      style={{
                        backgroundColor: RISK_LEVEL_COLORS[contract.aiReview.overallRisk],
                        fontSize: 14,
                        padding: '4px 12px',
                      }}
                    >
                      {RISK_LEVEL_LABELS[contract.aiReview.overallRisk]}
                    </span>
                  </div>
                </div>
                <div className="ai-review-item">
                  <div className="ai-review-label">💡 处理建议</div>
                  <div className="ai-review-content">{contract.aiReview.suggestions}</div>
                </div>
                <div style={{ marginTop: 16, fontSize: 12, color: '#6b7280' }}>
                  评审时间：{formatDateTime(contract.aiReview.updatedAt)}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'milestones' && (
          <div>
            <div className="d-flex justify-between items-center mb-16">
              <div className="detail-section-title" style={{ marginBottom: 0 }}>
                履约节点
              </div>
              <button className="btn btn-primary" onClick={() => openMilestoneModal()}>
                + 新增节点
              </button>
            </div>

            {(!contract.milestones || contract.milestones.length === 0) ? (
              <div className="empty-state">
                <div className="empty-state-icon">📋</div>
                <div className="empty-state-text">暂无履约节点</div>
              </div>
            ) : (
              <div className="milestone-list">
                {contract.milestones.map((milestone) => (
                  <div key={milestone.id} className="milestone-item">
                    <div className="milestone-header">
                      <div className="milestone-name">{milestone.name}</div>
                      <div className="d-flex gap-8">
                        <select
                          className="form-select"
                          style={{ width: 100 }}
                          value={milestone.status}
                          onChange={(e) =>
                            handleMilestoneStatusChange(
                              milestone.id,
                              e.target.value as MilestoneStatus
                            )
                          }
                        >
                          {Object.entries(MILESTONE_STATUS_LABELS).map(([value, label]) => (
                            <option key={value} value={value}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <span
                          className="badge"
                          style={{ backgroundColor: MILESTONE_STATUS_COLORS[milestone.status] }}
                        >
                          {MILESTONE_STATUS_LABELS[milestone.status]}
                        </span>
                      </div>
                    </div>
                    <div className="milestone-details">
                      <span>负责人：{milestone.responsible.name}</span>
                      <span>截止日期：{formatDate(milestone.deadline)}</span>
                    </div>
                    {milestone.notes && (
                      <div style={{ fontSize: 13, color: '#4b5563', marginBottom: 12 }}>
                        备注：{milestone.notes}
                      </div>
                    )}
                    <div className="d-flex gap-8">
                      <button
                        className="btn btn-secondary btn-sm"
                        onClick={() => openMilestoneModal(milestone)}
                      >
                        编辑
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteMilestone(milestone)}
                      >
                        删除
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'logs' && (
          <div>
            <div className="detail-section-title">操作记录</div>

            {(!contract.logs || contract.logs.length === 0) ? (
              <div className="empty-state">
                <div className="empty-state-icon">📝</div>
                <div className="empty-state-text">暂无操作记录</div>
              </div>
            ) : (
              <div>
                {contract.logs.map((log) => (
                  <div key={log.id} className="log-item">
                    <div style={{ flex: 1 }}>
                      <div>
                        <span className="log-action">{log.action}</span>
                        <span className="log-time">{formatDateTime(log.createdAt)}</span>
                      </div>
                      <div className="log-user">操作人：{log.userName}</div>
                      <div className="log-description">{log.description}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {showMilestoneModal && (
        <div className="modal-overlay" onClick={() => setShowMilestoneModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div className="modal-title">
                {editingMilestone ? '编辑履约节点' : '新增履约节点'}
              </div>
              <button className="modal-close" onClick={() => setShowMilestoneModal(false)}>
                ×
              </button>
            </div>

            <div className="form-group">
              <label className="form-label">节点名称 *</label>
              <input
                type="text"
                className="form-input"
                value={milestoneForm.name}
                onChange={(e) =>
                  setMilestoneForm({ ...milestoneForm, name: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">负责人 *</label>
              <select
                className="form-select"
                value={milestoneForm.responsibleId}
                onChange={(e) =>
                  setMilestoneForm({ ...milestoneForm, responsibleId: e.target.value })
                }
                required
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">截止日期 *</label>
              <input
                type="date"
                className="form-input"
                value={milestoneForm.deadline}
                onChange={(e) =>
                  setMilestoneForm({ ...milestoneForm, deadline: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">状态</label>
              <select
                className="form-select"
                value={milestoneForm.status}
                onChange={(e) =>
                  setMilestoneForm({
                    ...milestoneForm,
                    status: e.target.value as MilestoneStatus,
                  })
                }
              >
                {Object.entries(MILESTONE_STATUS_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">备注</label>
              <textarea
                className="form-textarea"
                value={milestoneForm.notes}
                onChange={(e) =>
                  setMilestoneForm({ ...milestoneForm, notes: e.target.value })
                }
              />
            </div>

            <div className="form-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setShowMilestoneModal(false)}
              >
                取消
              </button>
              <button className="btn btn-primary" onClick={handleSaveMilestone}>
                保存
              </button>
            </div>
          </div>
        </div>
      )}
    </Layout>
  );
};

export default ContractDetail;
