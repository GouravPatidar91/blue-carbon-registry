import { Router } from 'express';
import multer from 'multer';
import { IPFSController } from '../controllers/IPFSController';

const router = Router();
const ipfsController = new IPFSController();

// Configure multer for file uploads
const storage = multer.memoryStorage();
const upload = multer({ 
  storage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// POST /api/ipfs/upload - Upload file to IPFS
router.post('/upload', upload.single('file'), ipfsController.uploadFile);

// POST /api/ipfs/upload-json - Upload JSON data to IPFS
router.post('/upload-json', ipfsController.uploadJSON);

// GET /api/ipfs/:hash - Get file from IPFS by hash
router.get('/:hash', ipfsController.getFile);

// POST /api/ipfs/pin/:hash - Pin file to IPFS node
router.post('/pin/:hash', ipfsController.pinFile);

export default router;
