import React from 'react';
import { Link } from 'react-router-dom';
import { useWeb3 } from '../context/Web3Context';

const Header: React.FC = () => {
  const { account, isConnected, isConnecting, error, connect, disconnect } = useWeb3();

  const truncateAddress = (address: string) => {
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  return (
    <header className="bg-blue-carbon-800 text-white shadow-lg">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center py-4">
          <div className="flex items-center space-x-4">
            <Link to="/" className="text-2xl font-bold text-ocean-400">
              🌊 Blue Carbon Registry
            </Link>
            <nav className="hidden md:flex space-x-6">
              <Link 
                to="/" 
                className="hover:text-ocean-400 transition-colors"
              >
                Dashboard
              </Link>
              <Link 
                to="/projects" 
                className="hover:text-ocean-400 transition-colors"
              >
                Projects
              </Link>
              <Link 
                to="/marketplace" 
                className="hover:text-ocean-400 transition-colors"
              >
                🌍 Marketplace
              </Link>
              <Link 
                to="/credits" 
                className="hover:text-ocean-400 transition-colors"
              >
                Carbon Credits
              </Link>
              <Link 
                to="/verifier" 
                className="hover:text-ocean-400 transition-colors"
              >
                🔐 Verifier Panel
              </Link>
              <Link 
                to="/testing" 
                className="hover:text-ocean-400 transition-colors"
              >
                🧪 Testing
              </Link>
            </nav>
          </div>
          
          <div className="flex items-center space-x-4">
            {error && (
              <div className="text-red-300 text-sm">
                {error}
              </div>
            )}
            {isConnected ? (
              <div className="flex items-center space-x-2">
                <div className="bg-blue-carbon-700 px-4 py-2 rounded-lg">
                  <span className="text-sm">
                    {truncateAddress(account!)}
                  </span>
                </div>
                <button
                  onClick={disconnect}
                  className="text-red-300 hover:text-red-400 text-sm"
                >
                  Disconnect
                </button>
              </div>
            ) : (
              <button
                onClick={connect}
                disabled={isConnecting}
                className="bg-ocean-500 hover:bg-ocean-600 disabled:bg-gray-500 px-4 py-2 rounded-lg transition-colors font-medium"
              >
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};

export default Header;
