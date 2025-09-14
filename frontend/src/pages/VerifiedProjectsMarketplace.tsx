import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import axios from 'axios';

interface VerifiedProject {
  id: number;
  name: string;
  ecosystemType: string;
  location: string;
  latitude: number;
  longitude: number;
  area: number;
  description: string;
  developer: string;
  status: number;
  createdAt: string;
  totalCreditsAvailable: number;
  lowestPrice: number;
  vintages: number[];
}

interface CreditListing {
  tokenId: number;
  listingId: string;
  projectId: number;
  projectName: string;
  projectType: string;
  location: string;
  vintage: number;
  seller: string;
  availableAmount: number;
  totalAmount: number;
  pricePerCredit: number;
  listedAt: string;
  status: 'active' | 'sold' | 'cancelled';
}

const VerifiedProjectsMarketplace: React.FC = () => {
  const { isConnected, account, connect, contract } = useWeb3();
  const [verifiedProjects, setVerifiedProjects] = useState<VerifiedProject[]>([]);
  const [selectedProject, setSelectedProject] = useState<VerifiedProject | null>(null);
  const [projectCredits, setProjectCredits] = useState<CreditListing[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [actionStatus, setActionStatus] = useState<'success' | 'error' | null>(null);
  const [actionMessage, setActionMessage] = useState('');
  const [filter, setFilter] = useState<{
    ecosystemType: string;
    minPrice: string;
    maxPrice: string;
  }>({
    ecosystemType: '',
    minPrice: '',
    maxPrice: ''
  });

  const API_BASE_URL = process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001';

  const loadVerifiedProjects = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filter.ecosystemType) params.append('projectType', filter.ecosystemType);
      if (filter.minPrice) params.append('minPrice', filter.minPrice);
      if (filter.maxPrice) params.append('maxPrice', filter.maxPrice);

      // Try the new marketplace endpoint, but handle failures gracefully
      let response;
      try {
        response = await axios.get(`${API_BASE_URL}/api/projects/marketplace/available?${params.toString()}`);
      } catch (error) {
        console.warn('Marketplace API failed, showing empty state:', error);
        setVerifiedProjects([]);
        return;
      }
      
      if (response.data.success) {
        setVerifiedProjects(response.data.data);
      } else {
        throw new Error(response.data.error || 'Failed to fetch verified projects');
      }
    } catch (error: any) {
      console.error('Error loading verified projects:', error);
      setActionStatus('error');
      setActionMessage(`Failed to load verified projects: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const loadProjectCredits = async (projectId: number) => {
    if (!projectId) return;

    try {
      const response = await axios.get(`${API_BASE_URL}/api/marketplace/listings?projectId=${projectId}`);
      
      if (response.data.success) {
        const filteredCredits = response.data.data.filter((credit: CreditListing) => 
          credit.projectId === projectId && credit.status === 'active'
        );
        setProjectCredits(filteredCredits);
      } else {
        throw new Error(response.data.error || 'Failed to fetch project credits');
      }
    } catch (error: any) {
      console.error('Error loading project credits:', error);
      setActionStatus('error');
      setActionMessage(`Failed to load project credits: ${error.message}`);
    }
  };

  useEffect(() => {
    loadVerifiedProjects();
  }, [filter]);

  useEffect(() => {
    if (selectedProject) {
      loadProjectCredits(selectedProject.id);
    }
  }, [selectedProject]);

  const getEcosystemIcon = (type: string) => {
    switch (type.toLowerCase()) {
      case 'mangroves': return '🌿';
      case 'seagrass': return '🌊';
      case 'salt-marshes': return '🌱';
      default: return '🌍';
    }
  };

  const getStatusColor = (status: number) => {
    switch (status) {
      case 1: return 'bg-green-100 text-green-800'; // Verified
      case 2: return 'bg-blue-100 text-blue-800';   // Active
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusText = (status: number) => {
    switch (status) {
      case 1: return 'Verified';
      case 2: return 'Active';
      default: return 'Unknown';
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(price);
  };

  const handlePurchaseCredit = async (listing: CreditListing) => {
    if (!isConnected) {
      await connect();
      return;
    }

    // This would redirect to the main marketplace with the specific listing
    setActionStatus('success');
    setActionMessage(`Redirecting to purchase ${listing.availableAmount} credits from ${listing.projectName}...`);
    
    // In a real implementation, you would navigate to the marketplace page or open a purchase modal
    setTimeout(() => {
      // Navigate to marketplace with specific token/project filter
      window.location.href = `/credits?tokenId=${listing.tokenId}`;
    }, 2000);
  };

  if (!isConnected) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-6xl mb-4">🌍</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Verified Projects Marketplace
          </h1>
          <p className="text-gray-600 mb-6">
            Explore verified blue carbon projects and purchase carbon credits directly from ecosystem restoration initiatives.
          </p>
          <button
            onClick={connect}
            className="bg-blue-600 hover:bg-blue-700 px-6 py-3 rounded-md text-white font-medium"
          >
            Connect Wallet to Explore
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-green-600 to-blue-600 text-white rounded-lg p-8">
        <h1 className="text-4xl font-bold mb-2">
          🌍 Verified Projects Marketplace
        </h1>
        <p className="text-xl opacity-90">
          Discover and support verified blue carbon ecosystem restoration projects
        </p>
        <div className="mt-4 text-sm opacity-75">
          Connect directly with project developers and purchase carbon credits from verified conservation efforts
        </div>
      </div>

      {/* Action Status */}
      {actionStatus === 'success' && (
        <div className="bg-green-50 border border-green-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <div className="text-green-600 text-xl">✅</div>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-green-800">Success!</h3>
              <div className="mt-2 text-sm text-green-700">
                <p>{actionMessage}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {actionStatus === 'error' && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <div className="flex-shrink-0">
              <div className="text-red-600 text-xl">❌</div>
            </div>
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">Error</h3>
              <div className="mt-2 text-sm text-red-700">
                <p>{actionMessage}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Filter Projects</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ecosystem Type
            </label>
            <select
              value={filter.ecosystemType}
              onChange={(e) => setFilter({ ...filter, ecosystemType: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">All Types</option>
              <option value="mangroves">🌿 Mangroves</option>
              <option value="seagrass">🌊 Seagrass</option>
              <option value="salt-marshes">🌱 Salt Marshes</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Min Price (USD)
            </label>
            <input
              type="number"
              value={filter.minPrice}
              onChange={(e) => setFilter({ ...filter, minPrice: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              placeholder="0.00"
              min="0"
              step="0.01"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Price (USD)
            </label>
            <input
              type="number"
              value={filter.maxPrice}
              onChange={(e) => setFilter({ ...filter, maxPrice: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              placeholder="100.00"
              min="0"
              step="0.01"
            />
          </div>
        </div>
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Projects List */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">
              Verified Projects ({verifiedProjects.length})
            </h2>
            <button
              onClick={loadVerifiedProjects}
              disabled={isLoading}
              className="bg-blue-100 hover:bg-blue-200 px-4 py-2 rounded-md text-blue-800 text-sm"
            >
              🔄 Refresh
            </button>
          </div>

          {isLoading ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">🔄</div>
              <p className="text-gray-600">Loading verified projects...</p>
            </div>
          ) : verifiedProjects.length === 0 ? (
            <div className="text-center py-8">
              <div className="text-4xl mb-4">🌍</div>
              <p className="text-gray-600">No verified projects found with the selected filters</p>
            </div>
          ) : (
            <div className="space-y-4">
              {verifiedProjects.map((project) => (
                <div
                  key={project.id}
                  className={`bg-white border rounded-lg p-6 cursor-pointer transition-all duration-200 ${
                    selectedProject?.id === project.id 
                      ? 'border-blue-500 ring-2 ring-blue-200' 
                      : 'border-gray-200 hover:border-blue-300'
                  }`}
                  onClick={() => setSelectedProject(project)}
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center space-x-3">
                      <span className="text-3xl">{getEcosystemIcon(project.ecosystemType)}</span>
                      <div>
                        <h3 className="font-semibold text-gray-900">{project.name}</h3>
                        <p className="text-sm text-gray-600">{project.location}</p>
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs rounded-full ${getStatusColor(project.status)}`}>
                      {getStatusText(project.status)}
                    </span>
                  </div>
                  
                  <p className="text-sm text-gray-600 mb-4 line-clamp-2">
                    {project.description}
                  </p>
                  
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Area</p>
                      <p className="font-medium">{project.area.toLocaleString()} hectares</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Credits Available</p>
                      <p className="font-medium">{project.totalCreditsAvailable.toLocaleString()} tCO₂e</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Starting Price</p>
                      <p className="font-medium text-green-600">{formatPrice(project.lowestPrice)}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Vintages</p>
                      <p className="font-medium">{project.vintages.join(', ')}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Project Details */}
        <div className="lg:sticky lg:top-8">
          {selectedProject ? (
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center space-x-3">
                  <span className="text-4xl">{getEcosystemIcon(selectedProject.ecosystemType)}</span>
                  <div>
                    <h3 className="text-xl font-bold text-gray-900">{selectedProject.name}</h3>
                    <p className="text-gray-600">{selectedProject.location}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 text-sm rounded-full ${getStatusColor(selectedProject.status)}`}>
                  {getStatusText(selectedProject.status)}
                </span>
              </div>

              <div className="space-y-4 mb-6">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Project Description</h4>
                  <p className="text-sm text-gray-600">{selectedProject.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-500">Developer</p>
                    <p className="font-medium">{selectedProject.developer}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Project Area</p>
                    <p className="font-medium">{selectedProject.area.toLocaleString()} ha</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Registration Date</p>
                    <p className="font-medium">{new Date(selectedProject.createdAt).toLocaleDateString()}</p>
                  </div>
                  <div>
                    <p className="text-gray-500">Ecosystem Type</p>
                    <p className="font-medium">{selectedProject.ecosystemType}</p>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-200 pt-6">
                <h4 className="font-medium text-gray-900 mb-4">Available Credits</h4>
                {projectCredits.length === 0 ? (
                  <p className="text-sm text-gray-500">Loading available credits...</p>
                ) : (
                  <div className="space-y-3">
                    {projectCredits.slice(0, 3).map((credit) => (
                      <div key={credit.listingId} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                        <div>
                          <p className="font-medium text-sm">
                            {credit.availableAmount.toLocaleString()} tCO₂e
                          </p>
                          <p className="text-xs text-gray-600">
                            Vintage {credit.vintage} • Token #{credit.tokenId}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-green-600">
                            {formatPrice(credit.pricePerCredit)}
                          </p>
                          <button
                            onClick={() => handlePurchaseCredit(credit)}
                            className="text-xs bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded-md mt-1"
                          >
                            Buy Now
                          </button>
                        </div>
                      </div>
                    ))}
                    {projectCredits.length > 3 && (
                      <button
                        onClick={() => handlePurchaseCredit(projectCredits[0])}
                        className="w-full text-center text-sm text-blue-600 hover:text-blue-800 py-2"
                      >
                        View all {projectCredits.length} available listings →
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow-md p-8 text-center">
              <div className="text-6xl mb-4">🌍</div>
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                Select a Project
              </h3>
              <p className="text-gray-600">
                Choose a verified project from the list to view details and available carbon credits.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default VerifiedProjectsMarketplace;