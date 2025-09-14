const { ethers } = require("hardhat");
require("dotenv").config();

async function verifyData() {
    console.log("🔍 Verifying contract data...");
    
    // Get contract using hardhat method (same as populate script)
    const contractAddress = process.env.CONTRACT_ADDRESS || "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853";
    console.log("Contract address:", contractAddress);
    
    const BlueCarbonRegistry = await ethers.getContractFactory("BlueCarbonRegistry");
    const contract = BlueCarbonRegistry.attach(contractAddress);
    
    try {
        // Check basic state
        const nextProjectId = await contract.nextProjectId();
        const nextTokenId = await contract.nextTokenId();
        console.log("Next Project ID:", nextProjectId.toString());
        console.log("Next Token ID:", nextTokenId.toString());
        
        // Check if we have data
        if (nextProjectId > 1) {
            console.log("\n✅ Found projects, checking details...");
            
            for (let i = 1; i < nextProjectId; i++) {
                const project = await contract.getProject(i);
                console.log(`Project ${i}:`, {
                    name: project.name,
                    ecosystemType: project.ecosystemType,
                    location: project.location,
                    status: project.status.toString(),
                    developer: project.developer
                });
            }
        }
        
        if (nextTokenId > 1) {
            console.log("\n✅ Found tokens, checking details...");
            
            for (let i = 1; i < nextTokenId; i++) {
                const credit = await contract.getCarbonCredit(i);
                console.log(`Token ${i}:`, {
                    projectId: credit.projectId.toString(),
                    vintage: credit.vintage.toString(),
                    totalSupply: credit.totalSupply.toString(),
                    isActive: credit.isActive
                });
            }
            
            // Check marketplace listings
            const [tokenIds, availableAmounts, lowestPrices] = await contract.getAvailableTokens();
            console.log("\n🏪 Marketplace listings:");
            console.log("Available tokens:", tokenIds.length);
            
            for (let i = 0; i < tokenIds.length; i++) {
                console.log(`Token ${tokenIds[i]}: ${availableAmounts[i]} available at ${ethers.formatEther(lowestPrices[i])} ETH`);
            }
        }
        
        if (nextProjectId <= 1 && nextTokenId <= 1) {
            console.log("❌ No data found in contract. Running population script again...");
            
            // Re-run population inline
            const [deployer, user1, user2] = await ethers.getSigners();
            
            console.log("📋 Registering project...");
            const project1Tx = await contract.connect(user1).registerProject(
                "Mangrove Restoration - Philippines",
                "mangroves",
                "Palawan, Philippines",
                9834900,
                118738400,
                25000,
                "Large-scale mangrove restoration project in Palawan, Philippines.",
                "Baseline carbon sequestration: 15.2 tCO2e per hectare annually",
                "project1@bluecarbon.com",
                "QmProject1Hash"
            );
            await project1Tx.wait();
            console.log("✅ Project registered");
            
            console.log("✅ Verifying project...");
            await (await contract.verifyProject(1)).wait();
            
            console.log("💰 Minting credits...");
            const mint1Tx = await contract.mintCredits(1, 1250, 2024, user1.address, "QmCredit1Hash");
            await mint1Tx.wait();
            console.log("✅ Credits minted");
            
            console.log("🏪 Listing credits...");
            const list1Tx = await contract.connect(user1).listCreditsForSale(1, 500, ethers.parseEther("15.50"));
            await list1Tx.wait();
            console.log("✅ Credits listed");
            
            // Verify again
            const newNextProjectId = await contract.nextProjectId();
            const newNextTokenId = await contract.nextTokenId();
            console.log("New Next Project ID:", newNextProjectId.toString());
            console.log("New Next Token ID:", newNextTokenId.toString());
            
            const [newTokenIds] = await contract.getAvailableTokens();
            console.log("New available tokens:", newTokenIds.length);
        }
        
    } catch (error) {
        console.error("Error:", error);
    }
}

verifyData().catch(console.error);