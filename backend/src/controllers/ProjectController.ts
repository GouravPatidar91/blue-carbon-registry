import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

// Contract ABI for project functions
const CONTRACT_ABI = [
  // View functions
  "function getProject(uint256 projectId) external view returns (tuple(uint256 id, string name, string ecosystemType, string location, int256 latitude, int256 longitude, uint256 area, string description, string baselineData, address developer, string contactEmail, uint8 status, uint256 createdAt, string ipfsHash))",
  "function getAllProjects(uint256 offset, uint256 limit) external view returns (uint256[] projectIds, uint8[] statuses)",
  "function getProjectsByDeveloper(address developer, uint256 offset, uint256 limit) external view returns (uint256[])",
  "function getTotalCreditsForProject(uint256 projectId) external view returns (uint256 total, uint256 retired)",
  "function getMarketplaceProjects() external view returns (uint256[] projectIds, uint256[] totalCreditsAvailable, uint256[] lowestPrices)",
  "function verifiers(address) external view returns (bool)",
  "function nextProjectId() external view returns (uint256)",
  
  // Transaction functions
  "function registerProject(string name, string ecosystemType, string location, int256 latitude, int256 longitude, uint256 area, string description, string baselineData, string contactEmail, string ipfsHash) external returns (uint256)",
  "function verifyProject(uint256 projectId) external",
  "function rejectProject(uint256 projectId, string reason) external",
  "function updateProjectStatus(uint256 projectId, uint8 status) external",
  "function mintCredits(uint256 projectId, uint256 amount, uint256 vintage, address recipient, string ipfsMetadataHash) external returns (uint256)",
  
  // Events
  "event ProjectRegistered(uint256 indexed projectId, string name, string ecosystemType, address developer)",
  "event ProjectVerified(uint256 indexed projectId, address verifier)",
  "event ProjectStatusChanged(uint256 indexed projectId, uint8 status, string reason)"
];

interface Project {
  id: number; // Now using blockchain project ID
  name: string;
  ecosystemType: 'mangroves' | 'seagrass' | 'salt-marshes' | 'mixed';
  location: string;
  latitude: number;
  longitude: number;
  area: number; // in hectares
  description: string;
  baselineData: string;
  developer: string; // Ethereum address
  contactEmail: string;
  status: 'pending' | 'verified' | 'active' | 'suspended' | 'completed' | 'rejected';
  createdAt: string;
  ipfsHash?: string;
  transactionHash?: string;
  blockNumber?: number;
  totalCreditsAvailable?: number; // For marketplace
  lowestPrice?: number; // For marketplace
  vintages?: number[]; // For marketplace
}

interface ProjectStats {
  totalCreditsIssued: number;
  totalCreditsRetired: number;
  totalCreditsAvailable: number;
  lowestPrice: number;
  vintages: number[];
}

// Status mapping from smart contract enum to string
const STATUS_MAP = ['pending', 'verified', 'active', 'suspended', 'completed', 'rejected'];

// Helper function to convert smart contract status number to string
function statusToString(statusNumber: number): 'pending' | 'verified' | 'active' | 'suspended' | 'completed' | 'rejected' {
  const status = STATUS_MAP[statusNumber];
  if (status === 'pending' || status === 'verified' || status === 'active' || status === 'suspended' || status === 'completed' || status === 'rejected') {
    return status;
  }
  return 'pending'; // Default fallback
}

export class ProjectController {
  private getContract() {
    if (!process.env.POLYGON_RPC_URL || !process.env.CONTRACT_ADDRESS) {
      throw new Error('Missing blockchain configuration');
    }

    const provider = new ethers.JsonRpcProvider(process.env.POLYGON_RPC_URL);
    return new ethers.Contract(process.env.CONTRACT_ADDRESS, CONTRACT_ABI, provider);
  }

