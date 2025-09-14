import { ethers } from 'ethers';
import { CarbonCredit, getUserBalance } from './creditService';
import { emitCreditPurchased, emitCreditsListed, emitCreditsUnlisted } from './notificationService';

export interface CreditListing {
  tokenId: number;
  seller: string;
  pricePerCredit: number; // In ETH
  availableAmount: number;
  totalAmount: number;
  projectId: number;
  projectName?: string;
  projectType?: string;
  location?: string;
  vintage: number;
  isActive: boolean;
  listingId?: string;
  listedAt?: number;
}

export interface PurchaseRequest {
  tokenId: number;
  seller: string;
  amount: number;
  totalPrice: bigint; // In wei (bigint for ethers.parseEther result)
  maxPricePerCredit?: number; // Optional for backward compatibility
  buyer?: string; // Optional for backward compatibility
}

export interface MarketplaceStats {
  totalActiveListings: number;
  totalCreditsListed: number;
  averagePrice: number;
  totalTradingVolume: number;
  totalTransactions: number;
  feePercentage: number;
}

export interface UserListing {
  tokenId: number;
  amount: number;
  pricePerCredit: number;
  isActive: boolean;
  projectName?: string;
}

// ==================== MARKETPLACE LISTING FUNCTIONS ====================

// Helper function to safely get signer address
const getSignerAddress = async (contract: ethers.Contract): Promise<string> => {
  try {
    if (contract.runner && 'getAddress' in contract.runner) {
      return await (contract.runner as any).getAddress();
    }
    return 'unknown';
  } catch (error) {
    console.warn('Could not get signer address:', error);
    return 'unknown';
  }
};

// List credits for sale on the marketplace
export const listCreditsForSale = async (
  contract: ethers.Contract,
  tokenId: number,
  amount: number,
  pricePerCreditInEth: number
): Promise<string> => {
  try {
    console.log(`📋 Listing ${amount} credits (Token ID: ${tokenId}) for ${pricePerCreditInEth} ETH each...`);
    
    const priceInWei = ethers.parseEther(pricePerCreditInEth.toString());
    
    const tx = await contract.listCreditsForSale(tokenId, amount, priceInWei);
    console.log('⏳ Listing transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Credits listed successfully!', receipt.hash);
    
    // Emit event for real-time updates
    const sellerAddress = await getSignerAddress(contract);
    
    emitCreditsListed({
      tokenId,
      amount,
      pricePerCredit: pricePerCreditInEth,
      seller: sellerAddress,
      txHash: tx.hash
    });
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error listing credits:', error);
    throw error;
  }
};

// Update price of existing listing
export const updateListingPrice = async (
  contract: ethers.Contract,
  tokenId: number,
  newPricePerCreditInEth: number
): Promise<string> => {
  try {
    console.log(`💰 Updating price for Token ID: ${tokenId} to ${newPricePerCreditInEth} ETH...`);
    
    const priceInWei = ethers.parseEther(newPricePerCreditInEth.toString());
    
    const tx = await contract.updateListingPrice(tokenId, priceInWei);
    console.log('⏳ Price update transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Price updated successfully!', receipt.hash);
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error updating listing price:', error);
    throw error;
  }
};

// Remove credits from marketplace
export const unlistCredits = async (
  contract: ethers.Contract,
  tokenId: number
): Promise<string> => {
  try {
    console.log(`🗑️ Unlisting credits for Token ID: ${tokenId}...`);
    
    const tx = await contract.unlistCredits(tokenId);
    console.log('⏳ Unlisting transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Credits unlisted successfully!', receipt.hash);
    
    // Emit event for real-time updates
    const sellerAddress = await getSignerAddress(contract);
    
    emitCreditsUnlisted({
      tokenId,
      seller: sellerAddress,
      txHash: tx.hash
    });
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error unlisting credits:', error);
    throw error;
  }
};

// ==================== MARKETPLACE PURCHASE FUNCTIONS ====================

