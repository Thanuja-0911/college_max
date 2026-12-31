import { Router } from 'express';
import {
  getAllProjects,
  createProject,
  requestToJoinProject,
  handleProjectRequest,
} from '../controllers/projectController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', getAllProjects);
router.post('/', authenticate, createProject);
router.post('/:id/join', authenticate, requestToJoinProject);
router.patch('/:id/requests/:requestId', authenticate, handleProjectRequest);

export default router;
