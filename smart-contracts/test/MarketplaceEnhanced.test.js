const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("BlueCarbonRegistry - Enhanced Marketplace", function () {
  let blueCarbonRegistry;
  let owner, verifier, seller, buyer, developer;

  beforeEach(async function () {
    // Get signers
    [owner, verifier, seller, buyer, developer] = await ethers.getSigners();

    // Deploy the contract
    const BlueCarbonRegistry = await ethers.getContractFactory("BlueCarbonRegistry");
    blueCarbonRegistry = await BlueCarbonRegistry.deploy();
    await blueCarbonRegistry.waitForDeployment();

    // Add verifier
    await blueCarbonRegistry.addVerifier(verifier.address);
    
    // Register and verify a project
    const projectTx = await blueCarbonRegistry.connect(developer).registerProject(
      "Test Mangrove Project",
      "mangroves",
      "Test Location",
      123456, // latitude
      654321, // longitude
      1000,   // area
      "Test description",
      "Test baseline",
      "test@example.com",
      "QmTestHash"
    );
    await projectTx.wait();
    
    // Verify the project
    await blueCarbonRegistry.connect(verifier).verifyProject(1);
    
    // Mint credits to seller
    await blueCarbonRegistry.connect(verifier).mintCredits(
      1,      // projectId
      1000,   // amount
      2024,   // vintage
      seller.address,
      "QmCreditHash"
    );
  });

  describe("Credit Listing", function () {
    it("Should allow users to list credits for sale", async function () {
      const tokenId = 1;
      const amount = 500;
      const pricePerCredit = ethers.parseEther("0.01"); // 0.01 ETH per credit

      await expect(
        blueCarbonRegistry.connect(seller).listCreditsForSale(tokenId, amount, pricePerCredit)
      ).to.emit(blueCarbonRegistry, "CreditsListedForSale")
        .withArgs(tokenId, seller.address, amount, pricePerCredit);

      // Check listing details
      const listing = await blueCarbonRegistry.marketplaceListings(tokenId, seller.address);
      expect(listing.isActive).to.be.true;
      expect(listing.amount).to.equal(amount);
      expect(listing.pricePerCredit).to.equal(pricePerCredit);
    });

    it("Should not allow listing more credits than owned", async function () {
      const tokenId = 1;
      const amount = 1500; // More than the 1000 minted
      const pricePerCredit = ethers.parseEther("0.01");

      await expect(
        blueCarbonRegistry.connect(seller).listCreditsForSale(tokenId, amount, pricePerCredit)
      ).to.be.revertedWith("Insufficient balance");
    });

    it("Should update existing listing when listing again", async function () {
      const tokenId = 1;
      const amount1 = 300;
      const amount2 = 500;
      const pricePerCredit = ethers.parseEther("0.01");

      // First listing
      await blueCarbonRegistry.connect(seller).listCreditsForSale(tokenId, amount1, pricePerCredit);
      
      // Second listing should update the first
      await blueCarbonRegistry.connect(seller).listCreditsForSale(tokenId, amount2, pricePerCredit);
      
      const listing = await blueCarbonRegistry.marketplaceListings(tokenId, seller.address);
      expect(listing.amount).to.equal(amount2);
    });
  });

  describe("Price Management", function () {
    beforeEach(async function () {
      // List some credits first
      await blueCarbonRegistry.connect(seller).listCreditsForSale(
        1, 500, ethers.parseEther("0.01")
      );
    });

    it("Should allow price updates", async function () {
      const newPrice = ethers.parseEther("0.02");
      
      await expect(
        blueCarbonRegistry.connect(seller).updateListingPrice(1, newPrice)
      ).to.emit(blueCarbonRegistry, "PriceUpdated")
        .withArgs(1, seller.address, newPrice);

      const listing = await blueCarbonRegistry.marketplaceListings(1, seller.address);
      expect(listing.pricePerCredit).to.equal(newPrice);
    });

    it("Should not allow non-sellers to update price", async function () {
      const newPrice = ethers.parseEther("0.02");
      
      await expect(
        blueCarbonRegistry.connect(buyer).updateListingPrice(1, newPrice)
      ).to.be.revertedWith("No active listing found");
    });
  });

  describe("Credit Purchasing", function () {
    beforeEach(async function () {
      // List credits for sale
      await blueCarbonRegistry.connect(seller).listCreditsForSale(
        1, 500, ethers.parseEther("0.01") // 0.01 ETH per credit
      );
    });

    it("Should allow purchasing credits", async function () {
      const tokenId = 1;
      const amount = 100;
      const totalPrice = ethers.parseEther("1.0"); // 100 * 0.01 = 1.0 ETH (fee is handled by contract)

      const initialSellerBalance = await ethers.provider.getBalance(seller.address);
      
      await expect(
        blueCarbonRegistry.connect(buyer).purchaseCredits(
          tokenId, seller.address, amount, 
          { value: totalPrice }
        )
      ).to.emit(blueCarbonRegistry, "CreditsPurchased")
        .withArgs(tokenId, buyer.address, seller.address, amount, totalPrice);

      // Check buyer now owns credits
      const buyerBalance = await blueCarbonRegistry.balanceOf(buyer.address, tokenId);
      expect(buyerBalance).to.equal(amount);

      // Check listing amount decreased
      const listing = await blueCarbonRegistry.marketplaceListings(tokenId, seller.address);
      expect(listing.amount).to.equal(400); // 500 - 100

      // Check seller received payment (minus fees)
      const finalSellerBalance = await ethers.provider.getBalance(seller.address);
      const expectedPayment = ethers.parseEther("0.975"); // 1.0 - 0.025 fee (2.5%)
      expect(finalSellerBalance - initialSellerBalance).to.be.closeTo(expectedPayment, ethers.parseEther("0.001"));
    });

    it("Should not allow purchasing more than available", async function () {
      const tokenId = 1;
      const amount = 600; // More than 500 listed
      const totalPrice = ethers.parseEther("6.15");

      await expect(
        blueCarbonRegistry.connect(buyer).purchaseCredits(
          tokenId, seller.address, amount,
          { value: totalPrice }
        )
      ).to.be.revertedWith("Invalid amount");
    });

    it("Should not allow purchasing with insufficient payment", async function () {
      const tokenId = 1;
      const amount = 100;
      const insufficientPrice = ethers.parseEther("0.5"); // Less than required

      await expect(
        blueCarbonRegistry.connect(buyer).purchaseCredits(
          tokenId, seller.address, amount,
          { value: insufficientPrice }
        )
      ).to.be.revertedWith("Insufficient payment");
    });

    it("Should remove listing when all credits are purchased", async function () {
      const tokenId = 1;
      const amount = 500; // All listed credits
      const totalPrice = ethers.parseEther("5.0"); // 500 * 0.01

      await blueCarbonRegistry.connect(buyer).purchaseCredits(
        tokenId, seller.address, amount,
        { value: totalPrice }
      );

      const listing = await blueCarbonRegistry.marketplaceListings(tokenId, seller.address);
      expect(listing.isActive).to.be.false;
    });
  });

  describe("Unlisting Credits", function () {
    beforeEach(async function () {
      await blueCarbonRegistry.connect(seller).listCreditsForSale(
        1, 500, ethers.parseEther("0.01")
      );
    });

    it("Should allow unlisting credits", async function () {
      await expect(
        blueCarbonRegistry.connect(seller).unlistCredits(1)
      ).to.emit(blueCarbonRegistry, "CreditsUnlisted")
        .withArgs(1, seller.address, 500);

      const listing = await blueCarbonRegistry.marketplaceListings(1, seller.address);
      expect(listing.isActive).to.be.false;
    });

    it("Should not allow unlisting if not the seller", async function () {
      await expect(
        blueCarbonRegistry.connect(buyer).unlistCredits(1)
      ).to.be.revertedWith("No active listing found");
    });
  });

  describe("Marketplace View Functions", function () {
    beforeEach(async function () {
      // Create multiple listings
      await blueCarbonRegistry.connect(seller).listCreditsForSale(
        1, 500, ethers.parseEther("0.01")
      );
      
      // Mint more credits to another seller
      await blueCarbonRegistry.connect(verifier).mintCredits(
        1, 500, 2024, buyer.address, "QmCreditHash2"
      );
      
      await blueCarbonRegistry.connect(buyer).listCreditsForSale(
        2, 300, ethers.parseEther("0.015")
      );
    });

    it("Should return available tokens", async function () {
      const [tokenIds, amounts, prices] = await blueCarbonRegistry.getAvailableTokens();
      
      expect(tokenIds.length).to.equal(2);
      expect(amounts[0]).to.equal(500);
      expect(amounts[1]).to.equal(300);
    });

    it("Should return token listings", async function () {
      const [sellers, amounts, prices] = await blueCarbonRegistry.getTokenListings(1);
      
      expect(sellers.length).to.equal(1);
      expect(sellers[0]).to.equal(seller.address);
      expect(amounts[0]).to.equal(500);
      expect(prices[0]).to.equal(ethers.parseEther("0.01"));
    });

    it("Should return user listings", async function () {
      const [tokenIds, amounts, prices] = await blueCarbonRegistry.getUserListings(seller.address);
      
      expect(tokenIds.length).to.equal(1);
      expect(tokenIds[0]).to.equal(1);
      expect(amounts[0]).to.equal(500);
      expect(prices[0]).to.equal(ethers.parseEther("0.01"));
    });

    it("Should return total credits for sale", async function () {
      const [totalForSale, lowestPrice] = await blueCarbonRegistry.getTotalCreditsForSale(1);
      
      expect(totalForSale).to.equal(500);
      expect(lowestPrice).to.equal(ethers.parseEther("0.01"));
    });

    it("Should return user credit balances", async function () {
      const [tokenIds, balances] = await blueCarbonRegistry.getUserCreditBalances(seller.address);
      
      expect(tokenIds.length).to.equal(1);
      expect(tokenIds[0]).to.equal(1);
      expect(balances[0]).to.equal(1000); // Original minted amount
    });

    it("Should return global marketplace stats", async function () {
      const [totalVolume, totalTransactions, feePercentage] = await blueCarbonRegistry.getGlobalMarketplaceStats();
      
      expect(totalVolume).to.equal(0); // No transactions yet
      expect(totalTransactions).to.equal(0);
      expect(feePercentage).to.equal(250); // 2.5% in basis points
    });
  });

  describe("Marketplace Statistics", function () {
    it("Should update stats after purchase", async function () {
      // List and purchase
      await blueCarbonRegistry.connect(seller).listCreditsForSale(
        1, 500, ethers.parseEther("0.01")
      );
      
      const totalPrice = ethers.parseEther("1.0");
      await blueCarbonRegistry.connect(buyer).purchaseCredits(
        1, seller.address, 100,
        { value: totalPrice }
      );

      // Check token stats
      const tokenStats = await blueCarbonRegistry.getTokenMarketStats(1);
      expect(tokenStats.totalTransactions).to.equal(1);
      expect(tokenStats.totalVolume).to.equal(totalPrice);

      // Check global stats
      const [globalVolume, globalTransactions] = await blueCarbonRegistry.getGlobalMarketplaceStats();
      expect(globalTransactions).to.equal(1);
      expect(globalVolume).to.equal(totalPrice);
    });
  });

  describe("Admin Functions", function () {
    it("Should allow owner to set marketplace fee", async function () {
      const newFee = 500; // 5%
      
      await expect(
        blueCarbonRegistry.setMarketplaceFee(newFee)
      ).to.emit(blueCarbonRegistry, "MarketplaceFeesUpdated")
        .withArgs(newFee);

      const [, , feePercentage] = await blueCarbonRegistry.getGlobalMarketplaceStats();
      expect(feePercentage).to.equal(newFee);
    });

    it("Should not allow setting fee above 10%", async function () {
      const highFee = 1500; // 15%
      
      await expect(
        blueCarbonRegistry.setMarketplaceFee(highFee)
      ).to.be.revertedWith("Fee cannot exceed 10%");
    });

    it("Should allow owner to set fee recipient", async function () {
      await blueCarbonRegistry.setFeeRecipient(verifier.address);
      expect(await blueCarbonRegistry.feeRecipient()).to.equal(verifier.address);
    });
  });
});
