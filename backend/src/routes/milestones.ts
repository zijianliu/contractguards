import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import {
  getMilestones,
  getMilestoneById,
  createMilestone,
  updateMilestone,
  updateMilestoneStatus,
  deleteMilestone,
  milestoneValidators,
} from '../controllers/milestoneController';

const router = Router();

router.use(authenticateToken);

router.get('/contract/:contractId', getMilestones);
router.post('/contract/:contractId', milestoneValidators.create, createMilestone);

router.get('/:id', getMilestoneById);
router.put('/:id', milestoneValidators.update, updateMilestone);
router.patch('/:id/status', updateMilestoneStatus);
router.delete('/:id', deleteMilestone);

export default router;
