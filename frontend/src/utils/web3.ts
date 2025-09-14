import { ethers } from 'ethers';
import BlueCarbonRegistryABI from '../contracts/BlueCarbonRegistry.json';

// Contract configuration
const CONTRACT_ADDRESS = process.env.REACT_APP_CONTRACT_ADDRESS || '0x5FbDB2315678afecb367f032d93F642f64180aa3';
const RPC_URL = process.env.REACT_APP_POLYGON_RPC_URL || 'http://127.0.0.1:8545';
const CHAIN_ID = parseInt(process.env.REACT_APP_CHAIN_ID || '1337');

// Initialize provider
export const getProvider = () => {
  if (window.ethereum) {
    return new ethers.BrowserProvider(window.ethereum);
  } else {
    return new ethers.JsonRpcProvider(RPC_URL);
  }
};

// Get signer (for transactions)
export const getSigner = async () => {
  if (!window.ethereum) {
    throw new Error('MetaMask not installed');
  }
  
  const provider = new ethers.BrowserProvider(window.ethereum);
  await provider.send("eth_requestAccounts", []);
  return provider.getSigner();
};

// Get contract instance
export const getContract = (signerOrProvider?: ethers.Signer | ethers.Provider) => {
  const providerOrSigner = signerOrProvider || getProvider();
  return new ethers.Contract(CONTRACT_ADDRESS, BlueCarbonRegistryABI.abi, providerOrSigner);
};

// Connect wallet
export const connectWallet = async () => {
  if (!window.ethereum) {
    throw new Error('MetaMask not installed');
  }
  
  try {
    await window.ethereum.request({ method: 'eth_requestAccounts' });
    
    // Switch to the correct network if needed
    await switchToNetwork();
    
    const provider = new ethers.BrowserProvider(window.ethereum);
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    
    return {
      address,
      provider,
      signer
    };
  } catch (error) {
    console.error('Failed to connect wallet:', error);
    throw error;
  }
};

// Switch to correct network
export const switchToNetwork = async () => {
  if (!window.ethereum) return;
  
  try {
    console.log(`Switching to network with Chain ID: ${CHAIN_ID} (0x${CHAIN_ID.toString(16)})`);
    
    await window.ethereum.request({
      method: 'wallet_switchEthereumChain',
      params: [{ chainId: `0x${CHAIN_ID.toString(16)}` }],
    });
    
    console.log('Successfully switched to Hardhat network');
  } catch (switchError: any) {
    console.log('Network switch error:', switchError);
    
    // Network doesn't exist, add it
    if (switchError.code === 4902) {
      try {
        console.log('Adding Hardhat network to MetaMask...');
        
        await window.ethereum.request({
          method: 'wallet_addEthereumChain',
          params: [
            {
              chainId: `0x${CHAIN_ID.toString(16)}`,
              chainName: 'Hardhat Local Network',
              nativeCurrency: {
                name: 'ETH',
                symbol: 'ETH',
                decimals: 18,
              },
              rpcUrls: [RPC_URL],
              blockExplorerUrls: null,
            },
          ],
        });
        
        console.log('Successfully added Hardhat network');
      } catch (addError) {
        console.error('Failed to add Hardhat network:', addError);
        throw new Error('Please manually add the Hardhat network (Chain ID: 1337, RPC: http://127.0.0.1:8545) to MetaMask');
      }
    } else {
      console.error('Network switch failed:', switchError);
      throw new Error(`Failed to switch to Hardhat network: ${switchError.message}`);
    }
  }
};

// Format coordinates for smart contract (multiply by 1e6 for precision)
export const formatCoordinates = (lat: number, lng: number) => {
  return {
    latitude: Math.floor(lat * 1000000),
    longitude: Math.floor(lng * 1000000)
  };
};

// Format area for smart contract (multiply by 100 for precision)
export const formatArea = (area: number) => {
  return Math.floor(area * 100);
};

// Parse coordinates from smart contract
export const parseCoordinates = (lat: bigint, lng: bigint) => {
  return {
    latitude: Number(lat) / 1000000,
    longitude: Number(lng) / 1000000
  };
};

// Parse area from smart contract
export const parseArea = (area: bigint) => {
  return Number(area) / 100;
};

// Get transaction status
export const waitForTransaction = async (txHash: string) => {
  const provider = getProvider();
  const receipt = await provider.waitForTransaction(txHash);
  return receipt;
};
