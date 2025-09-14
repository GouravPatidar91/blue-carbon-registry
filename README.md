# Blue Carbon Registry MVP

A blockchain-based blue carbon registry for tracking and trading carbon credits from blue carbon projects (mangroves, seagrass, salt marshes). Built with React, Node.js, and Solidity smart contracts on Polygon testnet.

## 🌊 Features

- **Project Registration**: Register blue carbon projects with location and baseline data
- **Carbon Credit Minting**: Mint carbon credits based on verified MRV data
- **Credit Retirement**: Retire carbon credits for offset purposes
- **IPFS Storage**: Decentralized storage for project evidence and documentation
- **Mock MRV Integration**: Dummy satellite data for measurement, reporting, and verification
- **Public Dashboard**: View registered projects, issued credits, and retirement certificates
- **Polygon Testnet**: Deploy and interact with smart contracts on Polygon Mumbai testnet

## 🏗️ Architecture

```
blue-carbon-registry/
├── frontend/          # React + Tailwind CSS frontend
├── backend/           # Node.js Express API server
├── smart-contracts/   # Solidity contracts + Hardhat
├── docs/             # Project documentation
└── scripts/          # Deployment and utility scripts
```

## 🚀 Quick Start

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- MetaMask wallet
- Polygon Mumbai testnet MATIC tokens

### Installation

1. Clone the repository:
```bash
git clone <repository-url>
cd blue-carbon-registry
```

2. Install dependencies for all components:
```bash
# Frontend
cd frontend && npm install

# Backend
cd ../backend && npm install

# Smart Contracts
cd ../smart-contracts && npm install
```

3. Environment Setup:
```bash
# Copy environment template files
cp frontend/.env.example frontend/.env
cp backend/.env.example backend/.env
cp smart-contracts/.env.example smart-contracts/.env
```

4. Configure environment variables in each `.env` file

### Development

1. Start the backend server:
```bash
cd backend && npm run dev
```

2. Deploy smart contracts (optional for development):
```bash
cd smart-contracts && npx hardhat run scripts/deploy.js --network mumbai
```

3. Start the frontend development server:
```bash
cd frontend && npm start
```

4. Access the application at `http://localhost:3000`

## 🔧 Technology Stack

- **Frontend**: React, Tailwind CSS, Web3.js/Ethers.js
- **Backend**: Node.js, Express.js, IPFS HTTP Client
- **Blockchain**: Solidity, Hardhat, Polygon Mumbai Testnet
- **Storage**: IPFS for decentralized file storage
- **Database**: In-memory storage (can be extended to PostgreSQL/MongoDB)

## 📋 Smart Contracts

### BlueCarbonRegistry.sol
Main contract for managing carbon credit lifecycle:
- Project registration and validation
- Carbon credit minting with MRV data verification
- Credit retirement and certificate generation
- Owner and admin role management

### Deployed Contracts
- **Polygon Mumbai**: [Contract Address TBD]

## 🌍 Blue Carbon Projects

This registry supports three main types of blue carbon ecosystems:
- **Mangroves**: Coastal wetland forests
- **Seagrass Beds**: Underwater flowering plants
- **Salt Marshes**: Coastal wetlands with salt-tolerant vegetation

## 📊 MRV (Measurement, Reporting, Verification)

The system integrates mock satellite data for:
- Biomass estimation
- Area coverage monitoring
- Carbon sequestration calculations
- Project health indicators

## 🔐 Security Considerations

- Smart contract access controls and role-based permissions
- Input validation and sanitization
- Secure private key management
- IPFS content addressing for data integrity

## 🤝 Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🔗 Links

- [Polygon Network](https://polygon.technology/)
- [IPFS Documentation](https://docs.ipfs.io/)
- [Blue Carbon Initiative](https://www.thebluecarboninitiative.org/)

## 📞 Support

For questions and support, please open an issue in this repository.

---

**Note**: This is an MVP (Minimum Viable Product) designed for demonstration and development purposes. Not recommended for production use without additional security audits and testing.
