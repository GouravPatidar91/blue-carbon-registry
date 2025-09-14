# 🔄 Blue Carbon Registry - System Workflow

```mermaid
graph TD
    subgraph "User Roles"
        A[Project Developer]
        B[Verifier]
        C[Marketplace User]
        D[Credit Buyer]
        E[Credit Holder]
    end

    subgraph "Project Registration Flow"
        F[Submit Project] --> G[Project Review]
        G --> H{Verification Status}
        H -->|Approved| I[Project Verified]
        H -->|Rejected| J[Needs Revision]
        H -->|Pending| K[Under Review]
        J --> F
        K --> G
    end

    subgraph "Credit Minting Flow"
        L[Select Verified Project] --> M[Configure Minting]
        M --> N[Set Amount & Vintage]
        N --> O[Submit Mint Transaction]
        O --> P[Blockchain Confirmation]
        P --> Q[Credits Created]
        Q --> R[Real-time Notification]
    end

    subgraph "Marketplace Integration"
        S[Credits Available] --> T[Auto-refresh Listings]
        T --> U[Price Calculation]
        U --> V[Display in Marketplace]
        V --> W[Real-time Updates]
        W --> X[Purchase Available]
    end

    subgraph "Purchase Flow"
        Y[Browse Credits] --> Z[Select Credits]
        Z --> AA[Configure Purchase]
        AA --> BB[Price Protection]
        BB --> CC[Review & Confirm]
        CC --> DD{Demo Mode}
        DD -->|Yes| EE[Simulate Purchase]
        DD -->|Production| FF[Execute Transaction]
        EE --> GG[Success Confirmation]
        FF --> GG
        GG --> HH[Update Portfolio]
    end

    subgraph "Credit Retirement Flow"
        II[Select Owned Credits] --> JJ[Set Retirement Amount]
        JJ --> KK[Provide Retirement Reason]
        KK --> LL[Submit Retirement]
        LL --> MM[Permanent Burn]
        MM --> NN[Issue Certificate]
        NN --> OO[Update Records]
    end

    subgraph "Real-time Event System"
        PP[Credit Minted] --> QQ[Broadcast Event]
        RR[Credit Purchased] --> QQ
        SS[Credit Retired] --> QQ
        QQ --> TT[Update All Components]
        TT --> UU[Show Notifications]
        UU --> VV[Refresh Data]
    end

    subgraph "Verification & Authorization"
        WW[Connect Wallet] --> XX{User Role}
        XX -->|Developer| YY[Project Management]
        XX -->|Verifier| ZZ[Verification Panel]
        XX -->|User| AAA[Marketplace Access]
        ZZ --> BBB[Authorized Actions Only]
        YY --> CCC[Submit Projects Only]
        AAA --> DDD[Purchase & Retire Only]
    end

    %% User Role Connections
    A --> F
    B --> L
    C --> Y
    D --> Y
    E --> II

    %% Project Flow Connections
    I --> L
    Q --> S

    %% Marketplace Flow
    R --> W
    X --> Y

    %% Purchase Flow
    GG --> HH
    HH --> II

    %% Retirement Flow
    OO --> PP

    %% Event System
    Q --> PP
    GG --> RR
    OO --> SS
    VV --> T
    VV --> Y

    %% Authorization
    WW --> A
    WW --> B  
    WW --> C
    BBB --> L
    CCC --> F
    DDD --> Y
    DDD --> II

    %% Cross-flow connections
    S --> X
    W --> UU
    MM --> SS

    style A fill:#e1f5fe,stroke:#0277bd,stroke-width:2px
    style B fill:#f3e5f5,stroke:#7b1fa2,stroke-width:2px
    style C fill:#e8f5e8,stroke:#388e3c,stroke-width:2px
    style PP fill:#fff3e0,stroke:#f57c00,stroke-width:3px
    style QQ fill:#fff3e0,stroke:#f57c00,stroke-width:3px
    style MM fill:#ffebee,stroke:#c62828,stroke-width:2px
    style Q fill:#e8f5e8,stroke:#388e3c,stroke-width:3px
```

## 📊 System Workflow Details

### **1. Project Registration Lifecycle**

```mermaid
sequenceDiagram
    participant Dev as Project Developer
    participant UI as Frontend
    participant Contract as Smart Contract
    participant Ver as Verifier

    Dev->>UI: Submit Project Details
    UI->>Contract: Store Project Data
    Contract-->>UI: Project ID Generated
    UI-->>Dev: Confirmation & Project ID
    
    Ver->>UI: Review Pending Projects
    UI->>Contract: Get Project Details
    Contract-->>UI: Project Information
    Ver->>UI: Update Project Status
    UI->>Contract: Status Change Transaction
    Contract-->>UI: Status Updated
    UI-->>Ver: Confirmation
```

