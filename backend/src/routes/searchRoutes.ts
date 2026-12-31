import { Router } from 'express';
import { searchUsers, getRecommendations } from '../controllers/searchController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/search', searchUsers);
router.get('/recommendations', authenticate, getRecommendations);

export default router;
