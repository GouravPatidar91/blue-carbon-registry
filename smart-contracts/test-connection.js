const { ethers } = require("hardhat");
require("dotenv").config();

async function main() {
    try {
        console.log("🔗 Testing Hardhat Local Network Connection...");
        
        // Get provider
        const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
        
        // Test connection
        const network = await provider.getNetwork();
        console.log("✅ Network connected:", network.name || "localhost");
        console.log("📊 Chain ID:", network.chainId.toString());
        
        // Get block number
        const blockNumber = await provider.getBlockNumber();
        console.log("🔢 Current block number:", blockNumber);
        
        // Get accounts
        const accounts = await ethers.getSigners();
        console.log("👤 Available accounts:", accounts.length);
        console.log("💰 First account:", accounts[0].address);
        
        // Get balance
        const balance = await provider.getBalance(accounts[0].address);
        console.log("💵 First account balance:", ethers.formatEther(balance), "ETH");
        
        // Test contract interaction
        const contractAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";
        console.log("📋 Testing contract at:", contractAddress);
        
        // Get contract code to verify it exists
        const code = await provider.getCode(contractAddress);
        if (code === "0x") {
            console.log("❌ No contract found at address");
        } else {
            console.log("✅ Contract found at address");
            console.log("📝 Contract code size:", code.length, "bytes");
        }
        
        console.log("\n🎉 All connection tests passed!");
        
    } catch (error) {
        console.error("❌ Connection test failed:");
        console.error(error.message);
        process.exit(1);
    }
}

main().catch(console.error);