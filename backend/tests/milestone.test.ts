import { describe, test, expect, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import express from 'express';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import contractRoutes from '../src/routes/contracts';
import milestoneRoutes from '../src/routes/milestones';
import { UserRole, ContractStatus, RiskLevel, MilestoneStatus } from '../src/types';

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
app.use('/api/milestones', milestoneRoutes);

let adminToken: string;
let userToken: string;
let adminUser: any;
let normalUser: any;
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

  const hashedPassword = await bcrypt.hash('testpass123', 10);

  adminUser = await prisma.user.create({
    data: {
      username: 'admin_ms_test',
      password: hashedPassword,
      name: '测试管理员',
      role: 'ADMIN' as UserRole,
    },
  });

  normalUser = await prisma.user.create({
    data: {
      username: 'user_ms_test',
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

  const createRes = await request(app)
    .post('/api/contracts')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      name: 'Milestone Test Contract',
      contractNumber: 'MS-TEST-001',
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

describe('Milestone CRUD Tests', () => {
  test('可以创建履约节点', async () => {
    const res = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '节点1-需求评审',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
        notes: '需要完成需求评审',
      });

    expect(res.statusCode).toBe(201);
    expect(res.body.milestone).toBeDefined();
    expect(res.body.milestone.name).toBe('节点1-需求评审');
    expect(res.body.milestone.status).toBe('NOT_STARTED');
  });

  test('创建履约节点缺少必填字段返回400', async () => {
    const res = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '测试节点',
      });

    expect(res.statusCode).toBe(400);
    expect(res.body.errors).toBeDefined();
  });

  test('可以获取合同的所有履约节点', async () => {
    await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '节点1',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
      });

    await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '节点2',
        responsibleId: adminUser.id,
        deadline: '2026-03-01',
      });

    const res = await request(app)
      .get(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.milestones.length).toBe(2);
  });

  test('可以获取单个履约节点详情', async () => {
    const createRes = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '详情测试节点',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
        notes: '测试备注',
      });

    const getRes = await request(app)
      .get(`/api/milestones/${createRes.body.milestone.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.statusCode).toBe(200);
    expect(getRes.body.milestone.name).toBe('详情测试节点');
    expect(getRes.body.milestone.notes).toBe('测试备注');
  });

  test('可以更新履约节点信息', async () => {
    const createRes = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '原始节点',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
      });

    const updateRes = await request(app)
      .put(`/api/milestones/${createRes.body.milestone.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '更新后的节点',
        notes: '新增备注',
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.milestone.name).toBe('更新后的节点');
    expect(updateRes.body.milestone.notes).toBe('新增备注');
  });

  test('可以删除履约节点', async () => {
    const createRes = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '待删除节点',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
      });

    const deleteRes = await request(app)
      .delete(`/api/milestones/${createRes.body.milestone.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(deleteRes.statusCode).toBe(200);

    const getRes = await request(app)
      .get(`/api/milestones/${createRes.body.milestone.id}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.statusCode).toBe(404);
  });
});

describe('Milestone Status Flow Tests', () => {
  test('可以从未开始流转到进行中', async () => {
    const createRes = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '状态测试节点',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
        status: 'NOT_STARTED' as MilestoneStatus,
      });

    const updateRes = await request(app)
      .patch(`/api/milestones/${createRes.body.milestone.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'IN_PROGRESS' as MilestoneStatus,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.milestone.status).toBe('IN_PROGRESS');
  });

  test('可以从进行中流转到已完成', async () => {
    const createRes = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '状态测试节点2',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
        status: 'IN_PROGRESS' as MilestoneStatus,
      });

    const updateRes = await request(app)
      .patch(`/api/milestones/${createRes.body.milestone.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'COMPLETED' as MilestoneStatus,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.milestone.status).toBe('COMPLETED');
  });

  test('可以流转到已逾期状态', async () => {
    const createRes = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '逾期测试节点',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
      });

    const updateRes = await request(app)
      .patch(`/api/milestones/${createRes.body.milestone.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'OVERDUE' as MilestoneStatus,
      });

    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.milestone.status).toBe('OVERDUE');
  });

  test('使用无效状态返回400', async () => {
    const createRes = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '无效状态测试',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
      });

    const updateRes = await request(app)
      .patch(`/api/milestones/${createRes.body.milestone.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        status: 'INVALID_STATUS',
      });

    expect(updateRes.statusCode).toBe(400);
    expect(updateRes.body.error).toBe('无效的节点状态');
  });
});

describe('Milestone Permission Tests', () => {
  test('无权限用户不能为他人合同创建履约节点', async () => {
    const res = await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        name: '测试节点',
        responsibleId: normalUser.id,
        deadline: '2026-02-01',
      });

    expect(res.statusCode).toBe(403);
  });

  test('无权限用户不能查看他人合同的履约节点', async () => {
    await request(app)
      .post(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: '测试节点',
        responsibleId: adminUser.id,
        deadline: '2026-02-01',
      });

    const res = await request(app)
      .get(`/api/milestones/contract/${testContractId}`)
      .set('Authorization', `Bearer ${userToken}`);

    expect(res.statusCode).toBe(403);
  });
});
