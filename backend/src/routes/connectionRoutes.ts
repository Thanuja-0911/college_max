import { Router } from 'express';
import {
  sendConnectionRequest,
  acceptConnection,
  rejectConnection,
  deleteConnection,
  getConnections,
  getPendingConnections,
} from '../controllers/connectionController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.post('/request', authenticate, sendConnectionRequest);
router.post('/:id/accept', authenticate, acceptConnection);
router.post('/:id/reject', authenticate, rejectConnection);
router.delete('/:id', authenticate, deleteConnection);
router.get('/', authenticate, getConnections);
router.get('/pending', authenticate, getPendingConnections);

export default router;
