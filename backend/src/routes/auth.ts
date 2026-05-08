import { Router } from 'express';
import { login, getCurrentUser, loginValidators } from '../controllers/authController';

const router = Router();

router.post('/login', loginValidators, login);
router.get('/me', getCurrentUser);

export default router;
