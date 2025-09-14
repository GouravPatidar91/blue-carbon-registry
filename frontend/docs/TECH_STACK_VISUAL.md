# 🏗️ Blue Carbon Registry - Tech Stack Visual Architecture

## 📊 ASCII Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           BLUE CARBON REGISTRY TECH STACK                       │
└─────────────────────────────────────────────────────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────────────────┐
│                                 FRONTEND LAYER                                        │
├─────────────────┬─────────────────┬─────────────────┬─────────────────┬──────────────┤
│   React 18.x    │   TypeScript    │  Tailwind CSS   │ React Router v6 │ Custom Hooks │
│   🔵 Core UI    │   🔷 Type Safe  │   🎨 Styling    │  🔀 Navigation  │  ⚡ Reusable │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┴──────────────┘
           │                 │                 │                 │               │
           ▼                 ▼                 ▼                 ▼               ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                              STATE MANAGEMENT                                         │
├─────────────────┬─────────────────┬─────────────────┬─────────────────────────────────┤
│ React Context   │ useState/Effect │ Custom Events   │        Local Storage            │
│  🔵 Global      │  🔷 Component   │  🔄 Real-time   │        📦 Persist              │
└─────────────────┴─────────────────┴─────────────────┴─────────────────────────────────┘
           │                 │                 │                          │
           ▼                 ▼                 ▼                          ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                             WEB3 INTEGRATION                                          │
├─────────────────┬─────────────────┬─────────────────┬─────────────────────────────────┤
│  ethers.js v6   │ MetaMask Provider│  Web3 Context   │     Contract Interfaces         │
│  🔵 Ethereum    │   🦊 Wallet     │   🔗 Bridge     │      📋 Type Safe              │
└─────────────────┴─────────────────┴─────────────────┴─────────────────────────────────┘
           │                 │                 │                          │
           ▼                 ▼                 ▼                          ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                              SERVICE LAYER                                            │
├─────────────────┬─────────────────┬─────────────────┬─────────────────┬──────────────┤
│ Credit Service  │Marketplace Svc  │ Project Service │Verifier Service │Notification  │
│  🔵 CRUD Ops    │  🛒 Trading     │  📋 Registry    │  🔐 Auth       │  📢 Events  │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┴──────────────┘
           │                 │                 │                 │               │
           ▼                 ▼                 ▼                 ▼               ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                           COMPONENT ARCHITECTURE                                       │
├─────────────────┬─────────────────┬─────────────────┬─────────────────┬──────────────┤
│ Page Components │  UI Components  │ Modal Components│Status Components│Form Components│
│  📄 Containers  │  🧩 Elements    │  🔲 Overlays    │  📊 Live Data   │ 📝 Inputs   │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┴──────────────┘
           │                 │                 │                 │               │
           ▼                 ▼                 ▼                 ▼               ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                           SMART CONTRACT LAYER                                        │
├─────────────────┬─────────────────┬─────────────────┬─────────────────┬──────────────┤
│Carbon Credits   │  ERC1155 Std    │Project Registry │Verifier Mgmt    │Credit Retire │
│  🪙 Main Logic  │  🔗 Multi-token │  📋 Projects    │  🔐 Access      │ 🔥 Burning  │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┴──────────────┘
           │                 │                 │                 │               │
           ▼                 ▼                 ▼                 ▼               ▼
┌───────────────────────────────────────────────────────────────────────────────────────┐
│                            BLOCKCHAIN NETWORK                                         │
├─────────────────┬─────────────────┬─────────────────┬─────────────────────────────────┤
│ Ethereum/Testnet│   IPFS Storage  │Transaction Pool │    Block Confirmation           │
│  ⛓️ Network     │   📦 Metadata   │  ⏳ Pending     │     ✅ Finalized               │
└─────────────────┴─────────────────┴─────────────────┴─────────────────────────────────┘

┌───────────────────────────────────────────────────────────────────────────────────────┐
│                             DEVELOPMENT & TESTING                                     │
├─────────────────┬─────────────────┬─────────────────┬─────────────────┬──────────────┤
│   npm/Node.js   │Create React App │ ESLint/Prettier │TypeScript Comp  │Testing Panel │
│   📦 Package    │  🔧 Build Tool  │  🧹 Quality     │  🔷 Compile     │ 🧪 E2E Test │
└─────────────────┴─────────────────┴─────────────────┴─────────────────┴──────────────┘

