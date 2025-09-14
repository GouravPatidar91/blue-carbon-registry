const { ethers } = require("hardhat");

async function main() {
  console.log("🌊 Blue Carbon Registry - Basic Demo\n");

  // Deploy fresh contract
  console.log("🚀 Deploying fresh contract...");
  const BlueCarbonRegistry = await ethers.getContractFactory("BlueCarbonRegistry");
  const contract = await BlueCarbonRegistry.deploy();
  await contract.waitForDeployment();
  
  const contractAddress = await contract.getAddress();
  console.log("   ✅ Deployed to:", contractAddress);

  const [deployer, verifier, seller, buyer] = await ethers.getSigners();
  
  try {
    // Test basic functions we know work
    console.log("\n🏗️ Setting up test data...");
    
    // Add verifier
    const addVerifierTx = await contract.connect(deployer).addVerifier(verifier.address);
    await addVerifierTx.wait();
    console.log("   ✅ Verifier added");
    
    // Register project
    const registerTx = await contract.connect(deployer).registerProject(
      "Test Mangrove Project",
      "mangroves", 
      "Test Location",
      9500000, 118000000, 10000,
      "Test Description", "Test Baseline",
      "test@example.com", "QmTestHash"
    );
    await registerTx.wait();
    console.log("   ✅ Project registered");

    // Verify project
    const verifyTx = await contract.connect(verifier).verifyProject(1);
    await verifyTx.wait();
    console.log("   ✅ Project verified");

    // Mint credits
    const mintTx = await contract.connect(verifier).mintCredits(
      1, 1000, 2024, seller.address, "QmCreditHash"
    );
    await mintTx.wait();
    console.log("   ✅ 1000 credits minted");

    // List credits for sale (NEW ENHANCED FUNCTION)
    const listTx = await contract.connect(seller).listCreditsForSale(
      1, 500, ethers.parseEther("0.01")
    );
    await listTx.wait();
    console.log("   ✅ 500 credits listed for sale at 0.01 ETH each");

    // Purchase credits (NEW ENHANCED FUNCTION)
    const purchaseTx = await contract.connect(buyer).purchaseCredits(
      1, seller.address, 100, { value: ethers.parseEther("1.0") }
    );
    await purchaseTx.wait();
    console.log("   ✅ 100 credits purchased by buyer");

    // Check balances
    const buyerBalance = await contract.balanceOf(buyer.address, 1);
    const sellerBalance = await contract.balanceOf(seller.address, 1);
    console.log(`   📊 Buyer now owns: ${buyerBalance} credits`);
    console.log(`   📊 Seller still owns: ${sellerBalance} credits`);

    // Retire credits
    const retireTx = await contract.connect(buyer).retireCredits(
      1, 50, "Testing carbon retirement"
    );
    await retireTx.wait();
    console.log("   🔥 50 credits retired by buyer");

    // Check final balance
    const finalBalance = await contract.balanceOf(buyer.address, 1);
    console.log(`   📊 Buyer final balance: ${finalBalance} credits`);

    console.log("\n🎉 Enhanced Marketplace Demo Complete!");
    console.log("\n📋 Contract Details:");
    console.log(`   Address: ${contractAddress}`);
    console.log(`   Network: localhost (Chain ID: 1337)`);
    console.log(`   Accounts used:`);
    console.log(`     Deployer/Verifier: ${deployer.address}`);
    console.log(`     Seller: ${seller.address}`);
    console.log(`     Buyer: ${buyer.address}`);
    
    console.log("\n🌐 Update your frontend .env with:");
    console.log(`   REACT_APP_CONTRACT_ADDRESS=${contractAddress}`);
    
  } catch (error) {
    console.error("❌ Demo failed:", error.message);
    if (error.data) console.error("   Error data:", error.data);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
