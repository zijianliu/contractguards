import express from 'express';
import cors from 'cors';
import { PORT } from './config/env';

import authRoutes from './routes/auth';
import contractRoutes from './routes/contracts';
import aiReviewRoutes from './routes/aiReview';
import milestoneRoutes from './routes/milestones';

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'ContractGuard API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/ai-review', aiReviewRoutes);
app.use('/api/milestones', milestoneRoutes);

app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error(err.stack);
  res.status(500).json({ error: '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`ContractGuard Backend Server is running on port ${PORT}`);
});

export default app;
