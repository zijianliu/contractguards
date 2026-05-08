import { Router } from 'express';
import { authenticateToken } from '../middleware/auth';
import { runAIReview, getAIReview, aiReviewValidators } from '../controllers/aiReviewController';

const router = Router();

router.use(authenticateToken);

router.post('/:id', aiReviewValidators.create, runAIReview);
router.get('/:id', getAIReview);

export default router;
