import { Router } from 'express';
import {
  reportUser,
  blockUser,
  unblockUser,
  getAdminStats,
  getAdminReports,
} from '../controllers/moderationController.js';
import { authenticate } from '../middleware/auth.js';
import { requireRole } from '../middleware/authorize.js';

const router = Router();

router.post('/report', authenticate, reportUser);
router.post('/block', authenticate, blockUser);
router.delete('/unblock/:blockedUserId', authenticate, unblockUser);

// Admin only routes
router.get('/admin/stats', authenticate, requireRole(['ADMIN']), getAdminStats);
router.get('/admin/reports', authenticate, requireRole(['ADMIN']), getAdminReports);

export default router;
