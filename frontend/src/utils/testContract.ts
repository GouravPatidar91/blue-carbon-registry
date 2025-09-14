import { ethers } from 'ethers';
import { getContract, getProvider } from './web3';

export async function testContractConnection() {
  try {
    console.log('🔍 Testing smart contract connection...');
    
    // Get contract instance with read-only provider
    const provider = getProvider();
    const contract = getContract(provider);
    
    // Test basic contract calls
    console.log('📋 Contract address:', await contract.getAddress());
    console.log('📊 Contract version:', await contract.VERSION());
    
    // Get current stats
    const nextProjectId = await contract.nextProjectId();
    const nextTokenId = await contract.nextTokenId();
    
    console.log('🏗️ Next project ID:', nextProjectId.toString());
    console.log('🪙 Next token ID:', nextTokenId.toString());
    
    // Check if there are any existing projects
    const totalProjects = Number(nextProjectId) - 1;
    console.log(`📈 Total projects registered: ${totalProjects}`);
    
    if (totalProjects > 0) {
      console.log('📚 Loading existing projects...');
      for (let i = 1; i <= Math.min(3, totalProjects); i++) {
        try {
          const project = await contract.getProject(i);
          console.log(`  Project ${i}:`, {
            name: project.name,
            ecosystem: project.ecosystemType,
            status: project.status.toString(),
            developer: project.developer
          });
        } catch (error) {
          console.log(`  Project ${i}: Error loading -`, error);
        }
      }
    }
    
    return {
      isConnected: true,
      contractAddress: await contract.getAddress(),
      version: await contract.VERSION(),
      totalProjects,
      nextProjectId: Number(nextProjectId),
      nextTokenId: Number(nextTokenId)
    };
    
  } catch (error) {
    console.error('❌ Error testing contract connection:', error);
    return {
      isConnected: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}

export async function mintTestCredits(contract: ethers.Contract, projectId: number) {
  try {
    console.log(`🎯 Minting test credits for project ${projectId}...`);
    
    // Get the signer address
    const signer = contract.runner as ethers.Signer;
    const signerAddress = await signer.getAddress();
    
    // Mint 100 credits for vintage 2024
    const tx = await contract.mintCredits(
      projectId,
      100, // amount
      2024, // vintage
      signerAddress, // recipient
      `test-credits-${Date.now()}` // ipfs hash
    );
    
    console.log('⏳ Transaction submitted:', tx.hash);
    const receipt = await tx.wait();
    console.log('✅ Credits minted successfully!', receipt.hash);
    
    return receipt;
  } catch (error) {
    console.error('❌ Error minting test credits:', error);
    throw error;
  }
}
