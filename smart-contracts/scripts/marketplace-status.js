const { ethers } = require("hardhat");

async function main() {
  console.log("🌊 Blue Carbon Marketplace Status\n");

  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const BlueCarbonRegistry = await ethers.getContractFactory("BlueCarbonRegistry");
  const contract = BlueCarbonRegistry.attach(contractAddress);

  try {
    console.log("📊 Marketplace Overview:");
    
    // Check global stats
    const [totalVolume, totalTxs, feePercent] = await contract.getGlobalMarketplaceStats();
    console.log(`💰 Total Volume: ${ethers.formatEther(totalVolume)} ETH`);
    console.log(`🔄 Total Transactions: ${totalTxs}`);
    console.log(`💼 Marketplace Fee: ${Number(feePercent)/100}%`);
    
    console.log("\n🏪 Individual Token Analysis:");
    
    // Check each token individually
    for (let tokenId = 1; tokenId <= 6; tokenId++) {
      try {
        const credit = await contract.getCarbonCredit(tokenId);
        const project = await contract.getProject(credit.projectId);
        const [totalForSale, lowestPrice] = await contract.getTotalCreditsForSale(tokenId);
        
        if (Number(totalForSale) > 0) {
          console.log(`Token ${tokenId}: ${totalForSale} available at ${ethers.formatEther(lowestPrice)} ETH - ${project.name}`);
          
          // Get all sellers for this token
          const [sellers, amounts, prices] = await contract.getTokenListings(tokenId);
          for (let j = 0; j < sellers.length; j++) {
            console.log(`  └─ ${amounts[j]} credits by ${sellers[j].slice(0,8)}... at ${ethers.formatEther(prices[j])} ETH`);
          }
        }
      } catch (error) {
        console.log(`Token ${tokenId}: No active listings`);
      }
    }

    console.log("\n✅ Marketplace is operational!");
    console.log("🌐 Access your enhanced marketplace at http://localhost:3000");
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

main().catch(console.error);
