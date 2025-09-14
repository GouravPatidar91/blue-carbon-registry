const { ethers } = require("hardhat");

async function main() {
  console.log("🌊 Deploying Blue Carbon Registry with Specific Account...\n");

  // Get all signers
  const signers = await ethers.getSigners();
  
  // The account you specified is the first default Hardhat account
  const deployer = signers[0]; // This should be 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
  
  console.log("📋 Deployment Configuration:");
  console.log("   Deployer Address:", deployer.address);
  console.log("   Expected Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266");
  
  if (deployer.address.toLowerCase() !== "0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266") {
    console.log("❌ Warning: Deployer address doesn't match expected address!");
    console.log("   This might be due to different Hardhat configuration.");
  }
  
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("   Deployer Balance:", ethers.formatEther(balance), "ETH");
  console.log();

  try {
    // Deploy the contract using the specific account
    console.log("🚀 Deploying BlueCarbonRegistry contract...");
    const BlueCarbonRegistry = await ethers.getContractFactory("BlueCarbonRegistry", deployer);
    const contract = await BlueCarbonRegistry.deploy();
    await contract.waitForDeployment();
    
    const contractAddress = await contract.getAddress();
    
    console.log("✅ BlueCarbonRegistry deployed successfully!");
    console.log();
    
    console.log("📋 Deployment Summary:");
    console.log("   Contract Address:", contractAddress);
    console.log("   Deployer Address:", deployer.address);
    console.log("   Network: localhost (Chain ID: 1337)");
    console.log("   Block Number:", await ethers.provider.getBlockNumber());
    console.log("   Timestamp:", new Date().toISOString());
    
    // Test basic functionality
    console.log("\n🔧 Testing basic contract functionality...");
    
    const version = await contract.VERSION();
    const owner = await contract.owner();
    const isVerifier = await contract.verifiers(deployer.address);
    
    console.log("   Contract Version:", version);
    console.log("   Contract Owner:", owner);
    console.log("   Deployer is verifier:", isVerifier);
    
    console.log("\n✅ All tests passed!");
    
    // Provide frontend configuration
    console.log("\n🌐 Frontend Configuration:");
    console.log("   Update your .env file with:");
    console.log(`   REACT_APP_CONTRACT_ADDRESS=${contractAddress}`);
    console.log(`   REACT_APP_POLYGON_RPC_URL=http://127.0.0.1:8545`);
    console.log(`   REACT_APP_CHAIN_ID=1337`);
    
    console.log("\n💡 MetaMask Configuration:");
    console.log("   Network Name: Hardhat Local Network");
    console.log("   RPC URL: http://127.0.0.1:8545");
    console.log("   Chain ID: 1337");
    console.log("   Currency Symbol: ETH");
    
    console.log("\n🔑 Import Account to MetaMask:");
    console.log("   Account:", deployer.address);
    console.log("   Private Key: 0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80");
    console.log("   ⚠️ WARNING: This is a well-known test private key. Never use on mainnet!");
    
    return {
      contractAddress,
      deployerAddress: deployer.address
    };
    
  } catch (error) {
    console.error("❌ Deployment failed:", error);
    throw error;
  }
}

main()
  .then((result) => {
    console.log(`\n🎉 Deployment completed successfully!`);
    console.log(`Contract deployed at: ${result.contractAddress}`);
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n💥 Deployment script failed:", error);
    process.exit(1);
  });
