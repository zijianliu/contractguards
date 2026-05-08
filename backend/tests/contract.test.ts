import { describe, test, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import contractRoutes from '../src/routes/contracts';
import authRoutes from '../src/routes/auth';
import { UserRole, ContractStatus, RiskLevel } from '../src/types';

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
app.use('/api/auth', authRoutes);
app.use('/api/contracts', contractRoutes);

let adminToken: string;
let userToken: string;
let adminUser: any;
let normalUser: any;
let createdContractId: string;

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

  const hashedPassword = await bcrypt.hash('testpass123', 10);

  adminUser = await prisma.user.create({
    data: {
      username: 'admin_test',
      password: hashedPassword,
      name: '测试管理员',
      role: 'ADMIN' as UserRole,
    },
  });

  normalUser = await prisma.user.create({
    data: {
      username: 'user_test',
      password: hashedPassword,
      name: '测试用户',
      role: 'USER' as UserRole,
    },
  });

  adminToken = jwt.sign(
    { userId: adminUser.id, username: adminUser.username, name: adminUser.name, role: adminUser.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );

  userToken = jwt.sign(
    { userId: normalUser.id, username: normalUser.username, name: normalUser.name, role: normalUser.role },
    JWT_SECRET,
    { expiresIn: '1h' }
  );
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Contract CRUD Tests', () => {
  test('管理员可以创建合同', async () => {
    const res = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '测试合同',
        contractNumber: 'TEST-001',
        partyA: '甲方公司',
        partyB: '乙方公司',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
        status: 'DRAFT' as ContractStatus,
        riskLevel: 'LOW' as RiskLevel,
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.contract).toBeDefined();
    expect(res.body.contract.name).toBe('测试合同');
    expect(res.body.contract.contractNumber).toBe('TEST-001');
    createdContractId = res.body.contract.id;
  });

  test('创建合同缺少必填字段返回400错误', async () => {
    const res = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '测试合同',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  test('创建重复合同编号返回400错误', async () => {
    await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '合同1',
        contractNumber: 'DUP-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    const res = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '合同2',
        contractNumber: 'DUP-001',
        partyA: '甲',
        partyB: '乙',
        amount: 200000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.error).toBe('合同编号已存在');
  });

  test('可以获取合同详情', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '详情测试合同',
        contractNumber: 'DETAIL-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    const getRes = await request(app)
      .get(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.contract).toBeDefined();
    expect(getRes.body.contract.name).toBe('详情测试合同');
  });

  test('可以更新合同信息', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '原始名称',
        contractNumber: 'UPDATE-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    const updateRes = await request(app)
      .put(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '更新后的名称',
        amount: 200000,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.contract.name).toBe('更新后的名称');
    expect(updateRes.body.contract.amount).toBe(200000);
  });

  test('可以更新合同状态', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '状态测试',
        contractNumber: 'STATUS-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
        status: 'DRAFT' as ContractStatus,
      });

    const updateRes = await request(app)
      .patch(`/api/contracts/${createRes.body.contract.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'UNDER_REVIEW' as ContractStatus,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.contract.status).toBe('UNDER_REVIEW');
  });

  test('可以删除合同', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '删除测试',
        contractNumber: 'DELETE-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    const deleteRes = await request(app)
      .delete(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.statusCode).toBe(200);

    const getRes = await request(app)
      .get(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.statusCode).toBe(404);
  });
});

describe('Contract Filter Tests', () => {
  beforeEach(async () => {
    await prisma.contract.createMany({
      data: [
        {
          name: 'Contract 1 Draft Admin',
          contractNumber: 'FILTER-001',
          partyA: 'Party A',
          partyB: 'Party B',
          amount: 100000,
          effectiveDate: new Date('2026-01-01'),
          expiryDate: new Date('2026-06-30'),
          responsibleId: adminUser.id,
          status: 'DRAFT' as ContractStatus,
          riskLevel: 'LOW' as RiskLevel,
        },
        {
          name: 'Contract 2 Review Admin',
          contractNumber: 'FILTER-002',
          partyA: 'Party A',
          partyB: 'Party B',
          amount: 200000,
          effectiveDate: new Date('2026-02-01'),
          expiryDate: new Date('2026-07-31'),
          responsibleId: adminUser.id,
          status: 'UNDER_REVIEW' as ContractStatus,
          riskLevel: 'MEDIUM' as RiskLevel,
        },
        {
          name: 'Contract 3 Signed User',
          contractNumber: 'FILTER-003',
          partyA: 'Party A',
          partyB: 'Party B',
          amount: 300000,
          effectiveDate: new Date('2026-03-01'),
          expiryDate: new Date('2026-08-31'),
          responsibleId: normalUser.id,
          status: 'SIGNED' as ContractStatus,
          riskLevel: 'HIGH' as RiskLevel,
        },
      ],
    });
  });

  test('按合同状态筛选', async () => {
    const res = await request(app)
      .get('/api/contracts?status=DRAFT')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.contracts.length).toBe(1);
    expect(res.body.contracts[0].status).toBe('DRAFT');
  });

  test('按风险等级筛选', async () => {
    const res = await request(app)
      .get('/api/contracts?riskLevel=HIGH')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.contracts.length).toBe(1);
    expect(res.body.contracts[0].riskLevel).toBe('HIGH');
  });

  test('按关键词搜索', async () => {
    const res = await request(app)
      .get('/api/contracts?search=Draft')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.contracts.length).toBe(1);
    expect(res.body.contracts[0].name).toContain('Draft');
  });

  test('按到期日期范围筛选', async () => {
    const res = await request(app)
      .get('/api/contracts?expiryFrom=2026-06-01&expiryTo=2026-07-31')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.contracts.length).toBeGreaterThanOrEqual(1);
  });

  test('管理员按负责人筛选', async () => {
    const res = await request(app)
      .get(`/api/contracts?responsibleId=${normalUser.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.contracts.length).toBe(1);
    expect(res.body.contracts[0].responsibleId).toBe(normalUser.id);
  });

  test('普通用户只能看到自己的合同', async () => {
    const res = await request(app)
      .get('/api/contracts')
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(200);
    res.body.contracts.forEach((contract: any) => {
      expect(contract.responsibleId).toBe(normalUser.id);
    });
  });
});

