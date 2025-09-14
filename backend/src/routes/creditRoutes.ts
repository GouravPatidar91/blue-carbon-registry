import { Router } from 'express';
import { CreditController } from '../controllers/CreditController';

const router = Router();
const creditController = new CreditController();

// GET /api/credits - Get all available credits
router.get('/', creditController.getAllCredits);

// GET /api/credits/:id - Get credit by ID
router.get('/:id', creditController.getCreditById);

// POST /api/credits/mint - Mint new credits
router.post('/mint', creditController.mintCredits);

// POST /api/credits/retire - Retire credits
router.post('/retire', creditController.retireCredits);

// GET /api/credits/project/:projectId - Get credits for specific project
router.get('/project/:projectId', creditController.getCreditsByProject);

export default router;
