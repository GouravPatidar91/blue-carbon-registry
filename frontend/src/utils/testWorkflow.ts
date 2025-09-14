/**
 * End-to-End Testing Utility for Carbon Credit Buy-Retire Workflow
 * 
 * This utility provides comprehensive testing functions to validate
 * the complete carbon credit lifecycle from purchase to retirement.
 */

import { ethers } from 'ethers';
import { getMarketplaceListings, purchaseCredits, CreditListing } from '../services/marketplaceService';
import { getUserCredits, retireCredits } from '../services/creditService';

export interface WorkflowTestResult {
  success: boolean;
  step: string;
  message: string;
  txHash?: string;
  gasUsed?: number;
  error?: string;
}

export interface WorkflowTestConfig {
  purchaseAmount: number;
  retireAmount: number;
  retireReason: string;
  maxPricePerCredit: number;
  account: string;
}

/**
 * Test the complete buy-retire workflow
 */
export async function testBuyRetireWorkflow(
  contract: any,
  provider: any,
  config: WorkflowTestConfig
): Promise<WorkflowTestResult[]> {
  const results: WorkflowTestResult[] = [];
  let purchasedTokenId: number = 0;

  try {
    // Step 1: Load marketplace listings
    results.push({
      success: true,
      step: 'LOAD_MARKETPLACE',
      message: 'Loading marketplace listings...'
    });

    const listings = await getMarketplaceListings(contract);
    
    if (listings.length === 0) {
      results.push({
        success: false,
        step: 'LOAD_MARKETPLACE',
        message: 'No marketplace listings available for testing',
        error: 'Empty marketplace'
      });
      return results;
    }

    const testListing = listings[0]; // Use first available listing
    purchasedTokenId = testListing.tokenId;

    results.push({
      success: true,
      step: 'LOAD_MARKETPLACE',
      message: `Found ${listings.length} listings. Selected Token ID ${testListing.tokenId} for testing`
    });

    // Step 2: Check user's initial ETH balance
    const initialBalance = await provider.getBalance(config.account);
    const ethBalance = parseFloat(ethers.formatEther(initialBalance));

    results.push({
      success: true,
      step: 'CHECK_BALANCE',
      message: `Initial ETH balance: ${ethBalance.toFixed(4)} ETH`
    });

    // Estimate total cost
    const estimatedCost = testListing.pricePerCredit * config.purchaseAmount;
    const estimatedGas = 0.01; // Rough gas estimate

    if (ethBalance < estimatedCost + estimatedGas) {
      results.push({
        success: false,
        step: 'CHECK_BALANCE',
        message: `Insufficient balance for test. Need ~${(estimatedCost + estimatedGas).toFixed(4)} ETH`,
        error: 'Insufficient funds'
      });
      return results;
    }

    // Step 3: Get user's initial credit portfolio
    const initialCredits = await getUserCredits(contract, config.account);
    const initialCreditCount = initialCredits.reduce((sum, credit) => sum + credit.totalSupply, 0);

    results.push({
      success: true,
      step: 'INITIAL_PORTFOLIO',
      message: `Initial portfolio: ${initialCredits.length} credit types, ${initialCreditCount} total credits`
    });

    // Step 4: Purchase credits
    results.push({
      success: true,
      step: 'PURCHASE_START',
      message: `Purchasing ${config.purchaseAmount} credits from Token ID ${testListing.tokenId}...`
    });
    const totalPrice = ethers.parseEther((config.purchaseAmount * testListing.pricePerCredit).toString());
    const purchaseResult = await purchaseCredits(contract, {
      tokenId: testListing.tokenId,
      seller: testListing.seller,
      amount: config.purchaseAmount,
      totalPrice,
      maxPricePerCredit: config.maxPricePerCredit,
      buyer: config.account
    });

    const purchaseTxHash = purchaseResult;

    // Get transaction receipt for gas usage
    const purchaseReceipt = await provider.getTransactionReceipt(purchaseTxHash);
    const purchaseGasUsed = purchaseReceipt ? Number(purchaseReceipt.gasUsed) : 0;

    results.push({
      success: true,
      step: 'PURCHASE_COMPLETE',
      message: `Successfully purchased ${config.purchaseAmount} credits`,
      txHash: purchaseTxHash,
      gasUsed: purchaseGasUsed
    });

    // Step 5: Verify purchase in portfolio
    const postPurchaseCredits = await getUserCredits(contract, config.account);
    const purchasedCredit = postPurchaseCredits.find(c => c.tokenId === testListing.tokenId);

    if (!purchasedCredit || purchasedCredit.totalSupply < config.purchaseAmount) {
      results.push({
        success: false,
        step: 'VERIFY_PURCHASE',
        message: 'Purchase verification failed - credits not found in portfolio',
        error: 'Portfolio verification failed'
      });
      return results;
    }

    results.push({
      success: true,
      step: 'VERIFY_PURCHASE',
      message: `Purchase verified: ${purchasedCredit.totalSupply} credits now owned`
    });

    // Step 6: Retire credits
    if (config.retireAmount > config.purchaseAmount) {
      results.push({
        success: false,
        step: 'RETIRE_VALIDATION',
        message: `Cannot retire ${config.retireAmount} credits - only purchased ${config.purchaseAmount}`,
        error: 'Invalid retire amount'
      });
      return results;
    }

    results.push({
      success: true,
      step: 'RETIRE_START',
      message: `Retiring ${config.retireAmount} credits...`
    });

    const retireResult = await retireCredits(
      contract, 
      testListing.tokenId, 
      config.retireAmount, 
      config.retireReason
    );

    // Get transaction receipt for gas usage
    const retireReceipt = await provider.getTransactionReceipt(retireResult.txHash);
    const retireGasUsed = retireReceipt ? Number(retireReceipt.gasUsed) : 0;

    results.push({
      success: true,
      step: 'RETIRE_COMPLETE',
      message: `Successfully retired ${config.retireAmount} credits`,
      txHash: retireResult.txHash,
      gasUsed: retireGasUsed
    });

    // Step 7: Verify retirement
    const postRetireCredits = await getUserCredits(contract, config.account);
    const retiredCredit = postRetireCredits.find(c => c.tokenId === testListing.tokenId);

    const expectedRemaining = config.purchaseAmount - config.retireAmount;
    const actualRemaining = retiredCredit ? retiredCredit.totalSupply : 0;

    if (actualRemaining !== expectedRemaining) {
      results.push({
        success: false,
        step: 'VERIFY_RETIRE',
        message: `Retirement verification failed. Expected ${expectedRemaining}, got ${actualRemaining}`,
        error: 'Retirement verification failed'
      });
      return results;
    }

    results.push({
      success: true,
      step: 'VERIFY_RETIRE',
      message: `Retirement verified: ${actualRemaining} credits remaining, ${config.retireAmount} retired`
    });

    // Step 8: Final balance check
    const finalBalance = await provider.getBalance(config.account);
    const finalEthBalance = parseFloat(ethers.formatEther(finalBalance));
    const totalGasUsed = purchaseGasUsed + retireGasUsed;

    results.push({
      success: true,
      step: 'FINAL_SUMMARY',
      message: `Workflow completed successfully! Final balance: ${finalEthBalance.toFixed(4)} ETH, Total gas used: ${totalGasUsed.toLocaleString()}`
    });

  } catch (error: any) {
    results.push({
      success: false,
      step: 'ERROR',
      message: 'Workflow failed with error',
      error: error.message
    });
  }

  return results;
}

