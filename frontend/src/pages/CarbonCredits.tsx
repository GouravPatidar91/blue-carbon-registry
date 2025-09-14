import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { useWeb3 } from '../context/Web3Context';
import { 
  getUserCredits, 
  retireCredits,
  CarbonCredit as Credit 
} from '../services/creditService';
import { 
  getMarketplaceListings,
  getMarketplaceStats,
  purchaseCredits,
  CreditListing,
  MarketplaceStats,
  formatPrice,
  getEcosystemIcon,
  getVintageColor
} from '../services/marketplaceService';
import PurchaseModal from '../components/PurchaseModal';

interface EnhancedCredit extends Credit {
  projectName?: string;
  projectLocation?: string;
  pricePerCredit?: number;
  userBalance?: number;
}

const CarbonCredits: React.FC = () => {
  const { contract, isConnected, account, connect, provider } = useWeb3();
  
  // Marketplace state
  const [marketplaceListings, setMarketplaceListings] = useState<CreditListing[]>([]);
  const [marketStats, setMarketStats] = useState<MarketplaceStats>({ 
    totalActiveListings: 0, 
    totalCreditsListed: 0, 
    averagePrice: 0, 
    totalTradingVolume: 0,
    totalTransactions: 0,
    feePercentage: 0
  });
  
  // User portfolio state
  const [userCredits, setUserCredits] = useState<EnhancedCredit[]>([]);
  const [userBalance, setUserBalance] = useState<number>(0); // ETH balance
  
  // Purchase state
  const [purchaseModal, setPurchaseModal] = useState<{
    isOpen: boolean;
    listing: CreditListing | null;
  }>({ isOpen: false, listing: null });
  const [isPurchasing, setIsPurchasing] = useState(false);
  
  // Retirement state
  const [retireAmount, setRetireAmount] = useState<number>(0);
  const [selectedCredit, setSelectedCredit] = useState<number>(0);
  const [retireReason, setRetireReason] = useState<string>('');
  const [isRetiring, setIsRetiring] = useState(false);
  
  // UI state
  const [isLoading, setIsLoading] = useState(false);
  const [actionStatus, setActionStatus] = useState<'success' | 'error' | null>(null);
  const [actionMessage, setActionMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'marketplace' | 'portfolio' | 'retire'>('marketplace');

  const loadMarketplaceData = async () => {
    if (!contract) return;
    
    setIsLoading(true);
    try {
      // Load marketplace listings
      const listings = await getMarketplaceListings(contract);
      setMarketplaceListings(listings);
      
      // Calculate marketplace stats
      if (contract) {
        const stats = await getMarketplaceStats(contract);
        setMarketStats(stats);
      }
      
    } catch (error) {
      console.error('Error loading marketplace data:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const loadUserPortfolio = async () => {
    if (!contract || !account || !provider) return;
    
    try {
      // Load user's credit portfolio
      const userCreditList = await getUserCredits(contract, account);
      setUserCredits(userCreditList as EnhancedCredit[]);
      
      // Get user's ETH balance
      const balance = await provider.getBalance(account);
      setUserBalance(parseFloat(ethers.formatEther(balance)));
      
    } catch (error) {
      console.error('Error loading user portfolio:', error);
    }
  };
  
  const refreshAllData = async () => {
    await Promise.all([
      loadMarketplaceData(),
      loadUserPortfolio()
    ]);
  };
  
  useEffect(() => {
    refreshAllData();
  }, [contract, account]);
  
  // Purchase handlers
  const handlePurchaseRequest = (listing: CreditListing) => {
    setPurchaseModal({ isOpen: true, listing });
  };
  
  const handlePurchaseConfirm = async (amount: number, maxPrice: number) => {
    if (!contract || !account || !purchaseModal.listing) return;
    
    setIsPurchasing(true);
    setActionStatus(null);
    
    try {
      const totalPrice = ethers.parseEther((amount * purchaseModal.listing.pricePerCredit).toString());
      const txHash = await purchaseCredits(contract, {
        tokenId: purchaseModal.listing.tokenId,
        seller: purchaseModal.listing.seller,
        amount,
        totalPrice,
        maxPricePerCredit: maxPrice,
        buyer: account
      });
      
      setActionStatus('success');
      setActionMessage(`Successfully purchased ${amount} carbon credits! Transaction: ${txHash}`);
      
      // Close modal and refresh data
      setPurchaseModal({ isOpen: false, listing: null });
      await refreshAllData();
      
    } catch (error: any) {
      setActionStatus('error');
      setActionMessage(`Failed to purchase credits: ${error.message}`);
    } finally {
      setIsPurchasing(false);
    }
  };
  
  const handlePurchaseCancel = () => {
    setPurchaseModal({ isOpen: false, listing: null });
  };

  const handleRetireCredits = async () => {
    if (!selectedCredit || retireAmount <= 0 || !retireReason.trim()) {
      alert('Please select a credit, enter a valid amount, and provide a reason');
      return;
    }
    
    if (!contract || !account) {
      await connect();
      return;
    }

    const credit = userCredits.find(c => c.tokenId === selectedCredit);
    if (!credit) {
      alert('Credit not found in your wallet');
      return;
    }

    if (retireAmount > (credit.totalSupply || 0)) {
      alert('Insufficient balance. You can only retire credits you own.');
      return;
    }

    setIsRetiring(true);
    setActionStatus(null);
    
    try {
      console.log('Retiring credits:', { 
        tokenId: selectedCredit, 
        amount: retireAmount, 
        reason: retireReason 
      });
      
      const result = await retireCredits(contract, selectedCredit, retireAmount, retireReason);
      
      console.log('Credits retired successfully:', result);
      setActionStatus('success');
      setActionMessage(`Successfully retired ${retireAmount} carbon credits! These credits are now permanently removed from circulation.`);
      
      // Reset form
      setRetireAmount(0);
      setSelectedCredit(0);
      setRetireReason('');
      
      // Reload data to show updated balances
      await refreshAllData();
      
    } catch (error: any) {
      console.error('Error retiring credits:', error);
      setActionStatus('error');
      setActionMessage(`Failed to retire credits: ${error.message}`);
    } finally {
      setIsRetiring(false);
    }
  };

  const getStatusColor = (isActive: boolean) => {
    return isActive
      ? 'bg-green-100 text-green-800'
      : 'bg-gray-100 text-gray-800';
  };
  
  const getStatusText = (isActive: boolean) => {
    return isActive ? 'Active' : 'Inactive';
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-white rounded-lg shadow-md p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Carbon Credits Marketplace
        </h1>
        <p className="text-gray-600">
          Browse, purchase, and retire verified blue carbon credits from projects worldwide.
          Each credit represents one metric ton of CO₂ equivalent sequestered.
        </p>
        {!isConnected && (
          <div className="mt-4 p-4 bg-yellow-50 border border-yellow-200 rounded-md">
            <p className="text-yellow-800">
              ⚠️ Connect your wallet to view your credits and retire them.
            </p>
          </div>
        )}
        {isLoading && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-md">
            <p className="text-blue-800">
              🔄 Loading credits from blockchain...
            </p>
          </div>
        )}
      </div>
      
      {/* Action Status */}
      {actionStatus === 'success' && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <div className="text-green-600 text-xl">✅</div>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-green-800">Success!</h3>
              <div className="mt-2 text-sm text-green-700">
                <p>{actionMessage}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {actionStatus === 'error' && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <div className="text-red-600 text-xl">❌</div>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{actionMessage}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Credits Table */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Available Carbon Credits
        </h2>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Vintage
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Available
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Price (USD)
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {marketplaceListings.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-8 text-center text-gray-500">
                    {isLoading ? 'Loading credits...' : 'No active credits available'}
                  </td>
                </tr>
              ) : (
                marketplaceListings.map((listing) => (
                  <tr key={listing.listingId} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {listing.projectName}
                      </div>
                      <div className="text-xs text-gray-500">
                        Token ID: {listing.tokenId}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                        {listing.projectType || 'Blue Carbon'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {listing.location}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {listing.vintage}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      <div>{listing.availableAmount.toLocaleString()} tCO₂e</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {formatPrice(listing.pricePerCredit)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(listing.isActive !== false)}`}>
                        {getStatusText(listing.isActive !== false)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex space-x-2">
                        <button 
                          onClick={() => handlePurchaseRequest(listing)}
                          className="text-blue-carbon-600 hover:text-blue-carbon-900 font-medium"
                        >
                          Buy Credits
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Credit Retirement Section */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Retire Carbon Credits
        </h2>
        
        {!isConnected ? (
          <div className="p-6 bg-yellow-50 border border-yellow-200 rounded-md text-center">
            <p className="text-yellow-800 mb-4">
              ⚠️ You must connect your wallet to retire credits
            </p>
            <button
              onClick={connect}
              className="bg-ocean-500 hover:bg-ocean-600 px-4 py-2 rounded-md text-white font-medium"
            >
              Connect Wallet
            </button>
          </div>
        ) : userCredits.length === 0 ? (
          <div className="p-6 bg-gray-50 border border-gray-200 rounded-md text-center">
            <p className="text-gray-600">
              💼 You don't own any carbon credits to retire.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Your Credits
                </label>
                <select
                  value={selectedCredit}
                  onChange={(e) => setSelectedCredit(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                >
                  <option value={0}>Choose credits to retire...</option>
                  {userCredits.map((credit) => (
                    <option key={credit.tokenId} value={credit.tokenId}>
                      Token {credit.tokenId} - {credit.totalSupply.toLocaleString()} available
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount to Retire (tCO₂e)
                </label>
                <input
                  type="number"
                  value={retireAmount}
                  onChange={(e) => setRetireAmount(parseInt(e.target.value) || 0)}
                  min="1"
                  max={userCredits.find(c => c.tokenId === selectedCredit)?.totalSupply || 0}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                  placeholder="Enter amount"
                />
              </div>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Retirement *
              </label>
              <textarea
                value={retireReason}
                onChange={(e) => setRetireReason(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                placeholder="e.g., Offsetting company emissions for Q4 2024, Personal carbon footprint offset, etc."
              />
            </div>

            <div className="flex justify-end">
              <button
                onClick={handleRetireCredits}
                disabled={isRetiring || !selectedCredit || retireAmount <= 0 || !retireReason.trim()}
                className={`px-6 py-3 rounded-md text-white font-medium ${
                  isRetiring || !selectedCredit || retireAmount <= 0 || !retireReason.trim()
                    ? 'bg-gray-400 cursor-not-allowed'
                    : 'bg-red-600 hover:bg-red-700 focus:ring-2 focus:ring-red-500'
                } transition-colors`}
              >
                {isRetiring ? 'Retiring Credits...' : 'Retire Credits'}
              </button>
            </div>
          </div>
        )}

        {selectedCredit && retireAmount > 0 && retireReason.trim() && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-md">
            <h3 className="text-sm font-medium text-red-800 mb-2">
              Retirement Summary
            </h3>
            <div className="text-sm text-red-700">
              <p>Token ID: {selectedCredit}</p>
              <p>Amount: {retireAmount} tCO₂e</p>
              <p>Reason: {retireReason}</p>
              <p className="mt-2 font-medium text-red-800">
                ⚠️ Once retired, these credits will be permanently burned and cannot be recovered.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Information Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            What are Blue Carbon Credits?
          </h3>
          <div className="space-y-3 text-gray-600">
            <p>
              Blue carbon credits represent verified carbon sequestration from coastal 
              and marine ecosystems including:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Mangrove forests</li>
              <li>Seagrass beds</li>
              <li>Salt marshes</li>
            </ul>
            <p>
              These ecosystems store carbon at rates 3-5 times higher than terrestrial 
              forests and provide additional co-benefits like coastal protection and 
              biodiversity habitat.
            </p>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow-md p-6">
          <h3 className="text-xl font-semibold text-gray-900 mb-4">
            Credit Retirement
          </h3>
          <div className="space-y-3 text-gray-600">
            <p>
              Retiring carbon credits permanently removes them from circulation, 
              representing a genuine climate impact. When you retire credits:
            </p>
            <ul className="list-disc list-inside space-y-1">
              <li>Credits are burned/destroyed on the blockchain</li>
              <li>A retirement certificate is issued</li>
              <li>The carbon offset is claimed against your emissions</li>
              <li>Credits cannot be resold or transferred</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Purchase Modal */}
      <PurchaseModal
        isOpen={purchaseModal.isOpen}
        onClose={handlePurchaseCancel}
        onConfirm={handlePurchaseConfirm}
        listing={purchaseModal.listing}
        isPurchasing={isPurchasing}
        userBalance={userBalance}
      />
    </div>
  );
};

export default CarbonCredits;
