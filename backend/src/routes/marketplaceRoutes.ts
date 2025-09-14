import { Router } from 'express';
import { MarketplaceController } from '../controllers/MarketplaceController';

const router = Router();
const marketplaceController = new MarketplaceController();

// Marketplace listings and stats
router.get('/listings', (req, res) => marketplaceController.getMarketplaceListings(req, res));
router.get('/stats', (req, res) => marketplaceController.getMarketplaceStats(req, res));

// User-specific endpoints
router.get('/portfolio/:address', (req, res) => marketplaceController.getUserPortfolio(req, res));
router.get('/user-listings/:address', (req, res) => marketplaceController.getUserListings(req, res));

// Project-specific endpoints
router.get('/projects/verified', (req, res) => marketplaceController.getVerifiedProjects(req, res));
router.get('/projects/:projectId/credits', (req, res) => marketplaceController.getProjectCredits(req, res));

export default router;