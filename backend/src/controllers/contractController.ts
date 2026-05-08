import { Response } from 'express';
import { body, query, param, validationResult } from 'express-validator';
import prisma from '../config/prisma';
import { AuthenticatedRequest, ContractStatus, RiskLevel } from '../types';
import multer from 'multer';
import { v4 as uuidv4 } from 'uuid';
import { MAX_FILE_SIZE, UPLOAD_DIR } from '../config/env';
import { validateFile, ensureUploadDir, readFileContent } from '../utils/fileUtils';
import path from 'path';
import fs from 'fs';

const CONTRACT_STATUS_VALUES: ContractStatus[] = ['DRAFT', 'UNDER_REVIEW', 'SIGNED', 'IN_PERFORMANCE', 'COMPLETED', 'TERMINATED'];
const RISK_LEVEL_VALUES: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

export const contractValidators = {
  create: [
    body('name').notEmpty().withMessage('合同名称不能为空').isLength({ max: 200 }).withMessage('合同名称不能超过200个字符'),
    body('contractNumber').notEmpty().withMessage('合同编号不能为空').isLength({ max: 50 }).withMessage('合同编号不能超过50个字符'),
    body('partyA').notEmpty().withMessage('甲方不能为空').isLength({ max: 200 }).withMessage('甲方不能超过200个字符'),
    body('partyB').notEmpty().withMessage('乙方不能为空').isLength({ max: 200 }).withMessage('乙方不能超过200个字符'),
    body('amount').isNumeric().withMessage('合同金额必须是数字').isFloat({ min: 0 }).withMessage('合同金额不能为负数'),
    body('effectiveDate').isISO8601().withMessage('生效日期格式不正确'),
    body('expiryDate').isISO8601().withMessage('到期日期格式不正确'),
    body('responsibleId').notEmpty().withMessage('负责人不能为空'),
    body('status').optional().isIn(CONTRACT_STATUS_VALUES).withMessage('无效的合同状态'),
    body('riskLevel').optional().isIn(RISK_LEVEL_VALUES).withMessage('无效的风险等级'),
  ],
  update: [
    param('id').notEmpty().withMessage('合同ID不能为空'),
    body('name').optional().isLength({ max: 200 }).withMessage('合同名称不能超过200个字符'),
    body('contractNumber').optional().isLength({ max: 50 }).withMessage('合同编号不能超过50个字符'),
    body('partyA').optional().isLength({ max: 200 }).withMessage('甲方不能超过200个字符'),
    body('partyB').optional().isLength({ max: 200 }).withMessage('乙方不能超过200个字符'),
    body('amount').optional().isNumeric().withMessage('合同金额必须是数字').isFloat({ min: 0 }).withMessage('合同金额不能为负数'),
    body('effectiveDate').optional().isISO8601().withMessage('生效日期格式不正确'),
    body('expiryDate').optional().isISO8601().withMessage('到期日期格式不正确'),
    body('status').optional().isIn(CONTRACT_STATUS_VALUES).withMessage('无效的合同状态'),
    body('riskLevel').optional().isIn(RISK_LEVEL_VALUES).withMessage('无效的风险等级'),
  ],
  query: [
    query('status').optional().isIn(CONTRACT_STATUS_VALUES).withMessage('无效的状态'),
    query('responsibleId').optional().isString().withMessage('负责人ID格式不正确'),
    query('riskLevel').optional().isIn(RISK_LEVEL_VALUES).withMessage('无效的风险等级'),
    query('search').optional().isString().withMessage('搜索关键词格式不正确'),
  ],
};

ensureUploadDir();

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

export const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['application/pdf', 'text/plain'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(null, false);
    }
  },
}).single('file');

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

