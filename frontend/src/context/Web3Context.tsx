import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { ethers } from 'ethers';
import { connectWallet, getProvider, getContract } from '../utils/web3';

interface Web3ContextType {
  account: string | null;
  provider: ethers.BrowserProvider | null;
  signer: ethers.Signer | null;
  contract: ethers.Contract | null;
  isConnecting: boolean;
  isConnected: boolean;
  error: string | null;
  connect: () => Promise<void>;
  disconnect: () => void;
}

const Web3Context = createContext<Web3ContextType | undefined>(undefined);

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (context === undefined) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

interface Web3ProviderProps {
  children: ReactNode;
}

export const Web3Provider: React.FC<Web3ProviderProps> = ({ children }) => {
  const [account, setAccount] = useState<string | null>(null);
  const [provider, setProvider] = useState<ethers.BrowserProvider | null>(null);
  const [signer, setSigner] = useState<ethers.Signer | null>(null);
  const [contract, setContract] = useState<ethers.Contract | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConnected = !!account;

  const connect = async () => {
    try {
      setIsConnecting(true);
      setError(null);
      
      console.log('🔌 Attempting to connect wallet...');
      
      // Check if MetaMask is installed
      if (!window.ethereum) {
        throw new Error('MetaMask not installed. Please install MetaMask to continue.');
      }
      
      console.log('🦊 MetaMask detected, requesting connection...');
      
      const walletInfo = await connectWallet();
      console.log('✅ Wallet connected:', walletInfo.address);
      
      setAccount(walletInfo.address);
      setProvider(walletInfo.provider);
      setSigner(walletInfo.signer);
      
      // Create contract instance with signer
      console.log('📄 Creating contract instance...');
      const contractInstance = getContract(walletInfo.signer);
      setContract(contractInstance);
      
      // Test contract connection
      try {
        const contractAddress = await contractInstance.getAddress();
        console.log('✅ Contract connected at:', contractAddress);
        
        // Test a simple read operation
        const version = await contractInstance.VERSION();
        console.log('✅ Contract version:', version);
      } catch (contractError) {
        console.warn('⚠️ Contract connection issue:', contractError);
        // Don't throw here, let the UI handle contract errors gracefully
      }
      
      // Store connection in localStorage
      localStorage.setItem('walletConnected', 'true');
      console.log('🎉 Wallet connection complete!');
      
    } catch (err: any) {
      const errorMessage = err.message || 'Failed to connect wallet';
      setError(errorMessage);
      console.error('❌ Connection error:', err);
      
      // Provide helpful error messages
      if (errorMessage.includes('rejected')) {
        setError('Connection cancelled. Please try connecting again.');
      } else if (errorMessage.includes('network')) {
        setError('Network error. Please ensure you\'re on the Hardhat Local Network (Chain ID: 1337).');
      }
    } finally {
      setIsConnecting(false);
    }
  };

  const disconnect = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setContract(null);
    setError(null);
    localStorage.removeItem('walletConnected');
  };

  // Auto-connect if previously connected
  useEffect(() => {
    const autoConnect = async () => {
      if (localStorage.getItem('walletConnected') === 'true' && window.ethereum) {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts.length > 0) {
            await connect();
          }
        } catch (error) {
          console.error('Auto-connect failed:', error);
        }
      }
    };

    autoConnect();
  }, []);

  // Listen for account changes
  useEffect(() => {
    if (window.ethereum) {
      const handleAccountsChanged = (accounts: string[]) => {
        if (accounts.length === 0) {
          disconnect();
        } else if (accounts[0] !== account) {
          // Reconnect with new account
          connect();
        }
      };

      const handleChainChanged = () => {
        // Reload the page when chain changes
        window.location.reload();
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        if (window.ethereum) {
          window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
          window.ethereum.removeListener('chainChanged', handleChainChanged);
        }
      };
    }
  }, [account]);

  const value: Web3ContextType = {
    account,
    provider,
    signer,
    contract,
    isConnecting,
    isConnected,
    error,
    connect,
    disconnect,
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
};
