import { Router } from 'express';
import {
  getProfile,
  updateProfile,
  uploadProfilePhoto,
  addSkill,
  removeSkill,
  addProject,
  updateProject,
  deleteProject,
  addExperience,
  deleteExperience,
  addAchievement,
  deleteAchievement,
} from '../controllers/profileController.js';
import { authenticate } from '../middleware/auth.js';
import { upload } from '../middleware/upload.js';

const router = Router();

router.put('/', authenticate, updateProfile);
router.post('/upload-photo', authenticate, upload.single('photo'), uploadProfilePhoto);

router.post('/skills', authenticate, addSkill);
router.delete('/skills/:skillId', authenticate, removeSkill);

router.post('/projects', authenticate, addProject);
router.put('/projects/:id', authenticate, updateProject);
router.delete('/projects/:id', authenticate, deleteProject);

router.post('/experience', authenticate, addExperience);
router.delete('/experience/:id', authenticate, deleteExperience);

router.post('/achievements', authenticate, addAchievement);
router.delete('/achievements/:id', authenticate, deleteAchievement);

router.get('/:userId', authenticate, getProfile);

export default router;
