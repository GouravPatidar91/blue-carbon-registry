import { Request, Response } from 'express';
import { ethers } from 'ethers';
import dotenv from 'dotenv';

dotenv.config();

// Contract ABI (simplified for marketplace functions)
const CONTRACT_ABI = [
  // View functions
  "function getAvailableTokens() external view returns (uint256[] tokenIds, uint256[] availableAmounts, uint256[] lowestPrices)",
  "function getTokenListings(uint256 tokenId) external view returns (address[] sellers, uint256[] amounts, uint256[] prices)",
  "function getCarbonCredit(uint256 tokenId) external view returns (tuple(uint256 tokenId, uint256 projectId, uint256 vintage, uint256 totalSupply, uint256 totalRetired, string ipfsMetadataHash, bool isActive))",
  "function getProject(uint256 projectId) external view returns (tuple(uint256 id, string name, string ecosystemType, string location, int256 latitude, int256 longitude, uint256 area, string description, string baselineData, address developer, string contactEmail, uint8 status, uint256 createdAt, string ipfsHash))",
  "function getTotalCreditsForSale(uint256 tokenId) external view returns (uint256 totalForSale, uint256 lowestPrice)",
  "function getGlobalMarketplaceStats() external view returns (uint256 totalVolume, uint256 totalTransactions, uint256 feePercentage)",
  "function getUserCreditBalances(address user) external view returns (uint256[] tokenIds, uint256[] balances)",
  "function getUserListings(address user) external view returns (uint256[] tokenIds, uint256[] amounts, uint256[] prices)",
  
  // Transaction functions
  "function purchaseCredits(uint256 tokenId, address seller, uint256 amount) external payable",
  "function listCreditsForSale(uint256 tokenId, uint256 amount, uint256 pricePerCredit) external",
  "function unlistCredits(uint256 tokenId) external",
  "function retireCredits(uint256 tokenId, uint256 amount, string reason) external"
];

interface MarketplaceListing {
  tokenId: number;
  listingId: string;
  projectId: number;
  projectName: string;
  projectType: string;
  location: string;
  vintage: number;
  seller: string;
  availableAmount: number;
  totalAmount: number;
  pricePerCredit: number;
  listedAt: string;
  status: 'active' | 'sold' | 'cancelled';
}

interface MarketplaceStats {
  totalActiveListings: number;
  totalCreditsListed: number;
  totalTradingVolume: number;
  totalTransactions: number;
  averagePrice: number;
  feePercentage: number;
}

export class MarketplaceController {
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

