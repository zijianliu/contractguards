import { Response } from 'express';
import { param, validationResult } from 'express-validator';
import prisma from '../config/prisma';
import { AuthenticatedRequest, RiskLevel } from '../types';
import AIProviderFactory from '../providers/ai-provider-factory';
import { readFileContent } from '../utils/fileUtils';

const RISK_LEVEL_VALUES: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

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

export const aiReviewValidators = {
  create: [param('id').notEmpty().withMessage('合同ID不能为空')],
};

export const runAIReview = async (req: AuthenticatedRequest, res: Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { id } = req.params;

  try {
    const canAccess = await canAccessContract(req, id);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限访问此合同' });
    }

    const contract = await prisma.contract.findUnique({
      where: { id },
      include: {
        files: true,
      },
    });

    if (!contract) {
      return res.status(404).json({ error: '合同不存在' });
    }

    let fileContent = '';
    const txtFile = contract.files.find((f) => f.mimeType === 'text/plain');

    if (txtFile) {
      try {
        fileContent = await readFileContent(txtFile.filePath);
      } catch (err) {
        console.error('读取文件内容失败:', err);
      }
    }

    if (!fileContent) {
      fileContent = `合同名称：${contract.name}\n合同编号：${contract.contractNumber}\n甲方：${contract.partyA}\n乙方：${contract.partyB}\n合同金额：${contract.amount}\n生效日期：${contract.effectiveDate}\n到期日期：${contract.expiryDate}`;
    }

    const aiProvider = AIProviderFactory.getProvider();
    const result = await aiProvider.reviewContract(fileContent, contract.name);

    let overallRisk: RiskLevel = RISK_LEVEL_VALUES.includes(result.overallRisk as RiskLevel) 
      ? (result.overallRisk as RiskLevel) 
      : 'MEDIUM';

    const existingReview = await prisma.aIReview.findUnique({
      where: { contractId: id },
    });

    let aiReview;
    if (existingReview) {
      aiReview = await prisma.aIReview.update({
        where: { contractId: id },
        data: {
          summary: result.summary,
          riskClauses: result.riskClauses,
          paymentNodes: result.paymentNodes,
          deliveryObligations: result.deliveryObligations,
          breachLiability: result.breachLiability,
          keyDates: result.keyDates,
          overallRisk,
          suggestions: result.suggestions,
        },
      });
    } else {
      aiReview = await prisma.aIReview.create({
        data: {
          contractId: id,
          summary: result.summary,
          riskClauses: result.riskClauses,
          paymentNodes: result.paymentNodes,
          deliveryObligations: result.deliveryObligations,
          breachLiability: result.breachLiability,
          keyDates: result.keyDates,
          overallRisk,
          suggestions: result.suggestions,
        },
      });
    }

    await prisma.contract.update({
      where: { id },
      data: { riskLevel: overallRisk },
    });

    if (req.user) {
      await createContractLog(
        id,
        'AI评审',
        `完成 AI 合同评审，风险等级：${overallRisk}`,
        req.user.id,
        req.user.name
      );
    }

    res.json({ aiReview });
  } catch (error) {
    console.error('AI评审错误:', error);
    res.status(500).json({ error: 'AI评审失败，请稍后重试' });
  }
};

export const getAIReview = async (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;

  try {
    const canAccess = await canAccessContract(req, id);
    if (!canAccess) {
      return res.status(403).json({ error: '无权限访问此合同' });
    }

    const aiReview = await prisma.aIReview.findUnique({
      where: { contractId: id },
    });

    res.json({ aiReview });
  } catch (error) {
    console.error('获取AI评审结果错误:', error);
    res.status(500).json({ error: '服务器内部错误' });
  }
};
