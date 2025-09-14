import React, { useState, useEffect } from 'react';
import { CreditListing, estimatePurchaseCost, validatePurchase, formatPrice, getEcosystemIcon } from '../services/marketplaceService';

interface PurchaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (amount: number, maxPrice: number) => void;
  listing: CreditListing | null;
  isPurchasing: boolean;
  userBalance?: number; // ETH balance
}

const PurchaseModal: React.FC<PurchaseModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  listing,
  isPurchasing,
  userBalance = 0
}) => {
  const [amount, setAmount] = useState(1);
  const [maxPricePerCredit, setMaxPricePerCredit] = useState(0);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  useEffect(() => {
    if (listing) {
      setMaxPricePerCredit(listing.pricePerCredit * 1.05); // 5% slippage tolerance
    }
  }, [listing]);

  const handleClose = () => {
    setAmount(1);
    setAgreedToTerms(false);
    onClose();
  };

  const handleConfirm = () => {
    if (!listing || !agreedToTerms) return;
    
    const validation = validatePurchase(listing, amount, maxPricePerCredit);
    if (!validation.isValid) {
      alert(validation.error);
      return;
    }
    
    onConfirm(amount, maxPricePerCredit);
  };

  if (!isOpen || !listing) return null;

  const costEstimate = estimatePurchaseCost(listing, amount);
  const validation = validatePurchase(listing, amount, maxPricePerCredit);
  const hasEnoughBalance = userBalance >= costEstimate.totalCost;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-lg w-full">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-semibold text-gray-900">
              💰 Purchase Carbon Credits
            </h3>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={isPurchasing}
            >
              <span className="text-xl">×</span>
            </button>
          </div>

          {/* Credit Details */}
          <div className="bg-blue-50 rounded-lg p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-medium text-blue-900">
                {getEcosystemIcon(listing.projectType || '')} {listing.projectName}
              </h4>
              <span className="text-sm text-blue-700">
                Token ID: {listing.tokenId}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-4 text-sm text-blue-800">
              <div>
                <p><strong>Project Type:</strong> {listing.projectType}</p>
                <p><strong>Location:</strong> {listing.location}</p>
              </div>
              <div>
                <p><strong>Vintage:</strong> {listing.vintage}</p>
                <p><strong>Available:</strong> {listing.availableAmount.toLocaleString()} tCO₂e</p>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-blue-200">
              <p className="text-sm text-blue-800">
                <strong>Current Price:</strong> {formatPrice(listing.pricePerCredit)} per tCO₂e
              </p>
            </div>
          </div>

          {/* Purchase Configuration */}
          <div className="space-y-4 mb-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Amount to Purchase (tCO₂e) *
              </label>
              <input
                type="number"
                value={amount}
                onChange={(e) => setAmount(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                max={listing.availableAmount}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                disabled={isPurchasing}
              />
              <p className="text-xs text-gray-500 mt-1">
                Maximum available: {listing.availableAmount.toLocaleString()} credits
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Maximum Price per Credit (USD)
              </label>
              <input
                type="number"
                value={maxPricePerCredit}
                onChange={(e) => setMaxPricePerCredit(Math.max(0, parseFloat(e.target.value) || 0))}
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                disabled={isPurchasing}
              />
              <p className="text-xs text-gray-500 mt-1">
                Protects against price changes during transaction
              </p>
            </div>
          </div>

          {/* Cost Breakdown */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h4 className="font-medium text-gray-900 mb-3">Cost Breakdown</h4>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span>Credits ({amount.toLocaleString()} × {formatPrice(listing.pricePerCredit)}):</span>
                <span className="font-medium">{formatPrice(costEstimate.creditCost)}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Estimated Gas Fee:</span>
                <span>{costEstimate.gasFee.toFixed(4)} ETH</span>
              </div>
              <div className="border-t border-gray-200 pt-2 flex justify-between font-medium">
                <span>Total Cost:</span>
                <span className="text-lg">{formatPrice(costEstimate.totalCost)}</span>
              </div>
            </div>
            
            {!hasEnoughBalance && (
              <div className="mt-3 p-3 bg-red-50 border border-red-200 rounded">
                <p className="text-sm text-red-700">
                  ⚠️ Insufficient balance. You need {formatPrice(costEstimate.totalCost - userBalance)} more.
                </p>
              </div>
            )}
          </div>

          {/* Validation Errors */}
          {!validation.isValid && (
            <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4">
              <p className="text-sm text-red-700">
                ❌ {validation.error}
              </p>
            </div>
          )}

          {/* Terms Agreement */}
          <div className="mb-6">
            <label className="flex items-start space-x-3">
              <input
                type="checkbox"
                checked={agreedToTerms}
                onChange={(e) => setAgreedToTerms(e.target.checked)}
                className="mt-1 h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                disabled={isPurchasing}
              />
              <span className="text-sm text-gray-700">
                I understand that these are carbon credits representing verified carbon sequestration. 
                I agree to the purchase terms and conditions, including that these credits will be 
                transferred to my wallet upon successful payment.
              </span>
            </label>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3">
            <button
              onClick={handleClose}
              disabled={isPurchasing}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 rounded-md font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={
                isPurchasing || 
                !agreedToTerms || 
                !validation.isValid || 
                !hasEnoughBalance
              }
              className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 disabled:bg-gray-400 text-white rounded-md font-medium transition-colors"
            >
              {isPurchasing 
                ? '🔄 Processing...' 
                : `💳 Buy ${amount} Credits`
              }
            </button>
          </div>

          {/* Demo Notice */}
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-xs text-blue-700 text-center">
              📝 <strong>Demo Mode:</strong> This is a demonstration purchase. No real credits will be transferred or payment processed.
            </p>
          </div>
          
          {/* Environmental Impact */}
          <div className="mt-3 p-3 bg-green-50 rounded-lg">
            <p className="text-sm text-green-700 text-center">
              🌍 Your purchase would offset <strong>{amount} tCO₂e</strong> and support blue carbon ecosystem restoration!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PurchaseModal;
