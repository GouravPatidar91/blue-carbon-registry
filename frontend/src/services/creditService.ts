import { ethers } from 'ethers';
import { emitCreditRetired } from './notificationService';

export interface CarbonCredit {
  tokenId: number;
  projectId: number;
  vintage: number;
  totalSupply: number;
  totalRetired: number;
  ipfsMetadataHash: string;
  isActive: boolean;
  projectName?: string;
  projectType?: string;
  location?: string;
}

export interface RetirementCertificate {
  tokenId: number;
  amount: number;
  retiree: string;
  reason: string;
  timestamp: number;
  ipfsHash: string;
}

export const getCarbonCredit = async (
  contract: ethers.Contract,
  tokenId: number
): Promise<CarbonCredit | null> => {
  try {
    const creditData = await contract.getCarbonCredit(tokenId);
    
    if (!creditData.isActive && creditData.totalSupply === BigInt(0)) {
      return null;
    }

    return {
      tokenId: Number(creditData.tokenId),
      projectId: Number(creditData.projectId),
      vintage: Number(creditData.vintage),
      totalSupply: Number(creditData.totalSupply),
      totalRetired: Number(creditData.totalRetired),
      ipfsMetadataHash: creditData.ipfsMetadataHash,
      isActive: creditData.isActive,
    };
  } catch (error) {
    console.error('Error fetching carbon credit:', error);
    return null;
  }
};

export const getUserBalance = async (
  contract: ethers.Contract,
  userAddress: string,
  tokenId: number
): Promise<number> => {
  try {
    const balance = await contract.balanceOf(userAddress, tokenId);
    return Number(balance);
  } catch (error) {
    console.error('Error fetching user balance:', error);
    return 0;
  }
};

export const retireCredits = async (
  contract: ethers.Contract,
  tokenId: number,
  amount: number,
  reason: string
): Promise<{ txHash: string; certificateId?: string }> => {
  try {
    const tx = await contract.retireCredits(tokenId, amount, reason);
    console.log('Retirement transaction submitted:', tx.hash);
    
    // Wait for transaction confirmation
    const receipt = await tx.wait();
    console.log('Retirement transaction confirmed:', receipt);

    // Get retiree address
    const signer = contract.runner as ethers.Signer;
    const retireeAddress = await signer.getAddress();

    // Extract certificate ID from event logs
    const event = receipt.logs?.find((log: any) => {
      try {
        const parsedLog = contract.interface.parseLog(log);
        return parsedLog?.name === 'CreditsRetired';
      } catch {
        return false;
      }
    });

    let certificateId: string | undefined;
    if (event) {
      const parsedEvent = contract.interface.parseLog(event);
      // Generate certificate ID similar to how the contract does it
      const blockTimestamp = receipt.blockNumber; // Approximate, would need actual timestamp
      certificateId = ethers.keccak256(
        ethers.AbiCoder.defaultAbiCoder().encode(
          ['uint256', 'uint256', 'address', 'uint256'],
          [tokenId, amount, retireeAddress, blockTimestamp]
        )
      );
    }

    // Emit retirement event for real-time updates
    emitCreditRetired({
      tokenId,
      amount,
      retiree: retireeAddress,
      reason,
      txHash: tx.hash
    });

    return {
      txHash: tx.hash,
      certificateId,
    };
  } catch (error) {
    console.error('Error retiring credits:', error);
    throw error;
  }
};

export const getRetirementCertificate = async (
  contract: ethers.Contract,
  certificateId: string
): Promise<RetirementCertificate | null> => {
  try {
    const certData = await contract.getRetirementCertificate(certificateId);
    
    if (certData.tokenId === BigInt(0)) {
      return null;
    }

    return {
      tokenId: Number(certData.tokenId),
      amount: Number(certData.amount),
      retiree: certData.retiree,
      reason: certData.reason,
      timestamp: Number(certData.timestamp),
      ipfsHash: certData.ipfsHash,
    };
  } catch (error) {
    console.error('Error fetching retirement certificate:', error);
    return null;
  }
};

