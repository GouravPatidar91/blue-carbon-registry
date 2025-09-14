import { Router } from 'express';
import { ProjectController } from '../controllers/ProjectController';

const router = Router();
const projectController = new ProjectController();

// GET /api/projects - Get all projects
router.get('/', projectController.getAllProjects);

// GET /api/projects/debug/blockchain - Test blockchain connection
router.get('/debug/blockchain', projectController.testBlockchainConnection);

// GET /api/projects/marketplace/available - Get marketplace projects (must be before /:id)
router.get('/marketplace/available', projectController.getMarketplaceProjects);

// GET /api/projects/:id - Get project by ID
router.get('/:id', projectController.getProjectById);

// POST /api/projects - Create new project
router.post('/', projectController.createProject);

// PUT /api/projects/:id - Update project
router.put('/:id', projectController.updateProject);

// GET /api/projects/:id/stats - Get project statistics
router.get('/:id/stats', projectController.getProjectStats);

// POST /api/projects/:id/verify - Verify project (for verifiers)
router.post('/:id/verify', projectController.verifyProject);

// POST /api/projects/:id/reject - Reject project (for verifiers)
router.post('/:id/reject', projectController.rejectProject);

export default router;