export const getContracts = async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const { status, responsibleId, riskLevel, search, expiryFrom, expiryTo } = req.query;

    const where: any = {};

    if (req.user?.role !== 'ADMIN') {
      where.responsibleId = req.user?.id;
    }

    if (status) {
      where.status = status;
    }

    if (responsibleId && req.user?.role === 'ADMIN') {
      where.responsibleId = responsibleId;
    }

    if (riskLevel) {
      where.riskLevel = riskLevel;
    }

    if (search) {
      where.OR = [
        { name: { contains: String(search) } },
        { contractNumber: { contains: String(search) } },
        { partyA: { contains: String(search) } },
        { partyB: { contains: String(search) } },
      ];
    }

    if (expiryFrom || expiryTo) {
      where.expiryDate = {};
      if (expiryFrom) {
        where.expiryDate.gte = new Date(String(expiryFrom));
      }
      if (expiryTo) {
        where.expiryDate.lte = new Date(String(expiryTo));
      }
    }

    const contracts = await prisma.contract.findMany({
      where,
      include: {
        responsible: {
          select: { id: true, name: true },
        },
        files: true,
        _count: {
          select: { milestones: true },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });

    res.json({ contracts });
  } catch (error) {
    console.error('获取合同列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const getContractById = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const canAccess = await canAccessContract(req, id);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限访问此合同' });
    }

    const contract = await prisma.contract.findUnique({
      where: { id },
      include: {
        responsible: {
          select: { id: true, name: true },
        },
        files: true,
        aiReview: true,
        milestones: {
          include: {
            responsible: {
              select: { id: true, name: true },
            },
          },
          orderBy: { deadline: 'asc' },
        },
        logs: {
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!contract) {
      return res.status(404).json({ error: '合同不存在' });
    }

    res.json({ contract });
  } catch (error) {
    console.error('获取合同详情错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const createContract = async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  try {
    const {
      name,
      contractNumber,
      partyA,
      partyB,
      amount,
      effectiveDate,
      expiryDate,
      responsibleId,
      status,
      riskLevel,
    } = req.body;

    if (req.user?.role !== 'ADMIN' && responsibleId !== req.user?.id) {
      return res.status(403).json({ error: '普通用户只能创建自己负责的合同' });
    }

    const existingContract = await prisma.contract.findUnique({
      where: { contractNumber },
    });

    if (existingContract) {
      return res.status(400).json({ error: '合同编号已存在' });
    }

    const responsibleUser = await prisma.user.findUnique({
      where: { id: responsibleId },
    });

    if (!responsibleUser) {
      return res.status(400).json({ error: '负责人不存在' });
    }

    const contract = await prisma.contract.create({
      data: {
        name,
        contractNumber,
        partyA,
        partyB,
        amount: parseFloat(amount),
        effectiveDate: new Date(effectiveDate),
        expiryDate: new Date(expiryDate),
        responsibleId,
        status: status || 'DRAFT',
        riskLevel: riskLevel || 'LOW',
      },
      include: {
        responsible: {
          select: { id: true, name: true },
        },
      },
    });

    if (req.user) {
      await createContractLog(
        contract.id,
        '创建合同',
        `创建了合同：${contract.name}`,
        req.user.id,
        req.user.name
      );
    }

    res.status(201).json({ contract });
  } catch (error) {
    console.error('创建合同错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const updateContract = async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;

  try {
    const canAccess = await canAccessContract(req, id);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限编辑此合同' });
    }

    const existingContract = await prisma.contract.findUnique({
      where: { id },
    });

    if (!existingContract) {
      return res.status(404).json({ error: '合同不存在' });
    }

    const updateData: any = {};
    const updateFields = [
      'name',
      'contractNumber',
      'partyA',
      'partyB',
      'amount',
      'effectiveDate',
      'expiryDate',
      'status',
      'riskLevel',
    ];

    for (const field of updateFields) {
      if (req.body[field] !== undefined) {
        if (field === 'amount') {
          updateData[field] = parseFloat(req.body[field]);
        } else if (field === 'effectiveDate' || field === 'expiryDate') {
          updateData[field] = new Date(req.body[field]);
        } else {
          updateData[field] = req.body[field];
        }
      }
    }

    if (req.body.responsibleId && req.user?.role === 'ADMIN') {
      const responsibleUser = await prisma.user.findUnique({
        where: { id: req.body.responsibleId },
      });
      if (responsibleUser) {
        updateData.responsibleId = req.body.responsibleId;
      }
    }

    if (req.body.contractNumber && req.body.contractNumber !== existingContract.contractNumber) {
      const duplicate = await prisma.contract.findUnique({
        where: { contractNumber: req.body.contractNumber },
      });
      if (duplicate && duplicate.id !== id) {
        return res.status(400).json({ error: '合同编号已存在' });
      }
    }

    const contract = await prisma.contract.update({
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
        id,
        '编辑合同',
        `编辑了合同信息`,
        req.user.id,
        req.user.name
      );
    }

    res.json({ contract });
  } catch (error) {
    console.error('更新合同错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const updateContractStatus = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const { status } = req.body;

  if (!CONTRACT_STATUS_VALUES.includes(status)) {
    return res.status(400).json({ error: '无效的合同状态' });
  }

  try {
    const canAccess = await canAccessContract(req, id);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限修改此合同状态' });
    }

    const contract = await prisma.contract.update({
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
        id,
        '状态变更',
        `将合同状态变更为：${status}`,
        req.user.id,
        req.user.name
      );
    }

    res.json({ contract });
  } catch (error) {
    console.error('更新合同状态错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const deleteContract = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const canAccess = await canAccessContract(req, id);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限删除此合同' });
    }

    const contract = await prisma.contract.findUnique({
      where: { id },
    });

    if (!contract) {
      return res.status(404).json({ error: '合同不存在' });
    }

    await prisma.contract.delete({
      where: { id },
    });

    res.json({ message: '合同已删除' });
  } catch (error) {
    console.error('删除合同错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const uploadContractFile = (req: AuthenticatedRequest, res: Response) => {
  upload(req, res, async (err: any) => {
    if (err) {
      return res.status(400).json({ error: err.message || '文件上传失败' });
    }

    const { id } = req.params;
    const file = req.file;

    if (!file) {
      return res.status(400).json({ error: '请上传有效的文件（PDF或TXT）' });
    }

    const validation = validateFile(file);
    if (!validation.valid) {
      if (file.path) {
        fs.unlinkSync(file.path);
      }
      return res.status(400).json({ error: validation.error });
    }

    try {
      const canAccess = await canAccessContract(req, id);
      if (!canAccess) {
        fs.unlinkSync(file.path);
        return res.status(403).json({ error: '无权限上传文件到此合同' });
      }

      const contractFile = await prisma.contractFile.create({
        data: {
          contractId: id,
          originalName: file.originalname,
          storedName: file.filename,
          filePath: file.path,
          fileSize: file.size,
          mimeType: file.mimetype,
        },
      });

      if (req.user) {
        await createContractLog(
          id,
          '上传文件',
          `上传了文件：${file.originalname}`,
          req.user.id,
          req.user.name
        );
      }

      res.status(201).json({ file: contractFile });
    } catch (error) {
      if (file.path) {
        fs.unlinkSync(file.path);
      }
      console.error('上传文件错误:', error);
      res.status(500).json({ error: '服务器内部错误' });
    }
  });
};

export const getContractFileContent = async (req: AuthenticatedRequest, res: Response) => {
  const { fileId } = req.params;

  try {
    const contractFile = await prisma.contractFile.findUnique({
      where: { id: fileId },
    });

    if (!contractFile) {
      return res.status(404).json({ error: '文件不存在' });
    }

    const canAccess = await canAccessContract(req, contractFile.contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限访问此文件' });
    }

    if (contractFile.mimeType !== 'text/plain') {
      return res.status(400).json({ error: '仅支持读取 TXT 文件内容' });
    }

    const content = await readFileContent(contractFile.filePath);
    res.json({ content });
  } catch (error) {
    console.error('读取文件内容错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const deleteContractFile = async (req: AuthenticatedRequest, res: Response) => {
  const { fileId } = req.params;

  try {
    const contractFile = await prisma.contractFile.findUnique({
      where: { id: fileId },
    });

    if (!contractFile) {
      return res.status(404).json({ error: '文件不存在' });
    }

    const canAccess = await canAccessContract(req, contractFile.contractId);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限删除此文件' });
    }

    if (fs.existsSync(contractFile.filePath)) {
      fs.unlinkSync(contractFile.filePath);
    }

    await prisma.contractFile.delete({
      where: { id: fileId },
    });

    if (req.user) {
      await createContractLog(
        contractFile.contractId,
        '删除文件',
        `删除了文件：${contractFile.originalName}`,
        req.user.id,
        req.user.name
      );
    }

    res.json({ message: '文件已删除' });
  } catch (error) {
    console.error('删除文件错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};

export const getUsers = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const users = await prisma.user.findMany({
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
      },
    });
    res.json({ users });
  } catch (error) {
    console.error('获取用户列表错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};
