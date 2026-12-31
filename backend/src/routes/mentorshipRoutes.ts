import { Router } from 'express';
import {
  getMentors,
  getMentorById,
  requestMentorship,
  updateMentorshipStatus,
  getMyMentorships,
} from '../controllers/mentorshipController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();

router.get('/mentors', getMentors);
router.get('/mentors/:id', getMentorById);
router.post('/request', authenticate, requestMentorship);
router.patch('/:id', authenticate, updateMentorshipStatus);
router.get('/my', authenticate, getMyMentorships);

export default router;
