import { describe, test, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import contractRoutes from '../src/routes/contracts';
import aiReviewRoutes from '../src/routes/aiReview';
import { IAIProvider, AIReviewResult, UserRole, ContractStatus, RiskLevel } from '../src/types';
import AIProviderFactory from '../src/providers/ai-provider-factory';

class TestAIProvider implements IAIProvider {
  async reviewContract(content: string, contractName: string): Promise<AIReviewResult> {
    return {
      summary: '测试摘要',
      riskClauses: '测试风险条款',
      paymentNodes: '测试付款节点',
      deliveryObligations: '测试交付义务',
      breachLiability: '测试违约责任',
      keyDates: '测试关键日期',
      overallRisk: 'HIGH',
      suggestions: '测试建议',
    };
  }
}

const prisma = new PrismaClient({
  datasources: {
    db: {
      url: 'file:./dev.db',
    },
  },
});

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key-change-in-production';

const app = express();
app.use(express.json());
app.use('/api/contracts', contractRoutes);
app.use('/api/ai-review', aiReviewRoutes);

let adminToken: string;
let adminUser: any;
let testContractId: string;

beforeEach(async () => {
  try {
    await prisma.contractLog.deleteMany();
  } catch (e) {}
  try {
    await prisma.milestone.deleteMany();
  } catch (e) {}
  try {
    await prisma.aIReview.deleteMany();
  } catch (e) {}
  try {
    await prisma.contractFile.deleteMany();
  } catch (e) {}
  try {
    await prisma.contract.deleteMany();
  } catch (e) {}
  try {
    await prisma.user.deleteMany();
  } catch (e) {}

  AIProviderFactory.setProvider(new TestAIProvider());

  const hashedPassword = await bcrypt.hash('testpass123', 10);

  adminUser = await prisma.user.create({
    data: {
      username: 'admin_ai_test',
      password: hashedPassword,
      name: '测试管理员',
      role: 'ADMIN' as UserRole,
    },
  });

  adminToken = jwt.sign(
    { userId: adminUser.id, username: adminUser.username, name: adminUser.name, role: adminUser.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  const createRes = await request(app)
    .post('/api/contracts')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'AI Test Contract',
      contractNumber: 'AI-TEST-001',
      partyA: 'Company A',
      partyB: 'Company B',
      amount: 100000,
      effectiveDate: '2026-01-01',
      expiryDate: '2026-12-31',
      responsibleId: adminUser.id,
      status: 'DRAFT' as ContractStatus,
      riskLevel: 'LOW' as RiskLevel,
    });

  expect(createRes.statusCode).toBe(201);
  testContractId = createRes.body.contract.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('AI Review Tests', () => {
  test('可以触发AI评审', async () => {
    const res = await request(app)
      .post(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.aiReview).toBeDefined();
    expect(res.body.aiReview.summary).toBe('测试摘要');
    expect(res.body.aiReview.overallRisk).toBe('HIGH');
  });

  test('AI评审结果保存到数据库', async () => {
    await request(app)
      .post(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const getRes = await request(app)
      .get(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.aiReview).toBeDefined();
    expect(getRes.body.aiReview.riskClauses).toBe('测试风险条款');
    expect(getRes.body.aiReview.paymentNodes).toBe('测试付款节点');
  });

  test('AI评审包含所有必要字段', async () => {
    const res = await request(app)
      .post(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const review = res.body.aiReview;
    expect(review.summary).toBeDefined();
    expect(review.riskClauses).toBeDefined();
    expect(review.paymentNodes).toBeDefined();
    expect(review.deliveryObligations).toBeDefined();
    expect(review.breachLiability).toBeDefined();
    expect(review.keyDates).toBeDefined();
    expect(review.overallRisk).toBeDefined();
    expect(review.suggestions).toBeDefined();
  });

  test('重新评审会更新现有记录', async () => {
    await request(app)
      .post(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const secondRes = await request(app)
      .post(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const getRes = await request(app)
      .get(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.body.aiReview.id).toBe(secondRes.body.aiReview.id);
  });

  test('合同风险等级会被AI评审更新', async () => {
    await request(app)
      .post(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    const contractRes = await request(app)
      .get(`/api/contracts/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(contractRes.body.contract.riskLevel).toBe('HIGH');
  });

  test('无权限用户不能触发AI评审', async () => {
    const hashedPassword = await bcrypt.hash('testpass123', 10);

    const otherUser = await prisma.user.create({
      data: {
        username: 'other_user',
        password: hashedPassword,
        name: '其他用户',
        role: 'USER' as UserRole,
      },
    });

    const otherToken = jwt.sign(
      { userId: otherUser.id, username: otherUser.username, name: otherUser.name, role: otherUser.role },
      JWT_SECRET,
      { expiresIn: '1h' }
    );

    const res = await request(app)
      .post(`/api/ai-review/${testContractId}`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(res.statusCode).toBe(403);
  });
});
