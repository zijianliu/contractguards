import { Response } from 'express';
import { body, param, validationResult } from 'express-validator';
import prisma from '../config/prisma';
import { AuthenticatedRequest, MilestoneStatus } from '../types';

const MILESTONE_STATUS_VALUES: MilestoneStatus[] = ['NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'OVERDUE'];

async function canAccessContract(req: AuthenticatedRequest, contractId: string): Promise<boolean> {
  if (!req.user) return false;
  if (req.user.role === 'ADMIN') return true;

  const contract = await prisma.contract.findUnique({
    where: { id: contractId },
    select: { responsibleId: true },
  });

  return contract !== null && contract.responsibleId === req.user.id;
}

async function createContractLog(
  contractId: string,
  action: string,
  description: string,
  userId: string,
  userName: string
) {
  await prisma.contractLog.create({
    data: {
      contractId,
      action,
      description,
      userId,
      userName,
    },
  });
}

export const milestoneValidators = {
  create: [
    body('name').notEmpty().withMessage('节点名称不能为空').isLength({ max: 200 }).withMessage('节点名称不能超过200个字符'),
    body('responsibleId').notEmpty().withMessage('负责人不能为空'),
    body('deadline').isISO8601().withMessage('截止日期格式不正确'),
    body('status').optional().isIn(MILESTONE_STATUS_VALUES).withMessage('无效的节点状态'),
  ],
  update: [
    param('id').notEmpty().withMessage('节点ID不能为空'),
    body('name').optional().isLength({ max: 200 }).withMessage('节点名称不能超过200个字符'),
    body('deadline').optional().isISO8601().withMessage('截止日期格式不正确'),
    body('status').optional().isIn(MILESTONE_STATUS_VALUES).withMessage('无效的节点状态'),
  ],
};

export const getMilestones = async (req: AuthenticatedRequest, res: Response) => {
  const { contractId } = req.params;

  try {
    const canAccess = await canAccessContract(req, contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限访问此合同的履约节点' });
    }

    const milestones = await prisma.milestone.findMany({
      where: { contractId },
      include: {
        responsible: {
          select: { id: true, name: true },
        },
      },
      orderBy: { deadline: 'asc' },
    });

    res.json({ milestones });
  } catch (error) {
    console.error('获取履约节点错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const getMilestoneById = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const milestone = await prisma.milestone.findUnique({
      where: { id },
      include: {
        responsible: {
          select: { id: true, name: true },
        },
      },
    });

    if (!milestone) {
      return res.status(404).json({ error: '履约节点不存在' });
    }

    const canAccess = await canAccessContract(req, milestone.contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限访问此履约节点' });
    }

    res.json({ milestone });
  } catch (error) {
    console.error('获取履约节点错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const createMilestone = async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { contractId } = req.params;
  const { name, responsibleId, deadline, status, notes } = req.body;

  try {
    const canAccess = await canAccessContract(req, contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限为此合同创建履约节点' });
    }

    const contract = await prisma.contract.findUnique({
      where: { id: contractId },
    });

    if (!contract) {
      return res.status(404).json({ error: '合同不存在' });
    }

    const responsibleUser = await prisma.user.findUnique({
      where: { id: responsibleId },
    });

    if (!responsibleUser) {
      return res.status(400).json({ error: '负责人不存在' });
    }

    const milestone = await prisma.milestone.create({
      data: {
        contractId,
        name,
        responsibleId,
        deadline: new Date(deadline),
        status: status || 'NOT_STARTED',
        notes,
      },
      include: {
        responsible: {
          select: { id: true, name: true },
        },
      },
    });

    if (req.user) {
      await createContractLog(
        contractId,
        '创建履约节点',
        `创建了履约节点：${name}`,
        req.user.id,
        req.user.name
      );
    }

    res.status(201).json({ milestone });
  } catch (error) {
    console.error('创建履约节点错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const updateMilestone = async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;
  const { name, responsibleId, deadline, status, notes } = req.body;

  try {
    const existingMilestone = await prisma.milestone.findUnique({
      where: { id },
    });

    if (!existingMilestone) {
      return res.status(404).json({ error: '履约节点不存在' });
    }

    const canAccess = await canAccessContract(req, existingMilestone.contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限编辑此履约节点' });
    }

    const updateData: any = {};

    if (name !== undefined) updateData.name = name;
    if (deadline !== undefined) updateData.deadline = new Date(deadline);
    if (status !== undefined) updateData.status = status;
    if (notes !== undefined) updateData.notes = notes;

    if (responsibleId && req.user?.role === 'ADMIN') {
      const responsibleUser = await prisma.user.findUnique({
        where: { id: responsibleId },
      });
      if (responsibleUser) {
        updateData.responsibleId = responsibleId;
      }
    }

    const milestone = await prisma.milestone.update({
      where: { id },
      data: updateData,
      include: {
        responsible: {
          select: { id: true, name: true },
        },
      },
    });

    if (req.user) {
      await createContractLog(
        existingMilestone.contractId,
        '编辑履约节点',
        `编辑了履约节点：${milestone.name}`,
        req.user.id,
        req.user.name
      );
    }

    res.json({ milestone });
  } catch (error) {
    console.error('更新履约节点错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const updateMilestoneStatus = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!MILESTONE_STATUS_VALUES.includes(status)) {
    return res.status(400).json({ error: '无效的节点状态' });
  }

  try {
    const existingMilestone = await prisma.milestone.findUnique({
      where: { id },
    });

    if (!existingMilestone) {
      return res.status(404).json({ error: '履约节点不存在' });
    }

    const canAccess = await canAccessContract(req, existingMilestone.contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限修改此履约节点状态' });
    }

    const milestone = await prisma.milestone.update({
      where: { id },
      data: { status },
      include: {
        responsible: {
          select: { id: true, name: true },
        },
      },
    });

    if (req.user) {
      await createContractLog(
        existingMilestone.contractId,
        '状态变更',
        `将履约节点【${milestone.name}】状态变更为：${status}`,
        req.user.id,
        req.user.name
      );
    }

    res.json({ milestone });
  } catch (error) {
    console.error('更新履约节点状态错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const deleteMilestone = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const milestone = await prisma.milestone.findUnique({
      where: { id },
    });

    if (!milestone) {
      return res.status(404).json({ error: '履约节点不存在' });
    }

    const canAccess = await canAccessContract(req, milestone.contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限删除此履约节点' });
    }

    const milestoneName = milestone.name;

    await prisma.milestone.delete({
      where: { id },
    });

    if (req.user) {
      await createContractLog(
        milestone.contractId,
        '删除履约节点',
        `删除了履约节点：${milestoneName}`,
        req.user.id,
        req.user.name
      );
    }

    res.json({ message: '履约节点已删除' });
  } catch (error) {
    console.error('删除履约节点错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};
