import { Router } from 'express';
import { MRVController } from '../controllers/MRVController';

const router = Router();
const mrvController = new MRVController();

// GET /api/mrv/satellite/:projectId - Get satellite data for project
router.get('/satellite/:projectId', mrvController.getSatelliteData);

// GET /api/mrv/biomass/:projectId - Get biomass measurements
router.get('/biomass/:projectId', mrvController.getBiomassData);

// GET /api/mrv/carbon-stock/:projectId - Get carbon stock data
router.get('/carbon-stock/:projectId', mrvController.getCarbonStockData);

// POST /api/mrv/verify/:projectId - Verify MRV data for credit issuance
router.post('/verify/:projectId', mrvController.verifyMRVData);

export default router;