describe('Permission Tests', () => {
  test('普通用户不能访问他人负责的合同详情', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '他人合同',
        contractNumber: 'OTHER-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    const getRes = await request(app)
      .get(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(getRes.statusCode).toBe(403);
    expect(getRes.body.error).toBe('无权限访问此合同');
  });

  test('普通用户不能编辑他人负责的合同', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '不能编辑的合同',
        contractNumber: 'NOEDIT-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    const updateRes = await request(app)
      .put(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: '尝试修改',
      });

    expect(updateRes.statusCode).toBe(403);
    expect(updateRes.body.error).toBe('无权限编辑此合同');
  });

  test('普通用户不能删除他人负责的合同', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '不能删除的合同',
        contractNumber: 'NODELETE-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: adminUser.id,
      });

    const deleteRes = await request(app)
      .delete(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(deleteRes.statusCode).toBe(403);
    expect(deleteRes.body.error).toBe('无权限删除此合同');
  });

  test('管理员可以访问所有合同', async () => {
    const createRes = await request(app)
      .post('/api/contracts')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: '李四的合同',
        contractNumber: 'ADMIN-001',
        partyA: '甲',
        partyB: '乙',
        amount: 100000,
        effectiveDate: '2026-01-01',
        expiryDate: '2026-12-31',
        responsibleId: normalUser.id,
      });

    const getRes = await request(app)
      .get(`/api/contracts/${createRes.body.contract.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.contract).toBeDefined();
  });
});