// Purchase credits from marketplace
export const purchaseCredits = async (
  contract: ethers.Contract,
  purchase: PurchaseRequest
): Promise<string> => {
  try {
    console.log('💰 Processing credit purchase:', purchase);
    
    // Validate that the listing exists and is active
    const listing = await contract.marketplaceListings(purchase.tokenId, purchase.seller);
    
    if (!listing.isActive) {
      throw new Error('Listing is not active');
    }
    
    if (purchase.amount > Number(listing.amount)) {
      throw new Error(`Insufficient credits available. Requested: ${purchase.amount}, Available: ${listing.amount}`);
    }
    
    console.log(`🌱 Purchasing ${purchase.amount} credits from ${purchase.seller}...`);
    
    // Call the smart contract purchase function with ETH payment
    const tx = await contract.purchaseCredits(
      purchase.tokenId,
      purchase.seller,
      purchase.amount,
      { value: purchase.totalPrice }
    );
    
    console.log('⏳ Purchase transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Credits purchased successfully!', receipt.hash);
    
    // Emit purchase event for real-time updates
    const buyerAddress = await getSignerAddress(contract);
    
    emitCreditPurchased({
      tokenId: purchase.tokenId,
      amount: purchase.amount,
      buyer: buyerAddress,
      seller: purchase.seller,
      totalPrice: ethers.formatEther(purchase.totalPrice),
      txHash: tx.hash
    });
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error processing purchase:', error);
    throw error;
  }
};

// Transfer credits directly (for advanced users)
export const transferCredits = async (
  contract: ethers.Contract,
  from: string,
  to: string,
  tokenId: number,
  amount: number
): Promise<string> => {
  try {
    console.log(`📤 Transferring ${amount} credits (Token ID: ${tokenId}) from ${from} to ${to}...`);
    
    // Use ERC1155 safeTransferFrom
    const tx = await contract.safeTransferFrom(from, to, tokenId, amount, '0x');
    console.log('⏳ Transfer transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Credits transferred successfully!', receipt.hash);
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error transferring credits:', error);
    throw error;
  }
};

// ==================== MARKETPLACE VIEW FUNCTIONS ====================

// Get all marketplace listings
export const getMarketplaceListings = async (
  contract: ethers.Contract
): Promise<CreditListing[]> => {
  try {
    console.log('📋 Fetching marketplace listings...');
    
    const listings: CreditListing[] = [];
    
    // Get all available tokens with listings
    const [tokenIds, availableAmounts, lowestPrices] = await contract.getAvailableTokens();
    
    for (let i = 0; i < tokenIds.length; i++) {
      const tokenId = Number(tokenIds[i]);
      const availableAmount = Number(availableAmounts[i]);
      
      if (availableAmount > 0) {
        try {
          // Get credit and project info
          const [credit, project] = await Promise.all([
            contract.getCarbonCredit(tokenId),
            contract.getProject(await contract.getCarbonCredit(tokenId).then((c: any) => c.projectId))
          ]);
          
          // Get all sellers for this token
          const [sellers, amounts, prices] = await contract.getTokenListings(tokenId);
          
          for (let j = 0; j < sellers.length; j++) {
            const listing: CreditListing = {
              tokenId,
              seller: sellers[j],
              pricePerCredit: Number(ethers.formatEther(prices[j])),
              availableAmount: Number(amounts[j]),
              totalAmount: Number(credit.totalSupply),
              projectId: Number(credit.projectId),
              projectName: project.name,
              projectType: project.ecosystemType,
              location: project.location,
              vintage: Number(credit.vintage),
              isActive: true,
              listingId: `${tokenId}-${sellers[j]}`,
              listedAt: Date.now() // This would come from contract events in production
            };
            
            listings.push(listing);
          }
        } catch (error) {
          console.error(`Error loading credit ${tokenId}:`, error);
        }
      }
    }
    
    return listings.sort((a, b) => a.pricePerCredit - b.pricePerCredit); // Sort by price
  } catch (error) {
    console.error('Error fetching marketplace listings:', error);
    return [];
  }
};

