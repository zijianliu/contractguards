import { Router } from 'express';
import { authenticateToken, requireAdmin } from '../middleware/auth';
import {
  getContracts,
  getContractById,
  createContract,
  updateContract,
  updateContractStatus,
  deleteContract,
  uploadContractFile,
  getContractFileContent,
  deleteContractFile,
  getUsers,
  contractValidators,
} from '../controllers/contractController';

const router = Router();

router.use(authenticateToken);

router.get('/users', getUsers);

router.get('/', contractValidators.query, getContracts);
router.post('/', contractValidators.create, createContract);

router.get('/:id', getContractById);
router.put('/:id', contractValidators.update, updateContract);
router.patch('/:id/status', updateContractStatus);
router.delete('/:id', deleteContract);

router.post('/:id/files', uploadContractFile);
router.get('/files/:fileId/content', getContractFileContent);
router.delete('/files/:fileId', deleteContractFile);

export default router;
