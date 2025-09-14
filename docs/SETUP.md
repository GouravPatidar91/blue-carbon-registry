# Blue Carbon Registry - Setup Guide

This guide will help you set up the Blue Carbon Registry MVP for local development.

## Prerequisites

- Node.js v16 or higher
- npm or yarn
- Git
- MetaMask browser extension
- MATIC tokens for Polygon Mumbai testnet (for deployment)

## Project Structure

```
blue-carbon-registry/
├── frontend/          # React + Tailwind CSS frontend
├── backend/           # Node.js Express API server  
├── smart-contracts/   # Solidity contracts + Hardhat
├── docs/             # Documentation
└── scripts/          # Utility scripts
```

## Quick Start

### 1. Clone and Install Dependencies

```bash
git clone <repository-url>
cd blue-carbon-registry

# Install all dependencies
npm run install-all
```

### 2. Environment Setup

Copy the environment template files and configure:

```bash
# Frontend
cp frontend/.env.example frontend/.env

# Backend  
cp backend/.env.example backend/.env

# Smart Contracts
cp smart-contracts/.env.example smart-contracts/.env
```

### 3. Configure Environment Variables

#### Frontend (.env)
```
REACT_APP_API_BASE_URL=http://localhost:3001
REACT_APP_POLYGON_RPC_URL=https://rpc-mumbai.maticvigil.com/
REACT_APP_CONTRACT_ADDRESS=<deployed_contract_address>
REACT_APP_IPFS_GATEWAY=https://gateway.pinata.cloud/ipfs/
REACT_APP_CHAIN_ID=80001
```

#### Backend (.env)
```
PORT=3001
NODE_ENV=development
POLYGON_RPC_URL=https://rpc-mumbai.maticvigil.com/
PRIVATE_KEY=<your_private_key>
CONTRACT_ADDRESS=<deployed_contract_address>
ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
```

#### Smart Contracts (.env)  
```
POLYGON_RPC_URL=https://rpc-mumbai.maticvigil.com/
PRIVATE_KEY=<your_private_key>
ETHERSCAN_API_KEY=<your_polygonscan_api_key>
```

### 4. Deploy Smart Contracts (Optional)

For local development with Hardhat network:
```bash
cd smart-contracts
npx hardhat node  # In one terminal
npx hardhat run scripts/deploy.js --network localhost  # In another terminal
```

For Mumbai testnet deployment:
```bash
cd smart-contracts
npm run deploy:mumbai
```

### 5. Start Development Servers

```bash
# Start both frontend and backend
npm run dev

# Or start individually:
npm run dev:frontend  # Port 3000
npm run dev:backend   # Port 3001
```

## Features Overview

### ✅ Implemented Features

- **Project Registration**: Register blue carbon projects with location data
- **Smart Contract System**: ERC1155-based carbon credit tokens
- **Credit Minting/Retirement**: Mint and retire carbon credits
- **Mock MRV Integration**: Dummy satellite and biomass data
- **IPFS Storage**: Mock file and metadata storage
- **Public Dashboard**: View projects, credits, and statistics
- **Wallet Integration**: MetaMask connection (UI ready)

### 🚧 Future Enhancements

- Real IPFS integration with Pinata/Infura
- Actual satellite data integration
- Database persistence (PostgreSQL/MongoDB)  
- Advanced MRV algorithms
- Multi-signature verification
- Mobile-responsive design improvements
- Trading marketplace functionality

## API Endpoints

### Projects
- `GET /api/projects` - Get all projects
- `POST /api/projects` - Register new project
- `GET /api/projects/:id` - Get project details
- `GET /api/projects/:id/stats` - Get project statistics

### Carbon Credits
- `GET /api/credits` - Get available credits
- `POST /api/credits/mint` - Mint new credits
- `POST /api/credits/retire` - Retire credits

### MRV Data  
- `GET /api/mrv/satellite/:projectId` - Get satellite data
- `GET /api/mrv/biomass/:projectId` - Get biomass measurements
- `POST /api/mrv/verify/:projectId` - Verify MRV data

### IPFS Storage
- `POST /api/ipfs/upload` - Upload file to IPFS
- `POST /api/ipfs/upload-json` - Upload JSON to IPFS
- `GET /api/ipfs/:hash` - Retrieve file by hash

## Smart Contract Functions

### Project Management
- `registerProject()` - Register a new blue carbon project
- `verifyProject()` - Verify project for credit issuance
- `updateMRVData()` - Update monitoring data

### Carbon Credits
- `mintCredits()` - Issue carbon credits for verified projects
- `retireCredits()` - Permanently retire credits for offsets
- `balanceOf()` - Check credit balance

## Testing

```bash
# Test smart contracts
cd smart-contracts
npx hardhat test

# Test backend (when implemented)
cd backend  
npm test
```

## Troubleshooting

### Common Issues

1. **MetaMask not connecting**: Ensure you're on the correct network (Polygon Mumbai)
2. **Transaction failures**: Check you have enough MATIC for gas fees
3. **API errors**: Verify backend is running on port 3001
4. **Contract interaction failures**: Ensure contract is deployed and address is correct

### Network Configuration

Add Polygon Mumbai to MetaMask:
- Network Name: Mumbai Testnet
- RPC URL: https://rpc-mumbai.maticvigil.com/
- Chain ID: 80001
- Currency Symbol: MATIC
- Block Explorer: https://mumbai.polygonscan.com/

### Getting Test MATIC

Get free test MATIC from:
- https://faucet.polygon.technology/
- https://mumbaifaucet.com/

## Production Deployment

### Frontend (Vercel/Netlify)
```bash
cd frontend
npm run build
# Deploy dist/ folder
```

### Backend (Railway/Render)  
```bash
cd backend
npm run build
# Deploy with start command: npm start
```

### Smart Contracts
```bash
cd smart-contracts
npm run deploy:polygon  # For mainnet
```

## Security Considerations

⚠️ **Important**: This is an MVP for demonstration purposes.

For production use:
- Conduct security audit of smart contracts
- Implement proper access controls  
- Use secure key management
- Add rate limiting to APIs
- Validate all inputs
- Use HTTPS everywhere
- Regular dependency updates

## Support

For questions or issues:
1. Check the documentation
2. Review existing GitHub issues
3. Create a new issue with detailed information

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests where applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details.
