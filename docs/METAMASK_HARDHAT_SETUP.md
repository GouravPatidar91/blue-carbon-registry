# 🦊 MetaMask Setup Guide for Blue Carbon Registry

## 🎯 **Quick Setup Instructions**

### **Step 1: Add Hardhat Network to MetaMask**

1. **Open MetaMask** and click the network dropdown
2. **Click "Add Network"** or "Add a network manually"  
3. **Enter the following details:**

```
Network Name: Hardhat Local Network
New RPC URL: http://127.0.0.1:8545
Chain ID: 1337
Currency Symbol: ETH
Block Explorer URL: (leave empty)
```

4. **Click "Save"** to add the network
5. **Switch to "Hardhat Local Network"**

### **Step 2: Import Test Account**

1. **Click your account icon** → "Import Account"
2. **Select "Private Key"**
3. **Enter this private key:**
   ```
   0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
   ```
4. **Click "Import"**

✅ **Result**: You'll have account `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` with 10,000 ETH

---

## 🔧 **System Configuration**

### **✅ Current Setup**
- **Contract Address**: `0x5FbDB2315678afecb367f032d93F642f64180aa3`
- **Contract Owner**: `0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266` ← **Your Wallet**
- **Network**: Hardhat Local (Chain ID: 1337)
- **RPC URL**: http://127.0.0.1:8545
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001

---

## 🎯 **Testing Connection**

### **1. Verify Network Connection**
- Open http://localhost:3000
- Check that MetaMask shows "Hardhat Local Network"
- Account should show ~10,000 ETH balance

### **2. Test Wallet Connection**
- Click "Connect Wallet" on the frontend
- MetaMask should prompt to connect
- Select the imported account
- Connection should succeed

### **3. Verify Contract Interaction**
- Try viewing the marketplace
- Contract interactions should work
- No "wrong network" errors

---

## 🚨 **Troubleshooting**

### **Issue: "Wrong Network" Error**
**Solution:**
1. Ensure MetaMask is on "Hardhat Local Network"
2. Restart the frontend dev server if needed
3. Clear browser cache and refresh

### **Issue: "Cannot Connect to Network"**  
**Solution:**
1. Verify Hardhat node is running: 
   - Check for node process on port 8545
   - Restart with: `npx hardhat node`
2. Check RPC URL is exactly: `http://127.0.0.1:8545`

### **Issue: "Transaction Failed"**
**Solution:**
1. Reset MetaMask account: Settings → Advanced → Reset Account
2. Ensure you're using the correct imported account
3. Check gas settings are reasonable

### **Issue: "Contract Not Found"**
**Solution:**
1. Verify contract address in .env file
2. Redeploy contract: `node scripts/deploy-with-specific-account.js`
3. Update .env with new contract address

---

## 🔑 **Important Security Notes**

⚠️ **Test Account Warning**
- Private key `0xac0974...` is PUBLIC and well-known
- **NEVER** use this account on mainnet or with real funds
- Only use for local Hardhat testing

⚠️**Network Security**  
- Hardhat Local Network is for development only
- Transactions are FREE (no real gas costs)
- All data is lost when Hardhat node stops

---

## 🎉 **Success Indicators**

When everything is working correctly:

✅ **MetaMask Status:**
- Connected to "Hardhat Local Network"
- Account: `0xf39Fd6...92266`
- Balance: ~10,000 ETH

✅ **Frontend Status:**
- Wallet connected successfully
- Contract interactions work
- No network errors in console

✅ **Backend Status:**
- API responds at http://localhost:3001
- Database connections working

---

## 🚀 **Ready to Test!**

With this setup complete, you can:

1. **💰 Purchase Credits** - Buy carbon credits with test ETH
2. **🏪 List Credits for Sale** - Sell credits you own
3. **🔥 Retire Credits** - Permanently remove credits for climate impact
4. **📊 View Portfolio** - Track your credit holdings
5. **📈 See Live Updates** - Real-time marketplace changes

**Your Enhanced Blue Carbon Registry is now ready for full testing! 🌊🦊**