// Get user's active listings
export const getUserListings = async (
  contract: ethers.Contract,
  userAddress: string
): Promise<UserListing[]> => {
  try {
    console.log(`📋 Fetching listings for user: ${userAddress}...`);
    
    const [tokenIds, amounts, prices] = await contract.getUserListings(userAddress);
    
    const userListings: UserListing[] = [];
    
    for (let i = 0; i < tokenIds.length; i++) {
      try {
        const credit = await contract.getCarbonCredit(tokenIds[i]);
        const project = await contract.getProject(credit.projectId);
        
        const listing: UserListing = {
          tokenId: Number(tokenIds[i]),
          amount: Number(amounts[i]),
          pricePerCredit: Number(ethers.formatEther(prices[i])),
          isActive: true,
          projectName: project.name
        };
        
        userListings.push(listing);
      } catch (error) {
        console.error(`Error loading user listing for token ${tokenIds[i]}:`, error);
      }
    }
    
    return userListings;
  } catch (error) {
    console.error('Error fetching user listings:', error);
    return [];
  }
};

// Get marketplace statistics
export const getMarketplaceStats = async (
  contract: ethers.Contract
): Promise<MarketplaceStats> => {
  try {
    console.log('📊 Fetching marketplace statistics...');
    
    const [totalVolume, totalTransactions, feePercentage] = await contract.getGlobalMarketplaceStats();
    const [tokenIds, availableAmounts, lowestPrices] = await contract.getAvailableTokens();
    
    const totalActiveListings = tokenIds.length;
    const totalCreditsListed = availableAmounts.reduce((sum: number, amount: any) => sum + Number(amount), 0);
    
    let averagePrice = 0;
    if (lowestPrices.length > 0) {
      const totalPrice = lowestPrices.reduce((sum: number, price: any) => sum + Number(ethers.formatEther(price)), 0);
      averagePrice = totalPrice / lowestPrices.length;
    }
    
    return {
      totalActiveListings,
      totalCreditsListed,
      averagePrice: Math.round(averagePrice * 10000) / 10000, // 4 decimal places for ETH
      totalTradingVolume: Number(ethers.formatEther(totalVolume)),
      totalTransactions: Number(totalTransactions),
      feePercentage: Number(feePercentage) / 100 // Convert basis points to percentage
    };
  } catch (error) {
    console.error('Error fetching marketplace stats:', error);
    return {
      totalActiveListings: 0,
      totalCreditsListed: 0,
      averagePrice: 0,
      totalTradingVolume: 0,
      totalTransactions: 0,
      feePercentage: 0
    };
  }
};

// ==================== UTILITY FUNCTIONS ====================

// Calculate purchase cost including marketplace fees
export const calculatePurchaseCost = (
  pricePerCredit: number, // In ETH
  amount: number,
  feePercentage: number = 2.5
): {
  creditCost: number;
  marketplaceFee: number;
  totalCost: number;
  totalCostWei: bigint;
} => {
  const creditCost = pricePerCredit * amount;
  const marketplaceFee = creditCost * (feePercentage / 100);
  const totalCost = creditCost + marketplaceFee;
  
  return {
    creditCost,
    marketplaceFee,
    totalCost,
    totalCostWei: ethers.parseEther(totalCost.toString())
  };
};

// Validate purchase parameters
export const validatePurchase = (
  listing: CreditListing,
  amount: number,
  maxTotalCost?: number // In ETH
): { isValid: boolean; error?: string } => {
  if (!listing.isActive) {
    return { isValid: false, error: 'This listing is no longer active' };
  }
  
  if (amount <= 0) {
    return { isValid: false, error: 'Purchase amount must be greater than 0' };
  }
  
  if (amount > listing.availableAmount) {
    return { isValid: false, error: `Only ${listing.availableAmount} credits available` };
  }
  
  if (maxTotalCost) {
    const totalCost = listing.pricePerCredit * amount;
    if (totalCost > maxTotalCost) {
      return { isValid: false, error: `Total cost ${totalCost.toFixed(4)} ETH exceeds your maximum of ${maxTotalCost.toFixed(4)} ETH` };
    }
  }
  
  return { isValid: true };
};

