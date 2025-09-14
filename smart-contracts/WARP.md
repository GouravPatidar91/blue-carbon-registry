# WARP.md

This file provides guidance to WARP (warp.dev) when working with code in this repository.

## Project Overview

This is the smart contracts component of the Blue Carbon Registry MVP - a blockchain-based system for tracking and trading carbon credits from blue carbon projects (mangroves, seagrass, salt marshes). The contracts are built with Solidity and deployed on Polygon testnet using Hardhat.

## Essential Commands

### Development Commands
```bash
# Install dependencies
npm install

# Compile contracts
npm run compile

# Run tests
npm run test

# Clean build artifacts
npm run clean
```

### Local Development Network
```bash
# Start local Hardhat node
npm run node

# Deploy to local network (in separate terminal)
npm run deploy:localhost
```

### Testnet Deployment
```bash
# Deploy to Polygon Mumbai testnet
npm run deploy:mumbai
```

### Direct Hardhat Commands
```bash
# Compile contracts with detailed output
npx hardhat compile

# Run specific test file
npx hardhat test test/BlueCarbonRegistry.test.js

# Deploy with network selection
npx hardhat run scripts/deploy.js --network mumbai

# Verify contract on polygonscan
npx hardhat verify --network mumbai <CONTRACT_ADDRESS>

# Get network info
npx hardhat run scripts/network-info.js --network mumbai
```

## Architecture Overview

### Core Contract: BlueCarbonRegistry.sol

The main contract (`BlueCarbonRegistry.sol`) implements a comprehensive blue carbon credit registry using ERC1155 multi-token standard. Key architectural components:

**Token Standard**: ERC1155 for efficient batch operations and multiple token types
**Access Control**: OpenZeppelin's Ownable with additional verifier role system
**Security**: Pausable functionality for emergency stops, role-based permissions

### Data Structures

**Project**: Core blue carbon project with metadata (location, ecosystem type, developer)
**CarbonCredit**: ERC1155 tokens representing tradeable carbon credits with vintage tracking
**RetirementCertificate**: Immutable certificates for retired credits with IPFS storage

### Project Lifecycle

1. **Registration**: Developers register projects with baseline data
2. **Verification**: Authorized verifiers approve projects for credit minting
3. **Minting**: Verifiers mint carbon credits based on MRV (Monitoring, Reporting, Verification) data
4. **Trading**: Credits are tradeable as ERC1155 tokens
5. **Retirement**: Users permanently retire credits for offset purposes

### Key Ecosystem Types
- Mangroves: Coastal wetland forests
- Seagrass: Underwater flowering plants  
- Salt Marshes: Coastal salt-tolerant vegetation

### IPFS Integration
- Project documentation and evidence stored on IPFS
- MRV data linked via IPFS hashes
- Retirement certificates stored on IPFS
- Metadata URI template: `https://gateway.pinata.cloud/ipfs/{id}.json`

## Network Configuration

### Supported Networks
- **Local**: Hardhat node (chainId: 1337)
- **Mumbai**: Polygon testnet (chainId: 80001)
- **Polygon**: Polygon mainnet (chainId: 137)

### Environment Setup
Copy `.env.example` to `.env` and configure:
- `POLYGON_RPC_URL`: Polygon RPC endpoint
- `PRIVATE_KEY`: Deployer wallet private key
- `ETHERSCAN_API_KEY`: For contract verification
- `REPORT_GAS`: Enable gas reporting

## Smart Contract Patterns

### Access Control Pattern
- Owner: Contract deployer with admin privileges
- Verifiers: Authorized addresses that can verify projects and mint credits
- Developers: Project creators with limited permissions

### State Management
- Projects indexed by incremental ID
- Carbon credits use separate token IDs
- Retirement certificates use keccak256 hash IDs

### Security Considerations
- All external calls protected by modifiers
- Reentrancy protection via OpenZeppelin patterns
- Input validation for all functions
- Emergency pause functionality

## Development Patterns

### Testing Strategy
Tests should be created in `/test` directory using Hardhat's testing framework with Chai matchers. Focus on:
- Project registration and verification flow
- Credit minting and retirement scenarios  
- Access control enforcement
- Edge cases and error conditions

### Deployment Scripts
The `deploy.js` script handles:
- Contract deployment with verification
- Network-specific configuration
- Post-deployment validation
- Deployment info logging

### Gas Optimization
- Contract uses OpenZeppelin's optimized implementations
- Compiler optimization enabled (200 runs)
- Batch operations available via ERC1155
- View functions for efficient data retrieval

## Integration Points

This smart contract integrates with:
- **Frontend**: React app for user interaction
- **Backend**: Node.js API for off-chain data management  
- **IPFS**: Decentralized storage for project documents and MRV data
- **Polygon Network**: L2 solution for cost-effective transactions

## Important Notes

- This is an MVP for demonstration purposes
- Requires security audit before production use
- MRV data integration is currently mock implementation
- Contract addresses need to be updated in frontend/backend after deployment
