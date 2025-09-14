// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";
import "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Burnable.sol";

contract BlueCarbonRegistry is ERC1155, Ownable, Pausable, ERC1155Burnable {
    // Events
    event ProjectRegistered(uint256 indexed projectId, string name, string ecosystemType, address developer);
    event CreditsMinted(uint256 indexed projectId, uint256 indexed tokenId, uint256 amount, address recipient);
    event CreditsRetired(uint256 indexed tokenId, uint256 amount, address retiree, string reason);
    event MRVDataUpdated(uint256 indexed projectId, string ipfsHash);
    event ProjectVerified(uint256 indexed projectId, address verifier);
    event ProjectStatusChanged(uint256 indexed projectId, ProjectStatus status, string reason);
    
    // Marketplace Events
    event CreditsListedForSale(uint256 indexed tokenId, address indexed seller, uint256 amount, uint256 pricePerCredit);
    event CreditsUnlisted(uint256 indexed tokenId, address indexed seller, uint256 amount);
    event CreditsPurchased(uint256 indexed tokenId, address indexed buyer, address indexed seller, uint256 amount, uint256 totalPrice);
    event PriceUpdated(uint256 indexed tokenId, address indexed seller, uint256 newPricePerCredit);
    event MarketplaceFeesUpdated(uint256 newFeePercentage);

    // Structures
    struct Project {
        uint256 id;
        string name;
        string ecosystemType; // "mangroves", "seagrass", "salt-marshes"
        string location;
        int256 latitude; // Stored as integer (multiply by 1e6 for precision)
        int256 longitude; // Stored as integer (multiply by 1e6 for precision)
        uint256 area; // Area in hectares (multiply by 1e2 for precision)
        string description;
        string baselineData;
        address developer;
        string contactEmail;
        ProjectStatus status;
        uint256 createdAt;
        string ipfsHash; // IPFS hash for additional project data
    }

    struct CarbonCredit {
        uint256 tokenId;
        uint256 projectId;
        uint256 vintage; // Year of sequestration
        uint256 totalSupply;
        uint256 totalRetired;
        string ipfsMetadataHash; // IPFS hash for credit metadata
        bool isActive;
    }

    struct RetirementCertificate {
        uint256 tokenId;
        uint256 amount;
        address retiree;
        string reason;
        uint256 timestamp;
        string ipfsHash; // IPFS hash for certificate data
    }

    struct MarketplaceListing {
        address seller;
        uint256 amount;
        uint256 pricePerCredit; // Price in wei per credit
        bool isActive;
        uint256 listedAt;
    }

    struct MarketplaceStats {
        uint256 totalVolume;
        uint256 totalTransactions;
        uint256 averagePrice;
        uint256 lastTransactionTime;
    }

    enum ProjectStatus { Pending, Verified, Active, Suspended, Completed, Rejected }

    // State variables
    mapping(uint256 => Project) public projects;
    mapping(uint256 => CarbonCredit) public carbonCredits;
    mapping(bytes32 => RetirementCertificate) public retirementCertificates;
    mapping(address => bool) public verifiers;
    mapping(uint256 => string) public mrvData; // projectId => IPFS hash

    // Marketplace state variables
    mapping(uint256 => mapping(address => MarketplaceListing)) public marketplaceListings; // tokenId => seller => listing
    mapping(uint256 => address[]) public tokenSellers; // tokenId => array of seller addresses
    mapping(uint256 => MarketplaceStats) public marketplaceStats; // tokenId => stats
    mapping(address => uint256[]) public userListings; // user => array of tokenIds they're selling
    
    uint256 public marketplaceFeePercentage = 250; // 2.5% in basis points
    address public feeRecipient;
    uint256 public totalMarketplaceVolume;
    uint256 public totalMarketplaceTransactions;

    uint256 public nextProjectId = 1;
    uint256 public nextTokenId = 1;
    
    string public constant VERSION = "2.0.0";

    // Modifiers
    modifier onlyVerifier() {
        require(verifiers[msg.sender] || msg.sender == owner(), "Not authorized verifier");
        _;
    }

    modifier validProject(uint256 _projectId) {
        require(projects[_projectId].id != 0, "Project does not exist");
        _;
    }

    constructor() ERC1155("https://gateway.pinata.cloud/ipfs/{id}.json") Ownable(msg.sender) {
        verifiers[msg.sender] = true; // Owner is initial verifier
        feeRecipient = msg.sender; // Owner receives marketplace fees initially
    }

    // Project Management Functions
    function registerProject(
        string memory _name,
        string memory _ecosystemType,
        string memory _location,
        int256 _latitude,
        int256 _longitude,
        uint256 _area,
        string memory _description,
        string memory _baselineData,
        string memory _contactEmail,
        string memory _ipfsHash
    ) external returns (uint256) {
        uint256 projectId = nextProjectId++;
        
        projects[projectId] = Project({
            id: projectId,
            name: _name,
            ecosystemType: _ecosystemType,
            location: _location,
            latitude: _latitude,
            longitude: _longitude,
            area: _area,
            description: _description,
            baselineData: _baselineData,
            developer: msg.sender,
            contactEmail: _contactEmail,
            status: ProjectStatus.Pending,
            createdAt: block.timestamp,
            ipfsHash: _ipfsHash
        });

        emit ProjectRegistered(projectId, _name, _ecosystemType, msg.sender);
        return projectId;
    }

    function verifyProject(uint256 _projectId) external onlyVerifier validProject(_projectId) {
        require(projects[_projectId].status == ProjectStatus.Pending, "Project already processed");
        projects[_projectId].status = ProjectStatus.Verified;
        emit ProjectVerified(_projectId, msg.sender);
    }

    function rejectProject(uint256 _projectId, string memory _reason) external onlyVerifier validProject(_projectId) {
        require(projects[_projectId].status == ProjectStatus.Pending, "Project already processed");
        projects[_projectId].status = ProjectStatus.Rejected;
        emit ProjectStatusChanged(_projectId, ProjectStatus.Rejected, _reason);
    }

    function updateProjectStatus(uint256 _projectId, ProjectStatus _status) 
        external onlyOwner validProject(_projectId) {
        projects[_projectId].status = _status;
    }

    function updateMRVData(uint256 _projectId, string memory _ipfsHash) 
        external validProject(_projectId) {
        require(
            msg.sender == projects[_projectId].developer || verifiers[msg.sender],
            "Not authorized to update MRV data"
        );
        mrvData[_projectId] = _ipfsHash;
        emit MRVDataUpdated(_projectId, _ipfsHash);
    }

    // Carbon Credit Functions
    function mintCredits(
        uint256 _projectId,
        uint256 _amount,
        uint256 _vintage,
        address _recipient,
        string memory _ipfsMetadataHash
    ) external onlyVerifier validProject(_projectId) returns (uint256) {
        require(projects[_projectId].status == ProjectStatus.Verified || 
                projects[_projectId].status == ProjectStatus.Active, "Project not eligible for minting");
        
        uint256 tokenId = nextTokenId++;
        
        carbonCredits[tokenId] = CarbonCredit({
            tokenId: tokenId,
            projectId: _projectId,
            vintage: _vintage,
            totalSupply: _amount,
            totalRetired: 0,
            ipfsMetadataHash: _ipfsMetadataHash,
            isActive: true
        });

        _mint(_recipient, tokenId, _amount, "");
        
        // Update project status to active if it's the first mint
        if (projects[_projectId].status == ProjectStatus.Verified) {
            projects[_projectId].status = ProjectStatus.Active;
        }

        emit CreditsMinted(_projectId, tokenId, _amount, _recipient);
        return tokenId;
    }

    function retireCredits(
        uint256 _tokenId,
        uint256 _amount,
        string memory _reason
    ) external {
        require(carbonCredits[_tokenId].isActive, "Token not active");
        require(balanceOf(msg.sender, _tokenId) >= _amount, "Insufficient balance");
        
        // Burn the tokens
        _burn(msg.sender, _tokenId, _amount);
        
        // Update retirement tracking
        carbonCredits[_tokenId].totalRetired += _amount;
        
        // Create retirement certificate
        bytes32 certificateId = keccak256(abi.encodePacked(_tokenId, _amount, msg.sender, block.timestamp));
        retirementCertificates[certificateId] = RetirementCertificate({
            tokenId: _tokenId,
            amount: _amount,
            retiree: msg.sender,
            reason: _reason,
            timestamp: block.timestamp,
            ipfsHash: "" // Can be updated later
        });

        emit CreditsRetired(_tokenId, _amount, msg.sender, _reason);
    }

    // ==================== MARKETPLACE FUNCTIONS ====================

    // List credits for sale
    function listCreditsForSale(
        uint256 _tokenId,
        uint256 _amount,
        uint256 _pricePerCredit
    ) external {
        require(carbonCredits[_tokenId].isActive, "Token not active");
        require(balanceOf(msg.sender, _tokenId) >= _amount, "Insufficient balance");
        require(_amount > 0, "Amount must be greater than 0");
        require(_pricePerCredit > 0, "Price must be greater than 0");

        // If user already has a listing, update it
        if (marketplaceListings[_tokenId][msg.sender].isActive) {
            // Unlisting existing amount first
            _removeListing(_tokenId, msg.sender);
        }

        // Create new listing
        marketplaceListings[_tokenId][msg.sender] = MarketplaceListing({
            seller: msg.sender,
            amount: _amount,
            pricePerCredit: _pricePerCredit,
            isActive: true,
            listedAt: block.timestamp
        });

        // Add to seller arrays if not already present
        _addSellerToToken(_tokenId, msg.sender);
        _addTokenToUserListings(msg.sender, _tokenId);

        emit CreditsListedForSale(_tokenId, msg.sender, _amount, _pricePerCredit);
    }

    // Update price of existing listing
    function updateListingPrice(
        uint256 _tokenId,
        uint256 _newPricePerCredit
    ) external {
        require(marketplaceListings[_tokenId][msg.sender].isActive, "No active listing found");
        require(_newPricePerCredit > 0, "Price must be greater than 0");

        marketplaceListings[_tokenId][msg.sender].pricePerCredit = _newPricePerCredit;
        emit PriceUpdated(_tokenId, msg.sender, _newPricePerCredit);
    }

    // Remove credits from sale
    function unlistCredits(uint256 _tokenId) external {
        require(marketplaceListings[_tokenId][msg.sender].isActive, "No active listing found");
        
        uint256 amount = marketplaceListings[_tokenId][msg.sender].amount;
        _removeListing(_tokenId, msg.sender);
        
        emit CreditsUnlisted(_tokenId, msg.sender, amount);
    }

    // Purchase credits from marketplace
    function purchaseCredits(
        uint256 _tokenId,
        address _seller,
        uint256 _amount
    ) external payable {
        MarketplaceListing storage listing = marketplaceListings[_tokenId][_seller];
        
        require(listing.isActive, "Listing not active");
        require(_amount > 0 && _amount <= listing.amount, "Invalid amount");
        require(carbonCredits[_tokenId].isActive, "Token not active");
        require(_seller != msg.sender, "Cannot buy from yourself");
        
        uint256 totalPrice = _amount * listing.pricePerCredit;
        require(msg.value >= totalPrice, "Insufficient payment");

        // Calculate fees
        uint256 marketplaceFee = (totalPrice * marketplaceFeePercentage) / 10000;
        uint256 sellerAmount = totalPrice - marketplaceFee;

        // Update listing amount
        listing.amount -= _amount;
        if (listing.amount == 0) {
            _removeListing(_tokenId, _seller);
        }

        // Transfer tokens
        _safeTransferFrom(_seller, msg.sender, _tokenId, _amount, "");

        // Transfer payments
        if (marketplaceFee > 0) {
            payable(feeRecipient).transfer(marketplaceFee);
        }
        payable(_seller).transfer(sellerAmount);

        // Refund excess payment
        if (msg.value > totalPrice) {
            payable(msg.sender).transfer(msg.value - totalPrice);
        }

        // Update marketplace statistics
        _updateMarketplaceStats(_tokenId, totalPrice, _amount);

        emit CreditsPurchased(_tokenId, msg.sender, _seller, _amount, totalPrice);
    }

    // Internal helper functions for marketplace
    function _addSellerToToken(uint256 _tokenId, address _seller) internal {
        address[] storage sellers = tokenSellers[_tokenId];
        for (uint256 i = 0; i < sellers.length; i++) {
            if (sellers[i] == _seller) {
                return; // Already exists
            }
        }
        sellers.push(_seller);
    }

    function _addTokenToUserListings(address _user, uint256 _tokenId) internal {
        uint256[] storage listings = userListings[_user];
        for (uint256 i = 0; i < listings.length; i++) {
            if (listings[i] == _tokenId) {
                return; // Already exists
            }
        }
        listings.push(_tokenId);
    }

    function _removeListing(uint256 _tokenId, address _seller) internal {
        marketplaceListings[_tokenId][_seller].isActive = false;
        
        // Remove seller from tokenSellers array
        address[] storage sellers = tokenSellers[_tokenId];
        for (uint256 i = 0; i < sellers.length; i++) {
            if (sellers[i] == _seller) {
                sellers[i] = sellers[sellers.length - 1];
                sellers.pop();
                break;
            }
        }

        // Remove token from userListings array
        uint256[] storage listings = userListings[_seller];
        for (uint256 i = 0; i < listings.length; i++) {
            if (listings[i] == _tokenId) {
                listings[i] = listings[listings.length - 1];
                listings.pop();
                break;
            }
        }
    }

    function _updateMarketplaceStats(uint256 _tokenId, uint256 _price, uint256 _amount) internal {
        MarketplaceStats storage stats = marketplaceStats[_tokenId];
        
        // Update total volume and transactions
        stats.totalVolume += _price;
        stats.totalTransactions += 1;
        stats.lastTransactionTime = block.timestamp;
        
        // Update average price (weighted by amount)
        if (stats.totalTransactions == 1) {
            stats.averagePrice = _price / _amount;
        } else {
            uint256 newAveragePrice = _price / _amount;
            stats.averagePrice = (stats.averagePrice + newAveragePrice) / 2;
        }
        
        // Update global marketplace stats
        totalMarketplaceVolume += _price;
        totalMarketplaceTransactions += 1;
    }

    function updateRetirementCertificateHash(bytes32 _certificateId, string memory _ipfsHash) 
        external onlyOwner {
        retirementCertificates[_certificateId].ipfsHash = _ipfsHash;
    }

    // Admin Functions
    function addVerifier(address _verifier) external onlyOwner {
        verifiers[_verifier] = true;
    }

    function removeVerifier(address _verifier) external onlyOwner {
        verifiers[_verifier] = false;
    }

    function setMarketplaceFee(uint256 _feePercentage) external onlyOwner {
        require(_feePercentage <= 1000, "Fee cannot exceed 10%"); // Max 10%
        marketplaceFeePercentage = _feePercentage;
        emit MarketplaceFeesUpdated(_feePercentage);
    }

    function setFeeRecipient(address _feeRecipient) external onlyOwner {
        require(_feeRecipient != address(0), "Invalid fee recipient");
        feeRecipient = _feeRecipient;
    }

    function pause() external onlyOwner {
        _pause();
    }

    function unpause() external onlyOwner {
        _unpause();
    }

    function setURI(string memory _newURI) external onlyOwner {
        _setURI(_newURI);
    }

    // View Functions
    function getProject(uint256 _projectId) external view returns (Project memory) {
        return projects[_projectId];
    }

    function getCarbonCredit(uint256 _tokenId) external view returns (CarbonCredit memory) {
        return carbonCredits[_tokenId];
    }

    function getRetirementCertificate(bytes32 _certificateId) external view returns (RetirementCertificate memory) {
        return retirementCertificates[_certificateId];
    }

    function getMRVData(uint256 _projectId) external view returns (string memory) {
        return mrvData[_projectId];
    }

    function getAllProjects(uint256 _offset, uint256 _limit) 
        external view returns (uint256[] memory projectIds, ProjectStatus[] memory statuses) {
        uint256 totalProjects = nextProjectId - 1;
        uint256 endIndex = _offset + _limit;
        if (endIndex > totalProjects) {
            endIndex = totalProjects;
        }
        
        uint256 resultLength = endIndex > _offset ? endIndex - _offset : 0;
        projectIds = new uint256[](resultLength);
        statuses = new ProjectStatus[](resultLength);
        
        for (uint256 i = 0; i < resultLength; i++) {
            uint256 projectId = _offset + i + 1;
            projectIds[i] = projectId;
            statuses[i] = projects[projectId].status;
        }
    }

    function getProjectsByDeveloper(address _developer, uint256 _offset, uint256 _limit) 
        external view returns (uint256[] memory) {
        uint256[] memory result = new uint256[](_limit);
        uint256 count = 0;
        uint256 current = 1;
        
        // Skip to offset
        while (current < nextProjectId && count < _offset) {
            if (projects[current].developer == _developer) {
                count++;
            }
            current++;
        }
        
        // Collect projects
        count = 0;
        while (current < nextProjectId && count < _limit) {
            if (projects[current].developer == _developer) {
                result[count] = current;
                count++;
            }
            current++;
        }
        
        // Resize array to actual count
        uint256[] memory finalResult = new uint256[](count);
        for (uint256 i = 0; i < count; i++) {
            finalResult[i] = result[i];
        }
        
        return finalResult;
    }

    function getTotalCreditsForProject(uint256 _projectId) external view returns (uint256 total, uint256 retired) {
        total = 0;
        retired = 0;
        
        for (uint256 i = 1; i < nextTokenId; i++) {
            if (carbonCredits[i].projectId == _projectId) {
                total += carbonCredits[i].totalSupply;
                retired += carbonCredits[i].totalRetired;
            }
        }
    }

    // ==================== MARKETPLACE VIEW FUNCTIONS ====================

    // Get all active listings for a token
    function getTokenListings(uint256 _tokenId) external view returns (address[] memory sellers, uint256[] memory amounts, uint256[] memory prices) {
        address[] memory tokenSellersList = tokenSellers[_tokenId];
        uint256 activeCount = 0;
        
        // Count active listings
        for (uint256 i = 0; i < tokenSellersList.length; i++) {
            if (marketplaceListings[_tokenId][tokenSellersList[i]].isActive) {
                activeCount++;
            }
        }
        
        // Create arrays for active listings
        sellers = new address[](activeCount);
        amounts = new uint256[](activeCount);
        prices = new uint256[](activeCount);
        
        uint256 index = 0;
        for (uint256 i = 0; i < tokenSellersList.length; i++) {
            address seller = tokenSellersList[i];
            MarketplaceListing memory listing = marketplaceListings[_tokenId][seller];
            if (listing.isActive) {
                sellers[index] = seller;
                amounts[index] = listing.amount;
                prices[index] = listing.pricePerCredit;
                index++;
            }
        }
    }

    // Get user's active listings
    function getUserListings(address _user) external view returns (uint256[] memory tokenIds, uint256[] memory amounts, uint256[] memory prices) {
        uint256[] memory userTokens = userListings[_user];
        uint256 activeCount = 0;
        
        // Count active listings
        for (uint256 i = 0; i < userTokens.length; i++) {
            if (marketplaceListings[userTokens[i]][_user].isActive) {
                activeCount++;
            }
        }
        
        // Create arrays for active listings
        tokenIds = new uint256[](activeCount);
        amounts = new uint256[](activeCount);
        prices = new uint256[](activeCount);
        
        uint256 index = 0;
        for (uint256 i = 0; i < userTokens.length; i++) {
            uint256 tokenId = userTokens[i];
            MarketplaceListing memory listing = marketplaceListings[tokenId][_user];
            if (listing.isActive) {
                tokenIds[index] = tokenId;
                amounts[index] = listing.amount;
                prices[index] = listing.pricePerCredit;
                index++;
            }
        }
    }

    // Get marketplace statistics for a token
    function getTokenMarketStats(uint256 _tokenId) external view returns (MarketplaceStats memory) {
        return marketplaceStats[_tokenId];
    }

    // Get total available credits for sale for a token
    function getTotalCreditsForSale(uint256 _tokenId) external view returns (uint256 totalForSale, uint256 lowestPrice) {
        address[] memory sellers = tokenSellers[_tokenId];
        totalForSale = 0;
        lowestPrice = type(uint256).max;
        
        for (uint256 i = 0; i < sellers.length; i++) {
            MarketplaceListing memory listing = marketplaceListings[_tokenId][sellers[i]];
            if (listing.isActive) {
                totalForSale += listing.amount;
                if (listing.pricePerCredit < lowestPrice) {
                    lowestPrice = listing.pricePerCredit;
                }
            }
        }
        
        if (lowestPrice == type(uint256).max) {
            lowestPrice = 0;
        }
    }

    // Get projects available in marketplace (verified projects with active credits)
    function getMarketplaceProjects() external view returns (
        uint256[] memory projectIds, 
        uint256[] memory totalCreditsAvailable, 
        uint256[] memory lowestPrices
    ) {
        uint256 marketplaceCount = 0;
        
        // Count verified projects with available credits
        for (uint256 i = 1; i < nextProjectId; i++) {
            if ((projects[i].status == ProjectStatus.Verified || projects[i].status == ProjectStatus.Active) && _hasAvailableCredits(i)) {
                marketplaceCount++;
            }
        }
        
        projectIds = new uint256[](marketplaceCount);
        totalCreditsAvailable = new uint256[](marketplaceCount);
        lowestPrices = new uint256[](marketplaceCount);
        
        uint256 index = 0;
        for (uint256 i = 1; i < nextProjectId; i++) {
            if ((projects[i].status == ProjectStatus.Verified || projects[i].status == ProjectStatus.Active) && _hasAvailableCredits(i)) {
                uint256 totalAvailable = 0;
                uint256 projectLowestPrice = type(uint256).max;
                
                // Get total credits and lowest price for this project
                for (uint256 j = 1; j < nextTokenId; j++) {
                    if (carbonCredits[j].projectId == i && carbonCredits[j].isActive) {
                        (uint256 forSale, uint256 lowestPrice) = this.getTotalCreditsForSale(j);
                        totalAvailable += forSale;
                        if (lowestPrice > 0 && lowestPrice < projectLowestPrice) {
                            projectLowestPrice = lowestPrice;
                        }
                    }
                }
                
                projectIds[index] = i;
                totalCreditsAvailable[index] = totalAvailable;
                lowestPrices[index] = projectLowestPrice == type(uint256).max ? 0 : projectLowestPrice;
                index++;
            }
        }
    }

    function _hasAvailableCredits(uint256 _projectId) internal view returns (bool) {
        for (uint256 i = 1; i < nextTokenId; i++) {
            if (carbonCredits[i].projectId == _projectId && carbonCredits[i].isActive) {
                (uint256 forSale,) = this.getTotalCreditsForSale(i);
                if (forSale > 0) {
                    return true;
                }
            }
        }
        return false;
    }

    // Get all available tokens with listings
    function getAvailableTokens() external view returns (uint256[] memory tokenIds, uint256[] memory availableAmounts, uint256[] memory lowestPrices) {
        uint256 availableCount = 0;
        
        // Count tokens with active listings
        for (uint256 i = 1; i < nextTokenId; i++) {
            if (tokenSellers[i].length > 0) {
                availableCount++;
            }
        }
        
        tokenIds = new uint256[](availableCount);
        availableAmounts = new uint256[](availableCount);
        lowestPrices = new uint256[](availableCount);
        
        uint256 index = 0;
        for (uint256 i = 1; i < nextTokenId; i++) {
            if (tokenSellers[i].length > 0) {
                (uint256 totalForSale, uint256 lowestPrice) = this.getTotalCreditsForSale(i);
                if (totalForSale > 0) {
                    tokenIds[index] = i;
                    availableAmounts[index] = totalForSale;
                    lowestPrices[index] = lowestPrice;
                    index++;
                }
            }
        }
        
        // Resize arrays to actual count
        assembly {
            mstore(tokenIds, index)
            mstore(availableAmounts, index)
            mstore(lowestPrices, index)
        }
    }

    // Get user's credit balance across all tokens
    function getUserCreditBalances(address _user) external view returns (uint256[] memory tokenIds, uint256[] memory balances) {
        uint256 count = 0;
        
        // Count tokens user has balance for
        for (uint256 i = 1; i < nextTokenId; i++) {
            if (balanceOf(_user, i) > 0) {
                count++;
            }
        }
        
        tokenIds = new uint256[](count);
        balances = new uint256[](count);
        
        uint256 index = 0;
        for (uint256 i = 1; i < nextTokenId; i++) {
            uint256 balance = balanceOf(_user, i);
            if (balance > 0) {
                tokenIds[index] = i;
                balances[index] = balance;
                index++;
            }
        }
    }

    // Get global marketplace statistics
    function getGlobalMarketplaceStats() external view returns (uint256 totalVolume, uint256 totalTransactions, uint256 feePercentage) {
        return (totalMarketplaceVolume, totalMarketplaceTransactions, marketplaceFeePercentage);
    }

    // Required overrides
    function _update(address from, address to, uint256[] memory ids, uint256[] memory values)
        internal
        override
        whenNotPaused
    {
        super._update(from, to, ids, values);
    }
}
