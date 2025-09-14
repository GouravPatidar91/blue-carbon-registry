const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 Testing Enhanced Blue Carbon Registry...\n");

  const contractAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
  const BlueCarbonRegistry = await ethers.getContractFactory("BlueCarbonRegistry");
  const contract = BlueCarbonRegistry.attach(contractAddress);

  const [deployer, verifier, seller, buyer] = await ethers.getSigners();
  
  try {
    console.log("📋 Contract Info:");
    console.log("   Address:", contractAddress);
    console.log("   Version:", await contract.VERSION());
    console.log("   Owner:", await contract.owner());
    
    // Test basic functionality
    console.log("\n🏗️ Registering test project...");
    const registerTx = await contract.connect(deployer).registerProject(
      "Test Mangrove Project",
      "mangroves", 
      "Test Location",
      9500000,
      118000000, 
      10000,
      "Test Description",
      "Test Baseline",
      "test@example.com", 
      "QmTestHash"
    );
    await registerTx.wait();
    console.log("   ✅ Project registered!");

    console.log("\n🔍 Verifying project...");
    const verifyTx = await contract.connect(verifier).verifyProject(1);
    await verifyTx.wait();
    console.log("   ✅ Project verified!");

    console.log("\n🪙 Minting credits...");
    const mintTx = await contract.connect(verifier).mintCredits(
      1, 1000, 2024, seller.address, "QmCreditHash"
    );
    await mintTx.wait();
    console.log("   ✅ 1000 credits minted to seller!");

    console.log("\n🏪 Creating marketplace listing...");
    const listTx = await contract.connect(seller).listCreditsForSale(
      1, 500, ethers.parseEther("0.01")
    );
    await listTx.wait();
    console.log("   ✅ 500 credits listed at 0.01 ETH each!");

    console.log("\n💰 Testing purchase...");
    const purchaseTx = await contract.connect(buyer).purchaseCredits(
      1, seller.address, 100, { value: ethers.parseEther("1.0") }
    );
    await purchaseTx.wait();
    console.log("   ✅ 100 credits purchased!");

    // Check final state
    console.log("\n📊 Final State:");
    const buyerBalance = await contract.balanceOf(buyer.address, 1);
    console.log("   Buyer Balance:", buyerBalance.toString(), "credits");
    
    const [totalForSale, lowestPrice] = await contract.getTotalCreditsForSale(1);
    console.log("   Available for Sale:", totalForSale.toString(), "credits");
    console.log("   Lowest Price:", ethers.formatEther(lowestPrice), "ETH");

    console.log("\n🎉 All tests passed! Your enhanced marketplace is working perfectly!");
    
  } catch (error) {
    console.error("❌ Test failed:", error.message);
  }
}

main().catch(console.error);