// Validate listing parameters
export const validateListing = (
  userBalance: number,
  amount: number,
  pricePerCredit: number
): { isValid: boolean; error?: string } => {
  if (amount <= 0) {
    return { isValid: false, error: 'Listing amount must be greater than 0' };
  }
  
  if (amount > userBalance) {
    return { isValid: false, error: `You only have ${userBalance} credits available` };
  }
  
  if (pricePerCredit <= 0) {
    return { isValid: false, error: 'Price per credit must be greater than 0' };
  }
  
  if (pricePerCredit > 1) { // Reasonable upper limit for carbon credits in ETH
    return { isValid: false, error: 'Price per credit seems too high (max 1 ETH per credit)' };
  }
  
  return { isValid: true };
};

// Format ETH price for display
export const formatEthPrice = (priceInEth: number): string => {
  return `${priceInEth.toFixed(6)} ETH`;
};

// Format USD equivalent (mock - would need real exchange rate)
export const formatUsdPrice = (priceInEth: number, ethToUsd: number = 2000): string => {
  const usdPrice = priceInEth * ethToUsd;
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(usdPrice);
};

// Legacy function name for backward compatibility
export const formatPrice = (price: number): string => {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2
  }).format(price);
};

// Estimate purchase cost (legacy function for backward compatibility)
export const estimatePurchaseCost = (
  listing: CreditListing,
  amount: number,
  includeGasFees: boolean = true
): {
  creditCost: number;
  gasFee: number;
  totalCost: number;
} => {
  const creditCost = listing.pricePerCredit * amount;
  const gasFee = includeGasFees ? 0.005 : 0; // Estimated gas fee in ETH
  
  return {
    creditCost,
    gasFee,
    totalCost: creditCost + gasFee
  };
};

// Get ecosystem icon
export const getEcosystemIcon = (ecosystemType: string): string => {
  switch (ecosystemType.toLowerCase()) {
    case 'mangroves':
      return '🌿';
    case 'seagrass':
      return '🌾';
    case 'salt-marshes':
      return '🏔️';
    case 'mixed':
      return '🌍';
    default:
      return '🌱';
  }
};

// Get vintage color coding
export const getVintageColor = (vintage: number): string => {
  const currentYear = new Date().getFullYear();
  if (vintage === currentYear) return 'bg-green-100 text-green-800';
  if (vintage === currentYear - 1) return 'bg-blue-100 text-blue-800';
  return 'bg-gray-100 text-gray-800';
};

// Get status color for listings
export const getListingStatusColor = (isActive: boolean): string => {
  return isActive ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800';
};

// Sort listings by different criteria
export const sortListings = (
  listings: CreditListing[],
  sortBy: 'price' | 'amount' | 'vintage' | 'project'
): CreditListing[] => {
  return [...listings].sort((a, b) => {
    switch (sortBy) {
      case 'price':
        return a.pricePerCredit - b.pricePerCredit;
      case 'amount':
        return b.availableAmount - a.availableAmount;
      case 'vintage':
        return b.vintage - a.vintage;
      case 'project':
        return (a.projectName || '').localeCompare(b.projectName || '');
      default:
        return 0;
    }
  });
};

// Filter listings by criteria
export const filterListings = (
  listings: CreditListing[],
  filters: {
    ecosystemType?: string;
    maxPrice?: number;
    minAmount?: number;
    vintage?: number;
  }
): CreditListing[] => {
  return listings.filter(listing => {
    if (filters.ecosystemType && listing.projectType?.toLowerCase() !== filters.ecosystemType.toLowerCase()) {
      return false;
    }
    if (filters.maxPrice && listing.pricePerCredit > filters.maxPrice) {
      return false;
    }
    if (filters.minAmount && listing.availableAmount < filters.minAmount) {
      return false;
    }
    if (filters.vintage && listing.vintage !== filters.vintage) {
      return false;
    }
    return true;
  });
};
