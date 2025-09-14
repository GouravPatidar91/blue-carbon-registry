const hre = require("hardhat");

async function main() {
  console.log("🌊 Deploying Blue Carbon Registry Smart Contract...");
  
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(await hre.ethers.provider.getBalance(deployer.address)));

  // Deploy BlueCarbonRegistry contract
  const BlueCarbonRegistry = await hre.ethers.getContractFactory("BlueCarbonRegistry");
  const registry = await BlueCarbonRegistry.deploy();
  await registry.waitForDeployment();
  
  const contractAddress = await registry.getAddress();
  console.log("✅ BlueCarbonRegistry deployed to:", contractAddress);

  // Verify the contract on polygonscan (if not on localhost)
  if (hre.network.name !== "hardhat" && hre.network.name !== "localhost") {
    console.log("⏳ Waiting for block confirmations...");
    await registry.deploymentTransaction().wait(6);
    
    console.log("🔍 Verifying contract...");
    try {
      await hre.run("verify:verify", {
        address: contractAddress,
        constructorArguments: [],
      });
      console.log("✅ Contract verified successfully");
    } catch (error) {
      console.log("❌ Verification failed:", error.message);
    }
  }

  // Save deployment info
  const deploymentInfo = {
    network: hre.network.name,
    contractAddress: contractAddress,
    deployer: deployer.address,
    blockNumber: await hre.ethers.provider.getBlockNumber(),
    timestamp: new Date().toISOString(),
  };

  console.log("\n📋 Deployment Summary:");
  console.log("Network:", deploymentInfo.network);
  console.log("Contract Address:", deploymentInfo.contractAddress);
  console.log("Deployer:", deploymentInfo.deployer);
  console.log("Block Number:", deploymentInfo.blockNumber);
  console.log("Timestamp:", deploymentInfo.timestamp);

  // Example usage
  console.log("\n🔧 Testing basic functionality...");
  
  try {
    // Get contract version
    const version = await registry.VERSION();
    console.log("Contract Version:", version);
    
    // Check if deployer is a verifier
    const isVerifier = await registry.verifiers(deployer.address);
    console.log("Deployer is verifier:", isVerifier);

    console.log("✅ All tests passed!");
  } catch (error) {
    console.log("❌ Test failed:", error.message);
  }

  return {
    registry,
    contractAddress,
    deploymentInfo
  };
}

// Handle script execution
if (require.main === module) {
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error("❌ Deployment failed:", error);
      process.exit(1);
    });
}

module.exports = main;