/**
 * Run a quick marketplace validation test
 */
export async function testMarketplaceIntegrity(contract: any): Promise<WorkflowTestResult[]> {
  const results: WorkflowTestResult[] = [];

  try {
    // Test marketplace loading
    const listings = await getMarketplaceListings(contract);
    
    results.push({
      success: true,
      step: 'MARKETPLACE_LOAD',
      message: `Loaded ${listings.length} marketplace listings`
    });

    // Validate listing data integrity
    for (const listing of listings.slice(0, 3)) { // Test first 3 listings
      const hasRequiredFields = listing.tokenId && 
                               listing.projectName && 
                               listing.availableAmount > 0 && 
                               listing.pricePerCredit > 0;

      if (!hasRequiredFields) {
        results.push({
          success: false,
          step: 'DATA_INTEGRITY',
          message: `Listing ${listing.listingId} missing required fields`,
          error: 'Invalid listing data'
        });
      } else {
        results.push({
          success: true,
          step: 'DATA_INTEGRITY',
          message: `Listing ${listing.listingId} data valid`
        });
      }
    }

  } catch (error: any) {
    results.push({
      success: false,
      step: 'ERROR',
      message: 'Marketplace test failed',
      error: error.message
    });
  }

  return results;
}

/**
 * Format test results for display
 */
export function formatTestResults(results: WorkflowTestResult[]): string {
  let output = '='.repeat(60) + '\n';
  output += 'CARBON CREDIT WORKFLOW TEST RESULTS\n';
  output += '='.repeat(60) + '\n\n';

  results.forEach((result, index) => {
    const status = result.success ? '✅' : '❌';
    output += `${index + 1}. [${result.step}] ${status} ${result.message}\n`;
    
    if (result.txHash) {
      output += `   Transaction: ${result.txHash}\n`;
    }
    
    if (result.gasUsed) {
      output += `   Gas Used: ${result.gasUsed.toLocaleString()}\n`;
    }
    
    if (result.error) {
      output += `   Error: ${result.error}\n`;
    }
    
    output += '\n';
  });

  const successCount = results.filter(r => r.success).length;
  const totalCount = results.length;
  
  output += '='.repeat(60) + '\n';
  output += `SUMMARY: ${successCount}/${totalCount} tests passed\n`;
  output += '='.repeat(60);

  return output;
}

/**
 * Export default test configuration
 */
export const DEFAULT_TEST_CONFIG: Omit<WorkflowTestConfig, 'account'> = {
  purchaseAmount: 5,
  retireAmount: 3,
  retireReason: 'End-to-end workflow test - offsetting test emissions',
  maxPricePerCredit: 50 // Max $50 per credit for testing
};
