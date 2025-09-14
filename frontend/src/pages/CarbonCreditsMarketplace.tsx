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

const CarbonCreditsMarketplace: React.FC = () => {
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
  
  // Listen for credit minting events to refresh marketplace in real-time
  useEffect(() => {
    const handleCreditsMinted = (event: any) => {
      const { projectId, projectName, amount, vintage, txHash } = event.detail;
      
      // Show notification
      setActionStatus('success');
      setActionMessage(
        `✨ New credits available! ${amount} credits from "${projectName}" ` +
        `(vintage ${vintage}) are now available for purchase in the marketplace.`
      );
      
      // Refresh marketplace data
      refreshAllData();
      
      // Auto-clear notification after 10 seconds
      setTimeout(() => {
        setActionStatus(null);
        setActionMessage('');
      }, 10000);
    };
    
    window.addEventListener('creditsMinted', handleCreditsMinted);
    
    return () => {
      window.removeEventListener('creditsMinted', handleCreditsMinted);
    };
  }, []);
  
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

  if (!isConnected) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-6xl mb-4">🌊</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Carbon Credits Marketplace
          </h1>
          <p className="text-gray-600 mb-6">
            Connect your wallet to buy, sell, and retire verified blue carbon credits.
          </p>
          <button
            onClick={connect}
            className="bg-blue-carbon-600 hover:bg-blue-carbon-700 px-6 py-3 rounded-md text-white font-medium"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-green-600 text-white rounded-lg p-8">
        <h1 className="text-4xl font-bold mb-2">
          🌊 Carbon Credits Marketplace
        </h1>
        <p className="text-xl opacity-90">
          Buy, manage, and retire verified blue carbon credits from ecosystem restoration projects
        </p>
        <div className="mt-4 text-sm opacity-75">
          Your Balance: {userBalance.toFixed(4)} ETH
        </div>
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

      {/* Tab Navigation */}
      <div className="bg-white rounded-lg shadow-md">
        <div className="border-b border-gray-200">
          <nav className="flex space-x-8 px-6">
            {[
              { id: 'marketplace', label: '🏪 Marketplace', count: marketStats.totalActiveListings },
              { id: 'portfolio', label: '💼 My Portfolio', count: userCredits.length },
              { id: 'retire', label: '🔥 Retire Credits', count: null }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`py-4 px-2 border-b-2 font-medium text-sm ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.label}
                {tab.count !== null && (
                  <span className="ml-2 bg-gray-100 text-gray-600 py-0.5 px-2 rounded-full text-xs">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {/* Marketplace Stats */}
          {activeTab === 'marketplace' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-blue-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-blue-900">
                    {marketStats.totalActiveListings}
                  </div>
                  <div className="text-sm text-blue-700">Active Listings</div>
                </div>
                <div className="bg-green-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-green-900">
                    {marketStats.totalCreditsListed.toLocaleString()}
                  </div>
                  <div className="text-sm text-green-700">Credits Listed</div>
                </div>
                <div className="bg-purple-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-purple-900">
                    {formatPrice(marketStats.averagePrice)}
                  </div>
                  <div className="text-sm text-purple-700">Average Price</div>
                </div>
                <div className="bg-orange-50 p-4 rounded-lg">
                  <div className="text-2xl font-bold text-orange-900">
                    {formatPrice(marketStats.totalTradingVolume)}
                  </div>
                  <div className="text-sm text-orange-700">Total Value</div>
                </div>
              </div>

              {/* Marketplace Listings */}
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h2 className="text-2xl font-bold text-gray-900">Available Credits</h2>
                  <button
                    onClick={refreshAllData}
                    disabled={isLoading}
                    className="bg-blue-100 hover:bg-blue-200 px-4 py-2 rounded-md text-blue-800 text-sm"
                  >
                    🔄 Refresh
                  </button>
                </div>

                {isLoading ? (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-4">🔄</div>
                    <p className="text-gray-600">Loading marketplace...</p>
                  </div>
                ) : marketplaceListings.length === 0 ? (
                  <div className="text-center py-8">
                    <div className="text-4xl mb-4">🏪</div>
                    <p className="text-gray-600">No credits available for purchase</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {marketplaceListings.map((listing) => (
                      <div key={listing.listingId} className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow">
                        <div className="flex items-center justify-between mb-4">
                          <h3 className="font-semibold text-gray-900">
                            {getEcosystemIcon(listing.projectType || '')} {listing.projectName}
                          </h3>
                          <span className={`px-2 py-1 text-xs rounded-full ${getVintageColor(listing.vintage)}`}>
                            {listing.vintage}
                          </span>
                        </div>
                        
                        <div className="space-y-2 text-sm text-gray-600 mb-4">
                          <p><strong>Type:</strong> {listing.projectType}</p>
                          <p><strong>Location:</strong> {listing.location}</p>
                          <p><strong>Available:</strong> {listing.availableAmount.toLocaleString()} tCO₂e</p>
                          <p><strong>Total:</strong> {listing.totalAmount.toLocaleString()} tCO₂e</p>
                        </div>
                        
                        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                          <div>
                            <div className="text-2xl font-bold text-green-600">
                              {formatPrice(listing.pricePerCredit)}
                            </div>
                            <div className="text-sm text-gray-500">per tCO₂e</div>
                          </div>
                          <button
                            onClick={() => handlePurchaseRequest(listing)}
                            className="bg-green-600 hover:bg-green-700 px-4 py-2 rounded-md text-white font-medium"
                          >
                            💰 Buy Credits
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Portfolio */}
          {activeTab === 'portfolio' && (
            <div className="space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">Your Carbon Credit Portfolio</h2>
              
              {userCredits.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">💼</div>
                  <p className="text-gray-600">You don't own any carbon credits yet</p>
                  <button
                    onClick={() => setActiveTab('marketplace')}
                    className="mt-4 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md text-white font-medium"
                  >
                    Visit Marketplace
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {userCredits.map((credit) => (
                    <div key={credit.tokenId} className="bg-white border border-gray-200 rounded-lg p-6">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-semibold text-gray-900">
                          Token ID: {credit.tokenId}
                        </h3>
                        <span className={`px-2 py-1 text-xs rounded-full ${getVintageColor(credit.vintage)}`}>
                          {credit.vintage}
                        </span>
                      </div>
                      
                      <div className="space-y-2 text-sm text-gray-600 mb-4">
                        <p><strong>Project:</strong> {credit.projectId}</p>
                        <p><strong>Your Balance:</strong> {credit.totalSupply.toLocaleString()} tCO₂e</p>
                        <p><strong>Total Retired:</strong> {credit.totalRetired.toLocaleString()} tCO₂e</p>
                      </div>
                      
                      <button
                        onClick={() => {
                          setActiveTab('retire');
                          setSelectedCredit(credit.tokenId);
                        }}
                        className="w-full bg-red-600 hover:bg-red-700 px-4 py-2 rounded-md text-white font-medium"
                      >
                        🔥 Retire Credits
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Retirement */}
          {activeTab === 'retire' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <h2 className="text-2xl font-bold text-gray-900">Retire Carbon Credits</h2>
              
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <span className="text-yellow-500">⚠️</span>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Important: Credit Retirement
                    </h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>Retiring credits permanently removes them from circulation. This action cannot be undone and represents your claim to the environmental benefit.</p>
                    </div>
                  </div>
                </div>
              </div>
              
              {userCredits.length === 0 ? (
                <div className="text-center py-8">
                  <div className="text-4xl mb-4">💼</div>
                  <p className="text-gray-600">You need to own credits before you can retire them</p>
                  <button
                    onClick={() => setActiveTab('marketplace')}
                    className="mt-4 bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-md text-white font-medium"
                  >
                    Buy Credits
                  </button>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Select Credits to Retire
                      </label>
                      <select
                        value={selectedCredit}
                        onChange={(e) => setSelectedCredit(parseInt(e.target.value) || 0)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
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
                        className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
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
                      rows={4}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                      placeholder="e.g., Offsetting company emissions for Q4 2024, Personal carbon footprint offset, etc."
                    />
                  </div>

                  {selectedCredit && retireAmount > 0 && retireReason.trim() && (
                    <div className="bg-red-50 border border-red-200 rounded-md p-4">
                      <h3 className="text-sm font-medium text-red-800 mb-2">
                        Retirement Summary
                      </h3>
                      <div className="text-sm text-red-700">
                        <p>Token ID: {selectedCredit}</p>
                        <p>Amount: {retireAmount.toLocaleString()} tCO₂e</p>
                        <p>Reason: {retireReason}</p>
                        <p className="mt-2 font-medium text-red-800">
                          ⚠️ These credits will be permanently burned and cannot be recovered.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="flex justify-end">
                    <button
                      onClick={handleRetireCredits}
                      disabled={isRetiring || !selectedCredit || retireAmount <= 0 || !retireReason.trim()}
                      className="bg-red-600 hover:bg-red-700 disabled:bg-gray-400 px-6 py-3 rounded-md text-white font-medium"
                    >
                      {isRetiring ? '🔄 Retiring Credits...' : '🔥 Retire Credits'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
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

export default CarbonCreditsMarketplace;