  private getContractWithSigner() {
    if (!process.env.POLYGON_RPC_URL || !process.env.CONTRACT_ADDRESS || !process.env.PRIVATE_KEY) {
      throw new Error('Missing blockchain configuration');
    }

    const provider = new ethers.JsonRpcProvider(process.env.POLYGON_RPC_URL);
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    return new ethers.Contract(process.env.CONTRACT_ADDRESS, CONTRACT_ABI, wallet);
  }

  private async formatProjectFromContract(contractProject: any): Promise<Project> {
    return {
      id: Number(contractProject.id),
      name: contractProject.name,
      ecosystemType: contractProject.ecosystemType,
      location: contractProject.location,
      latitude: Number(contractProject.latitude) / 1e6, // Convert from stored integer
      longitude: Number(contractProject.longitude) / 1e6, // Convert from stored integer
      area: Number(contractProject.area) / 1e2, // Convert from stored integer
      description: contractProject.description,
      baselineData: contractProject.baselineData,
      developer: contractProject.developer,
      contactEmail: contractProject.contactEmail,
      status: statusToString(Number(contractProject.status)),
      createdAt: new Date(Number(contractProject.createdAt) * 1000).toISOString(),
      ipfsHash: contractProject.ipfsHash || undefined
    };
  }
  async getAllProjects(req: Request, res: Response) {
    try {
      const { status, ecosystemType, offset = '0', limit = '50' } = req.query;
      const contract = this.getContract();
      
      // Get projects from blockchain
      let projectIds, statuses;
      try {
        [projectIds, statuses] = await contract.getAllProjects(parseInt(offset as string), parseInt(limit as string));
      } catch (contractError) {
        // Handle case where no projects exist yet
        console.log('No projects found or contract call failed:', contractError);
        return res.json({
          success: true,
          data: [],
          total: 0
        });
      }
      
      const projects: Project[] = [];
      
      for (let i = 0; i < projectIds.length; i++) {
        try {
          const projectId = Number(projectIds[i]);
          if (projectId === 0) continue; // Skip empty slots
          
          const contractProject = await contract.getProject(projectId);
          const project = await this.formatProjectFromContract(contractProject);
          
          // Apply filters
          if (status && project.status !== status) continue;
          if (ecosystemType && project.ecosystemType !== ecosystemType) continue;
          
          projects.push(project);
        } catch (error) {
          console.error(`Error fetching project ${projectIds[i]}:`, error);
        }
      }
      
      res.json({
        success: true,
        data: projects,
        total: projects.length
      });
    } catch (error) {
      console.error('Error retrieving projects:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve projects',
        message: (error as Error).message
      });
    }
  }

  async getProjectById(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const projectId = parseInt(id);
      
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid project ID'
        });
      }
      
      const contract = this.getContract();
      
      try {
        const contractProject = await contract.getProject(projectId);
        
        // Check if project exists (id will be 0 if not found)
        if (Number(contractProject.id) === 0) {
          return res.status(404).json({
            success: false,
            error: 'Project not found'
          });
        }
        
        const project = await this.formatProjectFromContract(contractProject);
        
        res.json({
          success: true,
          data: project
        });
      } catch (contractError) {
        // Handle contract revert or project not found
        return res.status(404).json({
          success: false,
          error: 'Project not found'
        });
      }
    } catch (error) {
      console.error('Error retrieving project:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve project',
        message: (error as Error).message
      });
    }
  }

  async createProject(req: Request, res: Response) {
    try {
      const {
        name,
        ecosystemType,
        location,
        latitude,
        longitude,
        area,
        description,
        baselineData,
        contactEmail,
        ipfsHash = '',
        developerAddress
      } = req.body;

      // Validation
      if (!name || !ecosystemType || !location || !contactEmail || !developerAddress) {
        return res.status(400).json({
          success: false,
          error: 'Missing required fields: name, ecosystemType, location, contactEmail, developerAddress'
        });
      }

      if (!ethers.isAddress(developerAddress)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid developer address'
        });
      }

      // Convert coordinates to blockchain format (multiply by 1e6 for precision)
      const latitudeInt = Math.round(parseFloat(latitude) * 1e6);
      const longitudeInt = Math.round(parseFloat(longitude) * 1e6);
      const areaInt = Math.round(parseFloat(area) * 1e2); // Convert to cm² precision

      const contract = this.getContractWithSigner();

      // Register project on blockchain
      const tx = await contract.registerProject(
        name,
        ecosystemType,
        location,
        latitudeInt,
        longitudeInt,
        areaInt,
        description || '',
        baselineData || '',
        contactEmail,
        ipfsHash
      );

      // Wait for transaction to be mined
      const receipt = await tx.wait();
      
      // Get the project ID from the event
      let projectId;
      for (const log of receipt.logs) {
        try {
          const parsedLog = contract.interface.parseLog(log);
          if (parsedLog?.name === 'ProjectRegistered') {
            projectId = Number(parsedLog.args.projectId);
            break;
          }
        } catch (e) {
          // Log might not be from our contract
          continue;
        }
      }

      if (!projectId) {
        throw new Error('Failed to get project ID from transaction');
      }

      // Fetch the created project from blockchain
      const contractProject = await contract.getProject(projectId);
      const project = await this.formatProjectFromContract(contractProject);
      
      // Add transaction details
      project.transactionHash = tx.hash;
      project.blockNumber = receipt.blockNumber;

      res.status(201).json({
        success: true,
        data: project,
        message: 'Project created and deployed to blockchain successfully',
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber
      });
    } catch (error) {
      console.error('Error creating project:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to create project',
        message: (error as Error).message
      });
    }
  }

  async verifyProject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { verifierAddress } = req.body;
      
      const projectId = parseInt(id);
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid project ID'
        });
      }

      if (!ethers.isAddress(verifierAddress)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid verifier address'
        });
      }

      const contract = this.getContractWithSigner();

      // Check if address is authorized verifier
      const isVerifier = await contract.verifiers(verifierAddress);
      if (!isVerifier) {
        return res.status(403).json({
          success: false,
          error: 'Address is not an authorized verifier'
        });
      }

      // Verify the project
      const tx = await contract.verifyProject(projectId);
      const receipt = await tx.wait();

      // Fetch updated project
      const contractProject = await contract.getProject(projectId);
      const project = await this.formatProjectFromContract(contractProject);

      res.json({
        success: true,
        data: project,
        message: 'Project verified successfully',
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber
      });
    } catch (error) {
      console.error('Error verifying project:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to verify project',
        message: (error as Error).message
      });
    }
  }

  async rejectProject(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const { verifierAddress, reason } = req.body;
      
      const projectId = parseInt(id);
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid project ID'
        });
      }

      if (!ethers.isAddress(verifierAddress)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid verifier address'
        });
      }

      const contract = this.getContractWithSigner();

      // Check if address is authorized verifier
      const isVerifier = await contract.verifiers(verifierAddress);
      if (!isVerifier) {
        return res.status(403).json({
          success: false,
          error: 'Address is not an authorized verifier'
        });
      }

      // Reject the project
      const tx = await contract.rejectProject(projectId, reason || 'No reason provided');
      const receipt = await tx.wait();

      // Fetch updated project
      const contractProject = await contract.getProject(projectId);
      const project = await this.formatProjectFromContract(contractProject);

      res.json({
        success: true,
        data: project,
        message: 'Project rejected successfully',
        transactionHash: tx.hash,
        blockNumber: receipt.blockNumber
      });
    } catch (error) {
      console.error('Error rejecting project:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to reject project',
        message: (error as Error).message
      });
    }
  }

  // Debug endpoint to test blockchain connection
  async testBlockchainConnection(req: Request, res: Response) {
    try {
      const contract = this.getContract();
      
      // Test basic contract call
      const nextProjectId = await contract.nextProjectId();
      const version = await contract.VERSION();
      
      res.json({
        success: true,
        data: {
          contractAddress: process.env.CONTRACT_ADDRESS,
          rpcUrl: process.env.POLYGON_RPC_URL,
          nextProjectId: Number(nextProjectId),
          version: version,
          timestamp: new Date().toISOString()
        }
      });
    } catch (error) {
      console.error('Blockchain connection test failed:', error);
      res.status(500).json({
        success: false,
        error: 'Blockchain connection failed',
        message: (error as Error).message,
        contractAddress: process.env.CONTRACT_ADDRESS,
        rpcUrl: process.env.POLYGON_RPC_URL
      });
    }
  }

  async getMarketplaceProjects(req: Request, res: Response) {
    try {
      const contract = this.getContract();
      let projectIds, totalCreditsAvailable, lowestPrices;
      
      try {
        [projectIds, totalCreditsAvailable, lowestPrices] = await contract.getMarketplaceProjects();
      } catch (contractError) {
        // Handle case where no marketplace projects exist yet
        console.log('No marketplace projects found:', contractError);
        return res.json({
          success: true,
          data: [],
          total: 0
        });
      }
      
      const projects = [];
      
      for (let i = 0; i < projectIds.length; i++) {
        try {
          const projectId = Number(projectIds[i]);
          const contractProject = await contract.getProject(projectId);
          const project = await this.formatProjectFromContract(contractProject);
          
          project.totalCreditsAvailable = Number(totalCreditsAvailable[i]);
          project.lowestPrice = Number(ethers.formatEther(lowestPrices[i]));
          
          projects.push(project);
        } catch (error) {
          console.error(`Error fetching marketplace project ${projectIds[i]}:`, error);
        }
      }
      
      res.json({
        success: true,
        data: projects,
        total: projects.length
      });
    } catch (error) {
      console.error('Error fetching marketplace projects:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch marketplace projects',
        message: (error as Error).message
      });
    }
  }

  async updateProject(req: Request, res: Response) {
    try {
      // For blockchain-based projects, updates are handled via specific methods
      // like verifyProject, rejectProject, etc.
      res.status(400).json({
        success: false,
        error: 'Direct project updates not supported. Use specific endpoints like /verify or /reject.',
        message: 'Project data is stored on blockchain and can only be updated through specific verification workflows'
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        error: 'Failed to update project',
        message: (error as Error).message
      });
    }
  }

  async getProjectStats(req: Request, res: Response) {
    try {
      const { id } = req.params;
      const projectId = parseInt(id);
      
      if (isNaN(projectId) || projectId <= 0) {
        return res.status(400).json({
          success: false,
          error: 'Invalid project ID'
        });
      }
      
      const contract = this.getContract();
      
      try {
        // Get project details
        const contractProject = await contract.getProject(projectId);
        
        if (Number(contractProject.id) === 0) {
          return res.status(404).json({
            success: false,
            error: 'Project not found'
          });
        }
        
        // Get credit statistics from blockchain
        const [totalCredits, totalRetired] = await contract.getTotalCreditsForProject(projectId);
        
        const project = await this.formatProjectFromContract(contractProject);
        
        const stats = {
          totalCreditsIssued: Number(totalCredits),
          totalCreditsRetired: Number(totalRetired),
          totalCreditsActive: Number(totalCredits) - Number(totalRetired),
          carbonSequestered: Number(totalCredits), // 1 credit = 1 ton CO2
          projectArea: project.area,
          ecosystemType: project.ecosystemType,
          projectStatus: project.status,
          registrationDate: project.createdAt
        };
        
        res.json({
          success: true,
          data: stats
        });
      } catch (contractError) {
        return res.status(404).json({
          success: false,
          error: 'Project not found'
        });
      }
    } catch (error) {
      console.error('Error retrieving project statistics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to retrieve project statistics',
        message: (error as Error).message
      });
    }
  }
}