DATA FLOW DIRECTION:
User Input → Frontend → State Management → Web3 → Services → Components → Smart Contracts → Blockchain
     ↑                                                                                        ↓
Event System ←── Real-time Updates ←── Component Updates ←── Blockchain Events ←──────────────┘
```

## 🔗 Component Connections

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           COMPONENT INTERACTION MAP                              │
└─────────────────────────────────────────────────────────────────────────────────┘

USER INTERFACES:
├── Dashboard          ──→  Project Service     ──→  Smart Contracts
├── Marketplace        ──→  Marketplace Service ──→  Credit Contract
├── Verifier Panel     ──→  Verifier Service    ──→  Verification Logic
├── Project Registry   ──→  Project Service     ──→  Project Storage
└── Testing Panel      ──→  Test Utilities      ──→  All Services

REAL-TIME EVENT FLOW:
Credit Minting ─────→ Notification Service ─────→ Marketplace Updates
     │                        │                         │
     ▼                        ▼                         ▼
Purchase Events ────→  Event Broadcasting  ────→  Portfolio Updates  
     │                        │                         │
     ▼                        ▼                         ▼
Retirement Actions ──→  Live Notifications ────→  Activity Feed

AUTHENTICATION FLOW:
Wallet Connect ──→ Web3 Context ──→ User Role Detection ──→ Component Access Control
      │                  │                   │                        │
      ▼                  ▼                   ▼                        ▼
   MetaMask         Smart Contract     Authorization        Conditional Rendering
```

## 📱 User Journey Visual

```
PROJECT DEVELOPER FLOW:
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│Connect Wallet│───▶│Submit Project│──▶│Track Status │───▶│Get Verified │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

VERIFIER FLOW:
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│Connect Wallet│───▶│Review Projects│─▶│Verify/Reject│───▶│Mint Credits │
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘

MARKETPLACE USER FLOW:
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│Connect Wallet│───▶│Browse Credits│──▶│Purchase Flow│───▶│Manage Portfolio│
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
                           │                                       │
                           ▼                                       ▼
                   ┌─────────────┐                        ┌─────────────┐
                   │Real-time    │                        │Retire Credits│
                   │Notifications│                        │Get Certificate│
                   └─────────────┘                        └─────────────┘
```

## 🎯 Key Technology Integration Points

### Frontend ↔ Blockchain Connection:
```
React Components
      ↕️
Web3 Context (ethers.js)
      ↕️ 
Smart Contract Interface
      ↕️
Ethereum Network
```

### Real-time Event System:
```
User Action → Service Layer → Event Emission → Component Updates → UI Refresh
```

### State Management Flow:
```
User Input → useState → Context API → Component Re-render → UI Update
                ↕️                           ↕️
        Custom Events ←→ Notification Service ←→ Real-time Sync
```

## 🔧 Technology Choices Explained

| Technology | Why Chosen | Benefits |
|------------|------------|----------|
| **React 18.x** | Modern UI library | Component reusability, hooks, performance |
| **TypeScript** | Type safety | Fewer runtime errors, better IDE support |
| **ethers.js** | Ethereum integration | Mature, well-documented, type-safe |
| **Tailwind CSS** | Utility-first styling | Rapid development, consistent design |
| **Context API** | State management | Built-in, lightweight, no extra dependencies |
| **Custom Events** | Real-time updates | Efficient cross-component communication |
| **ERC1155** | Smart contract standard | Multi-token support, gas efficiency |

## 🚀 Deployment Architecture

```
Development Environment:
├── Local React Dev Server (localhost:3000)
├── Local Blockchain (Hardhat/Ganache)
├── MetaMask Browser Extension
└── IPFS Local Node (optional)

Production Environment:
├── Static File Hosting (Vercel/Netlify)
├── Ethereum Mainnet/L2
├── IPFS Distributed Storage
└── CDN for Assets
```
