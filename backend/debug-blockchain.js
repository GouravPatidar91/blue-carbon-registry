const { ethers } = require('ethers');
require('dotenv').config();

const CONTRACT_ABI = [
  "function getAvailableTokens() external view returns (uint256[] tokenIds, uint256[] availableAmounts, uint256[] lowestPrices)",
  "function getCarbonCredit(uint256 tokenId) external view returns (tuple(uint256 tokenId, uint256 projectId, uint256 vintage, uint256 totalSupply, uint256 totalRetired, string ipfsMetadataHash, bool isActive))",
  "function getProject(uint256 projectId) external view returns (tuple(uint256 id, string name, string ecosystemType, string location, int256 latitude, int256 longitude, uint256 area, string description, string baselineData, address developer, string contactEmail, uint8 status, uint256 createdAt, string ipfsHash))",
  "function nextProjectId() external view returns (uint256)",
  "function nextTokenId() external view returns (uint256)"
];

async function testBlockchainConnection() {
  try {
    console.log('🔍 Testing Blockchain Connection...');
    console.log('RPC URL:', process.env.POLYGON_RPC_URL);
    console.log('Contract Address:', process.env.CONTRACT_ADDRESS);
    
    // Create provider and contract
    const provider = new ethers.JsonRpcProvider(process.env.POLYGON_RPC_URL);
    const contract = new ethers.Contract(process.env.CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    
    // Test basic connection
    console.log('\n📡 Testing provider connection...');
    const network = await provider.getNetwork();
    console.log('✅ Connected to network:', network.chainId.toString());
    
    // Get next IDs to see how many projects/tokens exist
    console.log('\n📊 Getting contract state...');
    const nextProjectId = await contract.nextProjectId();
    const nextTokenId = await contract.nextTokenId();
    console.log('Next Project ID:', nextProjectId.toString());
    console.log('Next Token ID:', nextTokenId.toString());
    
    // Get available tokens
    console.log('\n🎯 Getting available tokens...');
    const [tokenIds, availableAmounts, lowestPrices] = await contract.getAvailableTokens();
    console.log('Available tokens:', tokenIds.length);
    
    if (tokenIds.length > 0) {
      console.log('\nToken details:');
      for (let i = 0; i < tokenIds.length; i++) {
        console.log(`- Token ${tokenIds[i]}: ${availableAmounts[i]} available at ${ethers.formatEther(lowestPrices[i])} ETH each`);
      }
    }
    
    // Check projects 1, 2, 3
    console.log('\n🏗️ Checking individual projects...');
    for (let projectId = 1; projectId <= 3; projectId++) {
      try {
        const project = await contract.getProject(projectId);
        console.log(`Project ${projectId}:`, {
          name: project.name,
          ecosystemType: project.ecosystemType,
          status: project.status,
          developer: project.developer
        });
      } catch (error) {
        console.log(`Project ${projectId}: Not found or error -`, error.message);
      }
    }
    
    // Check individual tokens
    console.log('\n🎫 Checking individual tokens...');
    for (let tokenId = 1; tokenId <= 4; tokenId++) {
      try {
        const credit = await contract.getCarbonCredit(tokenId);
        console.log(`Token ${tokenId}:`, {
          projectId: credit.projectId.toString(),
          vintage: credit.vintage.toString(),
          totalSupply: credit.totalSupply.toString(),
          isActive: credit.isActive
        });
      } catch (error) {
        console.log(`Token ${tokenId}: Not found or error -`, error.message);
      }
    }
    
  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error('Full error:', error);
  }
}

testBlockchainConnection();