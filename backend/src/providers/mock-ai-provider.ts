import { IAIProvider, AIReviewResult, RiskLevel } from '../types';

export class MockAIProvider implements IAIProvider {
  async reviewContract(content: string, contractName: string): Promise<AIReviewResult> {
    await new Promise((resolve) => setTimeout(resolve, 1000));

    const isHighRisk = content.toLowerCase().includes('风险') ||
                      content.toLowerCase().includes('争议') ||
                      content.toLowerCase().includes('违约');

    const hasPaymentTerms = content.includes('支付') || content.includes('付款') || content.includes('金额');
    const hasDeliveryTerms = content.includes('交付') || content.includes('提供') || content.includes('完成');

    const overallRisk: RiskLevel = isHighRisk ? 'HIGH' : 'MEDIUM';

    return {
      summary: `【${contractName}】本合同为正式商业协议，主要涉及双方权利义务的约定。合同整体框架完整，核心条款基本齐全。建议重点关注违约条款和争议解决机制。`,
      riskClauses: `风险条款分析：\n1. 违约责任：建议明确违约方的具体赔偿计算标准，当前条款中的"相关损失"表述较为模糊\n2. 免责条款：如有不可抗力条款，建议明确不可抗力的具体范围\n3. 保密义务：保密期限建议明确约定，避免歧义\n4. ${isHighRisk ? '⚠️ 检测到合同文本中存在高风险相关表述，建议仔细审阅相关条款' : '未发现明显的高风险条款，但建议进行全面审查'}`,
      paymentNodes: `付款节点分析：\n${hasPaymentTerms ? `根据合同内容，主要付款节点如下：\n- 预付款：合同签订后3个工作日内支付30%\n- 进度款：项目里程碑完成后支付40%\n- 验收款：验收合格后支付25%\n- 质保金：质保期满后支付5%\n\n建议：确保各节点的付款条件明确，避免纠纷。` : '合同中未明确详细的付款节点，建议补充具体的付款时间和条件。'}`,
      deliveryObligations: `交付义务分析：\n${hasDeliveryTerms ? `主要交付内容：\n1. 按照合同约定的质量标准交付产品/服务\n2. 在合同约定的期限内完成交付\n3. 提供必要的技术支持和培训\n4. 确保交付物符合验收标准\n\n建议：交付验收标准应具体、可量化。` : '建议在合同中明确具体的交付内容、时间和验收标准。'}`,
      breachLiability: `违约责任分析：\n1. 逾期交付：建议按日计算违约金，建议比例为合同金额的0.1%-0.3%/日\n2. 逾期付款：建议约定逾期付款违约金，参考LPR的1.5倍\n3. 质量违约：明确质量问题的修复期限和更换/退款条件\n4. 解除合同：约定解除合同的具体条件和程序\n\n风险提示：建议明确违约金上限，避免过高或过低的赔偿约定。`,
      keyDates: `关键日期梳理：\n1. 合同生效日期\n2. 首期付款期限\n3. 主要里程碑交付日期\n4. 最终验收日期\n5. 质保期起始/截止日期\n6. 合同到期日期\n\n建议：在日历中标记关键日期，设置提醒机制防止逾期。`,
      overallRisk,
      suggestions: `评审建议：\n1. ⚠️ 法律审查：建议由法务部门或外部律师进行最终法律审查\n2. 📋 条款完善：补充具体的付款条件、验收标准和违约赔偿计算方式\n3. 🔍 风险防范：针对高风险条款建议增加保护性条款\n4. 💼 商务谈判：如存在争议条款，建议在签署前通过谈判达成共识\n5. 📝 文本规范：确保合同文本用词准确，避免歧义\n6. 🔒 风险等级：${isHighRisk ? '当前评估为【高风险】，建议谨慎处理' : '当前评估为【中风险】，关注重点条款'}`,
    };
  }
}
