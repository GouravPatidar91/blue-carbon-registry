import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';

interface CarbonCredit {
  id: string;
  projectId: string;
  projectName: string;
  projectType: 'mangroves' | 'seagrass' | 'salt-marshes' | 'mixed';
  creditsIssued: number;
  creditsAvailable: number;
  creditsRetired: number;
  pricePerCredit: number;
  vintage: string; // Year of sequestration
  location: string;
  verificationStatus: 'Verified' | 'Pending' | 'Retired';
  issuanceDate: string;
  expiryDate?: string;
  ipfsMetadataHash?: string;
}

// Mock data for demonstration
const credits: CarbonCredit[] = [
  {
    id: '1',
    projectId: '1',
    projectName: 'Mangrove Restoration - Philippines',
    projectType: 'mangroves',
    creditsIssued: 1250,
    creditsAvailable: 1250,
    creditsRetired: 0,
    pricePerCredit: 15.50,
    vintage: '2024',
    location: 'Palawan, Philippines',
    verificationStatus: 'Verified',
    issuanceDate: '2024-03-01T00:00:00Z'
  },
  {
    id: '2',
    projectId: '2',
    projectName: 'Seagrass Conservation - Australia',
    projectType: 'seagrass',
    creditsIssued: 890,
    creditsAvailable: 890,
    creditsRetired: 0,
    pricePerCredit: 18.00,
    vintage: '2024',
    location: 'Great Barrier Reef, Australia',
    verificationStatus: 'Verified',
    issuanceDate: '2024-04-15T00:00:00Z'
  }
];

export class CreditController {
  async getAllCredits(req: Request, res: Response) {
    try {
      const { status, projectType, minPrice, maxPrice } = req.query;
      
      let filteredCredits = [...credits];
      
      if (status) {
        filteredCredits = filteredCredits.filter(c => c.verificationStatus === status);
      }
      
      if (projectType) {
        filteredCredits = filteredCredits.filter(c => c.projectType === projectType);
      }
      
      if (minPrice) {
        filteredCredits = filteredCredits.filter(c => c.pricePerCredit >= parseFloat(minPrice as string));
      }
      
      if (maxPrice) {
        filteredCredits = filteredCredits.filter(c => c.pricePerCredit <= parseFloat(maxPrice as string));
      }
      
      res.json({
        success: true,
        data: filteredCredits,
        total: filteredCredits.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve credits',
        message: (error as Error).message
      });
    }
  }

  async getCreditById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const credit = credits.find(c => c.id === id);
      
      if (!credit) {
        return res.status(404).json({
          success: false,
          error: 'Credit not found'
        });
      }
      
      res.json({
        success: true,
        data: credit
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve credit',
        message: (error as Error).message
      });
    }
  }

  async getCreditsByProject(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const projectCredits = credits.filter(c => c.projectId === projectId);
      
      res.json({
        success: true,
        data: projectCredits,
        total: projectCredits.length
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve project credits',
        message: (error as Error).message
      });
    }
  }

  async mintCredits(req: Request, res: Response) {
    try {
      const {
        projectId,
        projectName,
        projectType,
        creditsToMint,
        pricePerCredit,
        vintage,
        location,
        mrvDataHash
      } = req.body;

      // Validation
      if (!projectId || !creditsToMint || creditsToMint <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid minting parameters'
        });
      }

      const newCredit: CarbonCredit = {
        id: uuidv4(),
        projectId,
        projectName,
        projectType,
        creditsIssued: parseInt(creditsToMint),
        creditsAvailable: parseInt(creditsToMint),
        creditsRetired: 0,
        pricePerCredit: parseFloat(pricePerCredit) || 15.0,
        vintage: vintage || new Date().getFullYear().toString(),
        location,
        verificationStatus: 'Verified',
        issuanceDate: new Date().toISOString(),
        ipfsMetadataHash: mrvDataHash
      };

      credits.push(newCredit);

      res.status(201).json({
        success: true,
        data: newCredit,
        message: `Successfully minted ${creditsToMint} carbon credits`
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to mint credits',
        message: (error as Error).message
      });
    }
  }

  async retireCredits(req: Request, res: Response) {
    try {
      const { creditId, amount, retiredBy, retirementReason } = req.body;

      // Validation
      if (!creditId || !amount || amount <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid retirement parameters'
        });
      }

      const creditIndex = credits.findIndex(c => c.id === creditId);
      
      if (creditIndex === -1) {
        return res.status(404).json({
          success: false,
          error: 'Credit not found'
        });
      }

      const credit = credits[creditIndex];

      if (credit.creditsAvailable < amount) {
        return res.status(400).json({
          success: false,
          error: 'Insufficient credits available for retirement'
        });
      }

      // Update credit balances
      credits[creditIndex] = {
        ...credit,
        creditsAvailable: credit.creditsAvailable - amount,
        creditsRetired: credit.creditsRetired + amount
      };

      // Generate retirement certificate (mock)
      const retirementCertificate = {
        id: uuidv4(),
        creditId,
        projectName: credit.projectName,
        amount,
        retiredBy: retiredBy || 'Anonymous',
        retirementReason: retirementReason || 'Carbon offset',
        retirementDate: new Date().toISOString(),
        certificateHash: `cert_${uuidv4().slice(0, 8)}`
      };

      res.json({
        success: true,
        data: {
          updatedCredit: credits[creditIndex],
          retirementCertificate
        },
        message: `Successfully retired ${amount} carbon credits`
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to retire credits',
        message: (error as Error).message
      });
    }
  }
}
