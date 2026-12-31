import { Router } from 'express';
import { getTeamPosts, createTeamPost } from '../controllers/hackathonController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/', getTeamPosts);
router.post('/', authenticate, createTeamPost);

export default router;