export const mintCredits = async (
  contract: ethers.Contract,
  projectId: number,
  amount: number,
  vintage: number,
  recipient: string
): Promise<string> => {
  try {
    // Create IPFS metadata hash placeholder
    const ipfsMetadataHash = `credit-${projectId}-${vintage}-${Date.now()}`;

    const tx = await contract.mintCredits(
      projectId,
      amount,
      vintage,
      recipient,
      ipfsMetadataHash
    );
    console.log('Mint transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('Mint transaction confirmed:', receipt);

    // Extract token ID from event logs
    const event = receipt.logs?.find((log: any) => {
      try {
        const parsedLog = contract.interface.parseLog(log);
        return parsedLog?.name === 'CreditsMinted';
      } catch {
        return false;
      }
    });

    if (event) {
      const parsedEvent = contract.interface.parseLog(event);
      const tokenId = parsedEvent?.args[1]; // tokenId is second argument
      console.log('Credits minted with token ID:', tokenId.toString());
    }

    return tx.hash;
  } catch (error) {
    console.error('Error minting credits:', error);
    throw error;
  }
};

export const getAllCreditsForProject = async (
  contract: ethers.Contract,
  projectId: number
): Promise<{ total: number; retired: number }> => {
  try {
    const result = await contract.getTotalCreditsForProject(projectId);
    return {
      total: Number(result.total),
      retired: Number(result.retired),
    };
  } catch (error) {
    console.error('Error fetching project credits:', error);
    return { total: 0, retired: 0 };
  }
};

export const getUserCredits = async (
  contract: ethers.Contract,
  userAddress: string
): Promise<CarbonCredit[]> => {
  try {
    const credits: CarbonCredit[] = [];
    
    // Get next token ID to know the range
    const nextTokenId = await contract.nextTokenId();
    
    // Check balance for each token ID
    for (let tokenId = 1; tokenId < Number(nextTokenId); tokenId++) {
      const balance = await getUserBalance(contract, userAddress, tokenId);
      if (balance > 0) {
        const credit = await getCarbonCredit(contract, tokenId);
        if (credit) {
          credits.push({
            ...credit,
            totalSupply: balance, // Show user's balance instead of total supply
          });
        }
      }
    }
    
    return credits;
  } catch (error) {
    console.error('Error fetching user credits:', error);
    return [];
  }
};

export const getAllActiveCredits = async (
  contract: ethers.Contract
): Promise<CarbonCredit[]> => {
  try {
    const credits: CarbonCredit[] = [];
    
    // Get next token ID to know the range
    const nextTokenId = await contract.nextTokenId();
    
    // Fetch all active credits
    for (let tokenId = 1; tokenId < Number(nextTokenId); tokenId++) {
      const credit = await getCarbonCredit(contract, tokenId);
      if (credit && credit.isActive && (credit.totalSupply - credit.totalRetired) > 0) {
        credits.push(credit);
      }
    }
    
    return credits;
  } catch (error) {
    console.error('Error fetching all credits:', error);
    return [];
  }
};

export const getCreditsStats = async (
  contract: ethers.Contract
): Promise<{
  totalCreditsIssued: number;
  totalCreditsRetired: number;
  activeCredits: number;
}> => {
  try {
    const nextTokenId = await contract.nextTokenId();
    let totalIssued = 0;
    let totalRetired = 0;
    
    for (let tokenId = 1; tokenId < Number(nextTokenId); tokenId++) {
      const credit = await getCarbonCredit(contract, tokenId);
      if (credit) {
        totalIssued += credit.totalSupply;
        totalRetired += credit.totalRetired;
      }
    }
    
    return {
      totalCreditsIssued: totalIssued,
      totalCreditsRetired: totalRetired,
      activeCredits: totalIssued - totalRetired,
    };
  } catch (error) {
    console.error('Error fetching credits stats:', error);
    return {
      totalCreditsIssued: 0,
      totalCreditsRetired: 0,
      activeCredits: 0,
    };
  }
};
