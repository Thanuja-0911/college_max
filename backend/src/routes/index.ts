import { Router } from 'express';
import authRoutes from './authRoutes.js';
import profileRoutes from './profileRoutes.js';
import searchRoutes from './searchRoutes.js';
import connectionRoutes from './connectionRoutes.js';
import chatRoutes from './chatRoutes.js';
import notificationRoutes from './notificationRoutes.js';
import mentorshipRoutes from './mentorshipRoutes.js';
import projectRoutes from './projectRoutes.js';
import hackathonRoutes from './hackathonRoutes.js';
import moderationRoutes from './moderationRoutes.js';
import aiRoutes from './aiRoutes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/users', searchRoutes);
router.use('/connections', connectionRoutes);
router.use('/', chatRoutes); // /conversations & /messages
router.use('/notifications', notificationRoutes);
router.use('/mentorship', mentorshipRoutes);
router.use('/projects', projectRoutes);
router.use('/hackathons', hackathonRoutes);
router.use('/moderation', moderationRoutes);
router.use('/ai', aiRoutes);

export default router;
