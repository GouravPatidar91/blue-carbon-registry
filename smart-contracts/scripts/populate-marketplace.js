const { ethers } = require("hardhat");
require("dotenv").config();

async function main() {
    console.log("🌊 Populating Blue Carbon Registry with Marketplace Data...");
    
    const [deployer, user1, user2] = await ethers.getSigners();
    console.log("Deployer address:", deployer.address);
    console.log("User1 address:", user1.address);
    console.log("User2 address:", user2.address);
    
    // Get the deployed contract
    const contractAddress = process.env.CONTRACT_ADDRESS || "0xa513E6E4b8f2a923D98304ec87F64353C4D5C853";
    const BlueCarbonRegistry = await ethers.getContractFactory("BlueCarbonRegistry");
    const contract = BlueCarbonRegistry.attach(contractAddress);
    
    console.log("Using contract at:", contractAddress);
    
    try {
        // 1. Register test projects
        console.log("\n📋 Registering test projects...");
        
        const project1Tx = await contract.connect(user1).registerProject(
            "Mangrove Restoration - Philippines",
            "mangroves",
            "Palawan, Philippines",
            9834900, // 9.8349 * 1e6
            118738400, // 118.7384 * 1e6
            25000, // 250 hectares * 1e2
            "Large-scale mangrove restoration project in Palawan, Philippines. This initiative focuses on restoring degraded coastal areas and protecting existing mangrove forests through community-based conservation efforts.",
            "Baseline carbon sequestration: 15.2 tCO2e per hectare annually",
            "project1@bluecarbon.com",
            "QmProject1Hash"
        );
        await project1Tx.wait();
        console.log("✅ Project 1 registered");
        
        const project2Tx = await contract.connect(user2).registerProject(
            "Seagrass Conservation - Australia",
            "seagrass",
            "Great Barrier Reef, Australia",
            -16505000, // -16.505 * 1e6
            145778000, // 145.778 * 1e6
            18500, // 185 hectares * 1e2
            "Seagrass meadow restoration and conservation project in the Great Barrier Reef region. Working to restore critical seagrass habitats that serve as nursery areas for marine life.",
            "Baseline carbon sequestration: 12.8 tCO2e per hectare annually",
            "project2@bluecarbon.com",
            "QmProject2Hash"
        );
        await project2Tx.wait();
        console.log("✅ Project 2 registered");
        
        const project3Tx = await contract.connect(deployer).registerProject(
            "Salt Marsh Restoration - USA",
            "salt-marshes",
            "San Francisco Bay, California",
            37774900, // 37.7749 * 1e6
            -122419400, // -122.4194 * 1e6
            30000, // 300 hectares * 1e2
            "Comprehensive salt marsh restoration project in San Francisco Bay. This project aims to restore tidal wetlands and enhance carbon sequestration while providing habitat for endangered species.",
            "Baseline carbon sequestration: 18.5 tCO2e per hectare annually",
            "project3@bluecarbon.com",
            "QmProject3Hash"
        );
        await project3Tx.wait();
        console.log("✅ Project 3 registered");
        
        // 2. Verify projects (deployer is a verifier)
        console.log("\n✅ Verifying projects...");
        await (await contract.verifyProject(1)).wait();
        await (await contract.verifyProject(2)).wait();
        await (await contract.verifyProject(3)).wait();
        console.log("All projects verified!");
        
        // 3. Mint carbon credits for projects
        console.log("\n💰 Minting carbon credits...");
        
        // Project 1: Mint 1250 credits (vintage 2024)
        const mint1Tx = await contract.mintCredits(
            1, // projectId
            1250, // amount
            2024, // vintage
            user1.address, // recipient
            "QmCredit1MetadataHash"
        );
        await mint1Tx.wait();
        console.log("✅ Minted 1250 credits for Project 1 (Token ID: 1)");
        
        // Project 2: Mint 890 credits (vintage 2024)
        const mint2Tx = await contract.mintCredits(
            2, // projectId
            890, // amount
            2024, // vintage
            user2.address, // recipient
            "QmCredit2MetadataHash"
        );
        await mint2Tx.wait();
        console.log("✅ Minted 890 credits for Project 2 (Token ID: 2)");
        
        // Project 3: Mint 1500 credits (vintage 2024)
        const mint3Tx = await contract.mintCredits(
            3, // projectId
            1500, // amount
            2024, // vintage
            deployer.address, // recipient
            "QmCredit3MetadataHash"
        );
        await mint3Tx.wait();
        console.log("✅ Minted 1500 credits for Project 3 (Token ID: 3)");
        
        // Also mint some 2023 vintage credits for variety
        const mint1_2023Tx = await contract.mintCredits(
            1, // projectId
            800, // amount
            2023, // vintage
            user1.address, // recipient
            "QmCredit1_2023MetadataHash"
        );
        await mint1_2023Tx.wait();
        console.log("✅ Minted 800 credits for Project 1 - 2023 vintage (Token ID: 4)");
        
        // 4. List credits for sale in the marketplace
        console.log("\n🏪 Listing credits in marketplace...");
        
        // User1 lists 500 credits from Token ID 1 at $15.50 per credit
        const list1Tx = await contract.connect(user1).listCreditsForSale(
            1, // tokenId
            500, // amount
            ethers.parseEther("15.50") // price per credit in ETH (representing USD for demo)
        );
        await list1Tx.wait();
        console.log("✅ User1 listed 500 credits (Token 1) at $15.50 each");
        
        // User1 lists 400 credits from Token ID 4 (2023 vintage) at $12.00 per credit
        const list1_2023Tx = await contract.connect(user1).listCreditsForSale(
            4, // tokenId
            400, // amount
            ethers.parseEther("12.00") // price per credit
        );
        await list1_2023Tx.wait();
        console.log("✅ User1 listed 400 credits (Token 4) at $12.00 each");
        
        // User2 lists 300 credits from Token ID 2 at $18.00 per credit
        const list2Tx = await contract.connect(user2).listCreditsForSale(
            2, // tokenId
            300, // amount
            ethers.parseEther("18.00") // price per credit
        );
        await list2Tx.wait();
        console.log("✅ User2 listed 300 credits (Token 2) at $18.00 each");
        
        // Deployer lists 750 credits from Token ID 3 at $16.75 per credit
        const list3Tx = await contract.connect(deployer).listCreditsForSale(
            3, // tokenId
            750, // amount
            ethers.parseEther("16.75") // price per credit
        );
        await list3Tx.wait();
        console.log("✅ Deployer listed 750 credits (Token 3) at $16.75 each");
        
        // 5. Display summary
        console.log("\n📊 Marketplace Population Summary:");
        console.log("==========================================");
        console.log("Projects registered and verified: 3");
        console.log("- Project 1: Mangrove Restoration - Philippines (1250 + 800 credits)");
        console.log("- Project 2: Seagrass Conservation - Australia (890 credits)");
        console.log("- Project 3: Salt Marsh Restoration - USA (1500 credits)");
        console.log("\nCredits minted: 4,440 total");
        console.log("Credits listed for sale: 1,950");
        console.log("Available vintages: 2023, 2024");
        console.log("\nMarketplace listings:");
        console.log("- 500 Mangrove credits (2024) @ $15.50 each");
        console.log("- 400 Mangrove credits (2023) @ $12.00 each");
        console.log("- 300 Seagrass credits (2024) @ $18.00 each");
        console.log("- 750 Salt Marsh credits (2024) @ $16.75 each");
        console.log("\n🎉 Marketplace is now ready for testing!");
        console.log("Visit http://localhost:3000/marketplace to see the verified projects!");
        
    } catch (error) {
        console.error("❌ Error populating marketplace:", error);
        process.exit(1);
    }
}

main().catch((error) => {
    console.error("Script failed:", error);
    process.exit(1);
});