### **2. Credit Minting Process**

```mermaid
sequenceDiagram
    participant Ver as Verifier
    participant UI as Frontend
    participant Contract as Smart Contract
    participant Market as Marketplace
    participant Users as All Users

    Ver->>UI: Select Verified Project
    Ver->>UI: Configure Amount & Vintage
    UI->>Contract: Mint Credits Transaction
    Contract-->>UI: Transaction Hash
    Contract-->>Contract: Credits Created
    UI->>UI: Emit Credit Minted Event
    UI-->>Market: Auto-refresh Listings
    UI-->>Users: Real-time Notification
    UI-->>Ver: Success Confirmation
```

### **3. Marketplace Purchase Flow**

```mermaid
sequenceDiagram
    participant User as Buyer
    participant UI as Frontend
    participant Market as Marketplace Service
    participant Contract as Smart Contract
    participant Events as Event System

    User->>UI: Browse Marketplace
    UI->>Contract: Load Available Credits
    Contract-->>UI: Credit Listings
    User->>UI: Select Credits to Purchase
    UI->>UI: Open Purchase Modal
    User->>UI: Configure Purchase Details
    UI->>Market: Submit Purchase Request
    Market->>Market: Validate Purchase
    Market->>Market: Simulate Transaction (Demo)
    Market-->>UI: Purchase Success
    Market->>Events: Emit Purchase Event
    Events-->>UI: Update All Components
    UI-->>User: Success Confirmation
```

### **4. Credit Retirement Process**

```mermaid
sequenceDiagram
    participant User as Credit Holder
    participant UI as Frontend
    participant Contract as Smart Contract
    participant Events as Event System
    participant Cert as Certificate System

    User->>UI: Select Credits to Retire
    User->>UI: Specify Amount & Reason
    UI->>Contract: Retire Credits Transaction
    Contract->>Contract: Burn Credits Permanently
    Contract->>Cert: Generate Certificate
    Contract-->>UI: Transaction Confirmed
    UI->>Events: Emit Retirement Event
    Events-->>UI: Real-time Updates
    UI-->>User: Retirement Certificate
```

## 🎯 Key Workflow Features

### **Real-time Integration Points**

1. **Credit Minting** → **Marketplace Update** → **User Notifications**
2. **Purchase Events** → **Portfolio Updates** → **Activity Feed**
3. **Retirement Actions** → **Certificate Generation** → **Record Updates**

### **Authorization & Access Control**

- **Project Developers**: Can only submit and manage their projects
- **Verifiers**: Access to verification panel and credit minting
- **Marketplace Users**: Can browse, purchase, and retire credits
- **Wallet Connection**: Required for all blockchain interactions

### **Data Flow Patterns**

1. **User Actions** → **UI Components** → **Service Layer** → **Smart Contracts**
2. **Blockchain Events** → **Event System** → **Component Updates** → **User Notifications**
3. **State Changes** → **Real-time Broadcasts** → **Cross-component Sync** → **UI Refresh**

### **Error Handling & Validation**

- **Input Validation**: Client-side checks before blockchain calls
- **Transaction Verification**: Confirm successful blockchain execution
- **Fallback Mechanisms**: Demo modes for failed transactions
- **User Feedback**: Clear error messages and success confirmations

## 🔄 End-to-End Workflow Example

### **Complete Carbon Credit Lifecycle:**

```
1. Developer submits project details
   ↓
2. Verifier reviews and approves project
   ↓
3. Verifier mints credits for approved project
   ↓
4. Credits automatically appear in marketplace
   ↓
5. Users see real-time notification of new credits
   ↓
6. Buyer purchases credits through marketplace
   ↓
7. Credits added to buyer's portfolio
   ↓
8. Credit holder retires credits with reason
   ↓
9. Credits permanently burned and certificate issued
   ↓
10. All users see real-time activity updates
```

### **Real-time Event Broadcasting:**

```
Verifier Action → Credit Minted Event → Marketplace Refresh → User Notifications
Purchase Action → Purchase Event → Portfolio Update → Activity Feed
Retirement Action → Retirement Event → Certificate Issue → Record Update
```

## 🌊 System Benefits

### **For Project Developers**
- Streamlined project submission process
- Real-time status tracking
- Transparent verification workflow

### **For Verifiers**
- Efficient project review interface
- Configurable credit minting
- Immediate marketplace integration

### **For Credit Buyers**
- Live marketplace with real-time updates
- Secure purchase flow with validation
- Comprehensive portfolio management

### **For Credit Holders**
- Easy retirement process with certificates
- Transparent impact tracking
- Permanent record of environmental benefits

### **For the Platform**
- Complete audit trail of all actions
- Real-time synchronization across all users
- Scalable event-driven architecture
- Professional user experience with instant feedback
