import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const hashedPassword = await bcrypt.hash('password123', 10);

  const admin = await prisma.user.upsert({
    where: { username: 'admin' },
    update: {},
    create: {
      username: 'admin',
      password: hashedPassword,
      name: '系统管理员',
      role: 'ADMIN',
    },
  });

  const user1 = await prisma.user.upsert({
    where: { username: 'zhangsan' },
    update: {},
    create: {
      username: 'zhangsan',
      password: hashedPassword,
      name: '张三',
      role: 'USER',
    },
  });

  const user2 = await prisma.user.upsert({
    where: { username: 'lisi' },
    update: {},
    create: {
      username: 'lisi',
      password: hashedPassword,
      name: '李四',
      role: 'USER',
    },
  });

  const contracts = [
    {
      name: '软件开发服务合同',
      contractNumber: 'HT-2026-001',
      partyA: '甲公司科技有限公司',
      partyB: '乙公司信息科技有限公司',
      amount: 500000,
      effectiveDate: new Date('2026-01-01'),
      expiryDate: new Date('2026-12-31'),
      responsibleId: user1.id,
      status: 'IN_PERFORMANCE',
      riskLevel: 'MEDIUM',
    },
    {
      name: '设备采购合同',
      contractNumber: 'HT-2026-002',
      partyA: '丙公司贸易有限公司',
      partyB: '丁公司设备制造有限公司',
      amount: 1200000,
      effectiveDate: new Date('2026-02-01'),
      expiryDate: new Date('2026-08-31'),
      responsibleId: user1.id,
      status: 'SIGNED',
      riskLevel: 'LOW',
    },
    {
      name: '咨询服务合同',
      contractNumber: 'HT-2026-003',
      partyA: '甲公司科技有限公司',
      partyB: '戊咨询公司',
      amount: 80000,
      effectiveDate: new Date('2026-03-01'),
      expiryDate: new Date('2026-06-30'),
      responsibleId: user2.id,
      status: 'UNDER_REVIEW',
      riskLevel: 'HIGH',
    },
    {
      name: '维护服务合同',
      contractNumber: 'HT-2025-004',
      partyA: '甲公司科技有限公司',
      partyB: '己技术服务公司',
      amount: 200000,
      effectiveDate: new Date('2025-01-01'),
      expiryDate: new Date('2025-12-31'),
      responsibleId: user2.id,
      status: 'COMPLETED',
      riskLevel: 'LOW',
    },
  ];

  for (const contractData of contracts) {
    await prisma.contract.upsert({
      where: { contractNumber: contractData.contractNumber },
      update: {},
      create: contractData,
    });
  }

  console.log('数据库种子数据初始化完成！');
  console.log('');
  console.log('默认用户账户：');
  console.log('  管理员 - 用户名: admin, 密码: password123');
  console.log('  普通用户张三 - 用户名: zhangsan, 密码: password123');
  console.log('  普通用户李四 - 用户名: lisi, 密码: password123');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