  async getMarketplaceListings(req: Request, res: Response) {
    try {
      const { projectType, minPrice, maxPrice, vintage } = req.query;
      const contract = this.getContract();
      
      // Get available tokens from smart contract
      const [tokenIds, availableAmounts, lowestPrices] = await contract.getAvailableTokens();
      
      const listings: MarketplaceListing[] = [];
      
      // For each available token, get detailed information
      for (let i = 0; i < tokenIds.length; i++) {
        const tokenId = Number(tokenIds[i]);
        const availableAmount = Number(availableAmounts[i]);
        const lowestPrice = Number(ethers.formatEther(lowestPrices[i]));
        
        if (availableAmount === 0) continue;
        
        try {
          // Get carbon credit details
          const creditInfo = await contract.getCarbonCredit(tokenId);
          const projectInfo = await contract.getProject(creditInfo.projectId);
          
          // Get all listings for this token
          const [sellers, amounts, prices] = await contract.getTokenListings(tokenId);
          
          // Create listing entries for each seller
          for (let j = 0; j < sellers.length; j++) {
            const listing: MarketplaceListing = {
              tokenId,
              listingId: `${tokenId}-${sellers[j]}`,
              projectId: Number(creditInfo.projectId),
              projectName: projectInfo.name,
              projectType: projectInfo.ecosystemType,
              location: projectInfo.location,
              vintage: Number(creditInfo.vintage),
              seller: sellers[j],
              availableAmount: Number(amounts[j]),
              totalAmount: Number(creditInfo.totalSupply),
              pricePerCredit: Number(ethers.formatEther(prices[j])),
              listedAt: new Date().toISOString(), // This could be improved by getting actual listing time
              status: 'active'
            };
            
            // Apply filters
            if (projectType && listing.projectType !== projectType) continue;
            if (minPrice && listing.pricePerCredit < parseFloat(minPrice as string)) continue;
            if (maxPrice && listing.pricePerCredit > parseFloat(maxPrice as string)) continue;
            if (vintage && listing.vintage !== parseInt(vintage as string)) continue;
            
            listings.push(listing);
          }
        } catch (error) {
          console.error(`Error fetching details for token ${tokenId}:`, error);
        }
      }
      
      // Sort by price (lowest first)
      listings.sort((a, b) => a.pricePerCredit - b.pricePerCredit);
      
      res.json({
        success: true,
        data: listings,
        total: listings.length
      });
    } catch (error) {
      console.error('Error fetching marketplace listings:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch marketplace listings',
        message: (error as Error).message
      });
    }
  }

  async getMarketplaceStats(req: Request, res: Response) {
    try {
      const contract = this.getContract();
      
      // Get global marketplace stats from contract
      const [totalVolume, totalTransactions, feePercentage] = await contract.getGlobalMarketplaceStats();
      
      // Get available tokens to calculate active listings
      const [tokenIds, availableAmounts] = await contract.getAvailableTokens();
      
      let totalActiveListings = 0;
      let totalCreditsListed = 0;
      let totalPriceSum = 0;
      let priceCount = 0;
      
      for (let i = 0; i < tokenIds.length; i++) {
        const availableAmount = Number(availableAmounts[i]);
        if (availableAmount > 0) {
          totalCreditsListed += availableAmount;
          
          // Get listings for this token to count active listings and calculate average price
          try {
            const [sellers, amounts, prices] = await contract.getTokenListings(Number(tokenIds[i]));
            totalActiveListings += sellers.length;
            
            for (let j = 0; j < prices.length; j++) {
              totalPriceSum += Number(ethers.formatEther(prices[j]));
              priceCount++;
            }
          } catch (error) {
            console.error(`Error fetching listings for token ${tokenIds[i]}:`, error);
          }
        }
      }
      
      const stats: MarketplaceStats = {
        totalActiveListings,
        totalCreditsListed,
        totalTradingVolume: Number(ethers.formatEther(totalVolume)),
        totalTransactions: Number(totalTransactions),
        averagePrice: priceCount > 0 ? totalPriceSum / priceCount : 0,
        feePercentage: Number(feePercentage) / 100 // Convert from basis points
      };
      
      res.json({
        success: true,
        data: stats
      });
    } catch (error) {
      console.error('Error fetching marketplace stats:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch marketplace statistics',
        message: (error as Error).message
      });
    }
  }

  async getUserPortfolio(req: Request, res: Response) {
    try {
      const { address } = req.params;
      
      if (!ethers.isAddress(address)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid wallet address'
        });
      }
      
      const contract = this.getContract();
      
      // Get user's credit balances
      const [tokenIds, balances] = await contract.getUserCreditBalances(address);
      
      const portfolio = [];
      
      for (let i = 0; i < tokenIds.length; i++) {
        const tokenId = Number(tokenIds[i]);
        const balance = Number(balances[i]);
        
        if (balance > 0) {
          try {
            // Get credit and project details
            const creditInfo = await contract.getCarbonCredit(tokenId);
            const projectInfo = await contract.getProject(creditInfo.projectId);
            
            portfolio.push({
              tokenId,
              balance,
              projectId: Number(creditInfo.projectId),
              projectName: projectInfo.name,
              projectType: projectInfo.ecosystemType,
              location: projectInfo.location,
              vintage: Number(creditInfo.vintage),
              totalSupply: Number(creditInfo.totalSupply),
              totalRetired: Number(creditInfo.totalRetired),
              isActive: creditInfo.isActive
            });
          } catch (error) {
            console.error(`Error fetching details for token ${tokenId}:`, error);
          }
        }
      }
      
      res.json({
        success: true,
        data: portfolio,
        total: portfolio.length
      });
    } catch (error) {
      console.error('Error fetching user portfolio:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user portfolio',
        message: (error as Error).message
      });
    }
  }

  async getUserListings(req: Request, res: Response) {
    try {
      const { address } = req.params;
      
      if (!ethers.isAddress(address)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid wallet address'
        });
      }
      
      const contract = this.getContract();
      
      // Get user's active listings
      const [tokenIds, amounts, prices] = await contract.getUserListings(address);
      
      const listings = [];
      
      for (let i = 0; i < tokenIds.length; i++) {
        const tokenId = Number(tokenIds[i]);
        const amount = Number(amounts[i]);
        const price = Number(ethers.formatEther(prices[i]));
        
        try {
          // Get credit and project details
          const creditInfo = await contract.getCarbonCredit(tokenId);
          const projectInfo = await contract.getProject(creditInfo.projectId);
          
          listings.push({
            tokenId,
            amount,
            pricePerCredit: price,
            projectId: Number(creditInfo.projectId),
            projectName: projectInfo.name,
            projectType: projectInfo.ecosystemType,
            location: projectInfo.location,
            vintage: Number(creditInfo.vintage)
          });
        } catch (error) {
          console.error(`Error fetching details for token ${tokenId}:`, error);
        }
      }
      
      res.json({
        success: true,
        data: listings,
        total: listings.length
      });
    } catch (error) {
      console.error('Error fetching user listings:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch user listings',
        message: (error as Error).message
      });
    }
  }

  async getProjectCredits(req: Request, res: Response) {
    try {
      const { projectId } = req.params;
      const contract = this.getContract();
      
      // Get all available tokens and filter by project
      const [tokenIds, availableAmounts, lowestPrices] = await contract.getAvailableTokens();
      
      const projectCredits = [];
      
      for (let i = 0; i < tokenIds.length; i++) {
        const tokenId = Number(tokenIds[i]);
        
        try {
          const creditInfo = await contract.getCarbonCredit(tokenId);
          
          if (Number(creditInfo.projectId) === parseInt(projectId)) {
            const [totalForSale, lowestPrice] = await contract.getTotalCreditsForSale(tokenId);
            
            projectCredits.push({
              tokenId,
              projectId: Number(creditInfo.projectId),
              vintage: Number(creditInfo.vintage),
              totalSupply: Number(creditInfo.totalSupply),
              totalRetired: Number(creditInfo.totalRetired),
              totalForSale: Number(totalForSale),
              lowestPrice: Number(ethers.formatEther(lowestPrice)),
              isActive: creditInfo.isActive
            });
          }
        } catch (error) {
          console.error(`Error fetching details for token ${tokenId}:`, error);
        }
      }
      
      res.json({
        success: true,
        data: projectCredits,
        total: projectCredits.length
      });
    } catch (error) {
      console.error('Error fetching project credits:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch project credits',
        message: (error as Error).message
      });
    }
  }

  async getVerifiedProjects(req: Request, res: Response) {
    try {
      const contract = this.getContract();
      
      // Get all available tokens to find projects with credits
      const [tokenIds] = await contract.getAvailableTokens();
      
      const projectIds = new Set<number>();
      const projects = [];
      
      // Collect unique project IDs that have credits
      for (const tokenId of tokenIds) {
        try {
          const creditInfo = await contract.getCarbonCredit(Number(tokenId));
          projectIds.add(Number(creditInfo.projectId));
        } catch (error) {
          console.error(`Error fetching credit info for token ${tokenId}:`, error);
        }
      }
      
      // Get project details for each project with credits
      for (const projectId of projectIds) {
        try {
          const projectInfo = await contract.getProject(projectId);
          
          // Only include verified/active projects (status 1 = Verified, 2 = Active)
          if (Number(projectInfo.status) === 1 || Number(projectInfo.status) === 2) {
            // Get total credits available for this project
            let totalCreditsAvailable = 0;
            let lowestPrice = Infinity;
            let vintages: number[] = [];
            
            for (const tokenId of tokenIds) {
              try {
                const creditInfo = await contract.getCarbonCredit(Number(tokenId));
                if (Number(creditInfo.projectId) === projectId) {
                  const [totalForSale, tokenLowestPrice] = await contract.getTotalCreditsForSale(Number(tokenId));
                  totalCreditsAvailable += Number(totalForSale);
                  
                  if (Number(totalForSale) > 0) {
                    const price = Number(ethers.formatEther(tokenLowestPrice));
                    if (price > 0 && price < lowestPrice) {
                      lowestPrice = price;
                    }
                    vintages.push(Number(creditInfo.vintage));
                  }
                }
              } catch (error) {
                console.error(`Error processing token ${tokenId} for project ${projectId}:`, error);
              }
            }
            
            if (totalCreditsAvailable > 0) {
              projects.push({
                id: projectId,
                name: projectInfo.name,
                ecosystemType: projectInfo.ecosystemType,
                location: projectInfo.location,
                latitude: Number(projectInfo.latitude) / 1e6, // Convert from stored integer
                longitude: Number(projectInfo.longitude) / 1e6, // Convert from stored integer
                area: Number(projectInfo.area) / 1e2, // Convert from stored integer
                description: projectInfo.description,
                developer: projectInfo.developer,
                status: Number(projectInfo.status),
                createdAt: new Date(Number(projectInfo.createdAt) * 1000).toISOString(),
                totalCreditsAvailable,
                lowestPrice: lowestPrice === Infinity ? 0 : lowestPrice,
                vintages: [...new Set(vintages)].sort() // Unique vintages, sorted
              });
            }
          }
        } catch (error) {
          console.error(`Error fetching project ${projectId}:`, error);
        }
      }
      
      // Sort projects by lowest price
      projects.sort((a, b) => a.lowestPrice - b.lowestPrice);
      
      res.json({
        success: true,
        data: projects,
        total: projects.length
      });
    } catch (error) {
      console.error('Error fetching verified projects:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch verified projects',
        message: (error as Error).message
      });
    }
  }
}