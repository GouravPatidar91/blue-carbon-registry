import React from 'react';
import { useWeb3 } from '../context/Web3Context';

const WalletConnectionTest: React.FC = () => {
  const { account, contract, isConnecting, isConnected, error, connect } = useWeb3();

  const testContractConnection = async () => {
    if (!contract) {
      console.error('No contract instance available');
      return;
    }

    try {
      console.log('🧪 Testing contract connection...');
      
      // Test basic contract functions
      const address = await contract.getAddress();
      console.log('📍 Contract Address:', address);
      
      const version = await contract.VERSION();
      console.log('📦 Contract Version:', version);
      
      const owner = await contract.owner();
      console.log('👑 Contract Owner:', owner);
      
      // Test if current account is a verifier
      if (account) {
        const isVerifier = await contract.verifiers(account);
        console.log('🔐 Current account is verifier:', isVerifier);
      }
      
      console.log('✅ Contract connection test passed!');
    } catch (err) {
      console.error('❌ Contract connection test failed:', err);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <h3 className="text-lg font-semibold text-gray-900 mb-4">
        🔧 Wallet Connection Test
      </h3>
      
      <div className="space-y-4">
        {/* Connection Status */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="p-3 bg-gray-50 rounded">
            <strong>Connection Status:</strong>
            <span className={`ml-2 px-2 py-1 rounded text-sm ${
              isConnected 
                ? 'bg-green-100 text-green-800' 
                : 'bg-red-100 text-red-800'
            }`}>
              {isConnected ? '✅ Connected' : '❌ Disconnected'}
            </span>
          </div>
          
          <div className="p-3 bg-gray-50 rounded">
            <strong>Account:</strong>
            <div className="text-sm text-gray-600 mt-1">
              {account ? `${account.slice(0, 8)}...${account.slice(-6)}` : 'Not connected'}
            </div>
          </div>
        </div>

        {/* Error Display */}
        {error && (
          <div className="p-3 bg-red-50 border border-red-200 rounded">
            <strong className="text-red-800">Error:</strong>
            <div className="text-sm text-red-600 mt-1">{error}</div>
          </div>
        )}

        {/* Contract Status */}
        {contract && (
          <div className="p-3 bg-blue-50 border border-blue-200 rounded">
            <strong className="text-blue-800">Contract:</strong>
            <div className="text-sm text-blue-600 mt-1">
              ✅ Contract instance loaded
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex space-x-4">
          {!isConnected ? (
            <button
              onClick={connect}
              disabled={isConnecting}
              className={`px-4 py-2 rounded-md font-medium transition-colors ${
                isConnecting
                  ? 'bg-gray-400 text-white cursor-not-allowed'
                  : 'bg-blue-600 hover:bg-blue-700 text-white'
              }`}
            >
              {isConnecting ? '🔄 Connecting...' : '🦊 Connect MetaMask'}
            </button>
          ) : (
            <button
              onClick={testContractConnection}
              className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium transition-colors"
            >
              🧪 Test Contract
            </button>
          )}
        </div>

        {/* Setup Instructions */}
        <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded">
          <h4 className="font-semibold text-yellow-800 mb-2">
            📋 Setup Instructions
          </h4>
          <div className="text-sm text-yellow-700 space-y-1">
            <p><strong>1.</strong> Add Hardhat network to MetaMask:</p>
            <ul className="ml-4 list-disc">
              <li>Network Name: <code>Hardhat Local Network</code></li>
              <li>RPC URL: <code>http://127.0.0.1:8545</code></li>
              <li>Chain ID: <code>1337</code></li>
              <li>Currency: <code>ETH</code></li>
            </ul>
            <p><strong>2.</strong> Import test account with private key:</p>
            <code className="bg-yellow-100 px-2 py-1 rounded text-xs">
              0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80
            </code>
            <p className="text-xs text-yellow-600 mt-2">
              ⚠️ This is a public test key - never use on mainnet!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WalletConnectionTest;
