import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { 
  checkVerifierStatus, 
  verifyProject, 
  getPendingProjects, 
  getAllProjects, 
  addVerifier,
  updateProjectStatus,
  getAvailableStatusChanges,
  getStatusName,
  VerifierInfo 
} from '../services/verifierService';
import { Project, getStatusText, getStatusColor } from '../services/projectService';
import { mintCredits } from '../services/creditService';
import StatusChangeModal from '../components/StatusChangeModal';
import StatusHistory from '../components/StatusHistory';
import { emitCreditMinted } from '../services/notificationService';

const VerifierPanel: React.FC = () => {
  const { contract, isConnected, account, connect } = useWeb3();
  const [verifierInfo, setVerifierInfo] = useState<VerifierInfo | null>(null);
  const [pendingProjects, setPendingProjects] = useState<Project[]>([]);
  const [allProjects, setAllProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [isMinting, setIsMinting] = useState(false);
  const [actionStatus, setActionStatus] = useState<'success' | 'error' | null>(null);
  const [actionMessage, setActionMessage] = useState('');
  const [newVerifierAddress, setNewVerifierAddress] = useState('');
  const [isAddingVerifier, setIsAddingVerifier] = useState(false);
  const [mintAmount, setMintAmount] = useState(1000);
  const [mintVintage, setMintVintage] = useState(new Date().getFullYear());
  
  // Status change modal state
  const [statusChangeModal, setStatusChangeModal] = useState<{
    isOpen: boolean;
    project: Project | null;
    newStatus: number;
  }>({ isOpen: false, project: null, newStatus: 0 });
  const [isChangingStatus, setIsChangingStatus] = useState(false);
  
  // Status history modal state
  const [statusHistoryModal, setStatusHistoryModal] = useState<{
    isOpen: boolean;
    project: Project | null;
  }>({ isOpen: false, project: null });

  useEffect(() => {
    if (contract && account) {
      loadVerifierData();
    }
  }, [contract, account]);

  const loadVerifierData = async () => {
    if (!contract || !account) return;
    
    setIsLoading(true);
    try {
      // Check verifier status
      const verifierStatus = await checkVerifierStatus(contract, account);
      setVerifierInfo(verifierStatus);
      
      if (verifierStatus.isVerifier) {
        // Load pending projects
        const pending = await getPendingProjects(contract);
        setPendingProjects(pending);
        
        // Load all projects
        const all = await getAllProjects(contract);
        setAllProjects(all);
      }
    } catch (error) {
      console.error('Error loading verifier data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyProject = async (project: Project) => {
    if (!contract) return;
    
    setIsVerifying(true);
    setActionStatus(null);
    
    try {
      await verifyProject(contract, project.id);
      setActionStatus('success');
      setActionMessage(`Project "${project.name}" has been verified successfully!`);
      
      // Reload data
      await loadVerifierData();
    } catch (error: any) {
      setActionStatus('error');
      setActionMessage(`Failed to verify project: ${error.message}`);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleMintCredits = async (project: Project) => {
    if (!contract || !account) return;
    
    setIsMinting(true);
    setActionStatus(null);
    
    try {
      // Mint credits with configurable amount and vintage
      const txHash = await mintCredits(contract, project.id, mintAmount, mintVintage, account);
      setActionStatus('success');
      setActionMessage(
        `✅ ${mintAmount.toLocaleString()} carbon credits minted for project "${project.name}"! ` +
        `These credits are now available in the marketplace for purchase. ` +
        `Transaction: ${txHash}`
      );
      
      // Reload verifier data
      await loadVerifierData();
      
      // Emit credit minted event using notification service
      emitCreditMinted({
        projectId: project.id,
        projectName: project.name,
        amount: mintAmount,
        vintage: mintVintage,
        txHash,
        minter: account
      });
      
    } catch (error: any) {
      setActionStatus('error');
      setActionMessage(`Failed to mint credits: ${error.message}`);
    } finally {
      setIsMinting(false);
    }
  };

  const handleAddVerifier = async () => {
    if (!contract || !newVerifierAddress.trim()) return;
    
    setIsAddingVerifier(true);
    setActionStatus(null);
    
    try {
      await addVerifier(contract, newVerifierAddress.trim());
      setActionStatus('success');
      setActionMessage(`Verifier ${newVerifierAddress} has been added successfully!`);
      setNewVerifierAddress('');
    } catch (error: any) {
      setActionStatus('error');
      setActionMessage(`Failed to add verifier: ${error.message}`);
    } finally {
      setIsAddingVerifier(false);
    }
  };
  
  const handleStatusChangeRequest = (project: Project, newStatus: number) => {
    setStatusChangeModal({
      isOpen: true,
      project,
      newStatus
    });
  };
  
  const handleStatusChangeConfirm = async (reason: string) => {
    if (!contract || !statusChangeModal.project) return;
    
    setIsChangingStatus(true);
    setActionStatus(null);
    
    try {
      await updateProjectStatus(contract, statusChangeModal.project.id, statusChangeModal.newStatus);
      
      // Store the reason in local state or could be enhanced to store on-chain
      console.log(`Status change reason: ${reason}`);
      
      setActionStatus('success');
      setActionMessage(
        `Project "${statusChangeModal.project.name}" status changed to ${getStatusName(statusChangeModal.newStatus)}. Reason: ${reason}`
      );
      
      // Close modal and reload data
      setStatusChangeModal({ isOpen: false, project: null, newStatus: 0 });
      await loadVerifierData();
      
    } catch (error: any) {
      setActionStatus('error');
      setActionMessage(`Failed to change status: ${error.message}`);
    } finally {
      setIsChangingStatus(false);
    }
  };
  
  const handleStatusChangeCancel = () => {
    setStatusChangeModal({ isOpen: false, project: null, newStatus: 0 });
  };
  
  const handleShowStatusHistory = (project: Project) => {
    setStatusHistoryModal({ isOpen: true, project });
  };
  
  const handleCloseStatusHistory = () => {
    setStatusHistoryModal({ isOpen: false, project: null });
  };

  if (!isConnected) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-6xl mb-4">🔐</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Verifier Panel
          </h1>
          <p className="text-gray-600 mb-6">
            Connect your wallet to access the verifier panel and manage project verifications.
          </p>
          <button
            onClick={connect}
            className="bg-blue-carbon-600 hover:bg-blue-carbon-700 px-6 py-3 rounded-md text-white font-medium"
          >
            Connect Wallet
          </button>
        </div>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-4xl mb-4">🔄</div>
          <p className="text-gray-600">Loading verifier data...</p>
        </div>
      </div>
    );
  }

  if (!verifierInfo?.isVerifier) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-8 text-center">
          <div className="text-6xl mb-4">⚠️</div>
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Access Denied
          </h1>
          <p className="text-gray-600 mb-4">
            Your wallet address is not authorized as a verifier.
          </p>
          <div className="bg-gray-50 border border-gray-200 rounded-md p-4">
            <p className="text-sm text-gray-700">
              <strong>Your Address:</strong> {account}
            </p>
            <p className="text-sm text-gray-700 mt-2">
              Contact the contract owner to become a verifier.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg p-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold mb-2">
              🔐 Verifier Panel
            </h1>
            <p className="text-xl opacity-90">
              Review and verify blue carbon projects
            </p>
          </div>
          <div className="text-right">
            <div className="bg-white bg-opacity-20 px-4 py-2 rounded-lg">
              <p className="text-sm opacity-75">Your Status</p>
              <p className="font-bold">
                {verifierInfo.isOwner ? '👑 Owner & Verifier' : '✅ Authorized Verifier'}
              </p>
            </div>
          </div>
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

      {/* Pending Projects */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">
            📋 Pending Projects ({pendingProjects.length})
          </h2>
          <button
            onClick={loadVerifierData}
            disabled={isLoading}
            className="bg-blue-100 hover:bg-blue-200 px-4 py-2 rounded-md text-blue-800 text-sm"
          >
            🔄 Refresh
          </button>
        </div>

        {pendingProjects.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <div className="text-4xl mb-4">✨</div>
            <p>No pending projects to review</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pendingProjects.map((project) => (
              <div key={project.id} className="border border-gray-200 rounded-lg p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {project.name}
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-gray-600">
                      <div>
                        <p><strong>Project ID:</strong> {project.id}</p>
                        <p><strong>Ecosystem:</strong> {project.ecosystemType}</p>
                        <p><strong>Location:</strong> {project.location}</p>
                        <p><strong>Area:</strong> {project.area} hectares</p>
                      </div>
                      <div>
                        <p><strong>Developer:</strong> {project.developer.slice(0, 10)}...{project.developer.slice(-8)}</p>
                        <p><strong>Contact:</strong> {project.contactEmail}</p>
                        <p><strong>Submitted:</strong> {new Date(project.createdAt * 1000).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="mt-4">
                      <p className="text-sm text-gray-700 mb-2"><strong>Description:</strong></p>
                      <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                        {project.description || 'No description provided'}
                      </p>
                    </div>
                    {project.baselineData && (
                      <div className="mt-4">
                        <p className="text-sm text-gray-700 mb-2"><strong>Baseline Data:</strong></p>
                        <p className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
                          {project.baselineData}
                        </p>
                      </div>
                    )}
                  </div>
                  
                  <div className="ml-6 flex flex-col space-y-3">
                    {/* Quick Verify Button */}
                    <button
                      onClick={() => handleVerifyProject(project)}
                      disabled={isVerifying}
                      className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 px-4 py-2 rounded-md text-white font-medium transition-colors"
                    >
                      {isVerifying ? '⏳ Verifying...' : '✅ Quick Verify'}
                    </button>
                    
                    {/* Status Change Dropdown */}
                    <div className="space-y-2">
                      <label className="block text-xs font-medium text-gray-600">
                        Change Status:
                      </label>
                      <select
                        onChange={(e) => {
                          const newStatus = parseInt(e.target.value);
                          if (newStatus >= 0) {
                            handleStatusChangeRequest(project, newStatus);
                            e.target.value = ''; // Reset dropdown
                          }
                        }}
                        className="w-full text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Select new status...</option>
                        {getAvailableStatusChanges(project.status).map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label} - {status.description}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* All Projects */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          📊 All Projects ({allProjects.length})
        </h2>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Developer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {allProjects.map((project) => (
                <tr key={project.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {project.name}
                    </div>
                    <div className="text-xs text-gray-500">
                      ID: {project.id} • {project.ecosystemType} • {project.area} hectares
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {project.developer.slice(0, 6)}...{project.developer.slice(-4)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(project.status)}`}>
                      {getStatusText(project.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <div className="flex flex-col space-y-2">
                      {/* Mint Credits Button for Verified Projects */}
                      {project.status === 1 && (
                        <div className="space-y-2">
                          <div className="text-xs text-gray-600">
                            <div className="grid grid-cols-1 gap-1">
                              <input
                                type="number"
                                value={mintAmount}
                                onChange={(e) => setMintAmount(parseInt(e.target.value) || 1000)}
                                min="1"
                                max="100000"
                                className="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                                placeholder="Amount"
                              />
                              <input
                                type="number"
                                value={mintVintage}
                                onChange={(e) => setMintVintage(parseInt(e.target.value) || new Date().getFullYear())}
                                min="2020"
                                max={new Date().getFullYear() + 1}
                                className="w-full px-2 py-1 border border-gray-300 rounded text-xs"
                                placeholder="Vintage Year"
                              />
                            </div>
                          </div>
                          <button
                            onClick={() => handleMintCredits(project)}
                            disabled={isMinting}
                            className="w-full bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 px-3 py-1 rounded text-white text-xs"
                          >
                            {isMinting ? '⏳ Minting...' : `🚙 Mint ${mintAmount.toLocaleString()} Credits`}
                          </button>
                        </div>
                      )}
                      
                      {/* View History Button */}
                      <button
                        onClick={() => handleShowStatusHistory(project)}
                        className="bg-gray-100 hover:bg-gray-200 px-3 py-1 rounded text-gray-700 text-xs font-medium"
                      >
                        📋 View History
                      </button>
                      
                      {/* Status Change Dropdown */}
                      <select
                        onChange={(e) => {
                          const newStatus = parseInt(e.target.value);
                          if (newStatus >= 0) {
                            handleStatusChangeRequest(project, newStatus);
                            e.target.value = ''; // Reset dropdown
                          }
                        }}
                        className="text-xs px-2 py-1 border border-gray-300 rounded focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                      >
                        <option value="">Change status...</option>
                        {getAvailableStatusChanges(project.status).map((status) => (
                          <option key={status.value} value={status.value}>
                            {status.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Admin Actions (Only for Owner) */}
      {verifierInfo.isOwner && (
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">
            👑 Owner Actions
          </h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Add New Verifier
              </label>
              <div className="flex space-x-4">
                <input
                  type="text"
                  value={newVerifierAddress}
                  onChange={(e) => setNewVerifierAddress(e.target.value)}
                  placeholder="0x..."
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                />
                <button
                  onClick={handleAddVerifier}
                  disabled={isAddingVerifier || !newVerifierAddress.trim()}
                  className="bg-purple-600 hover:bg-purple-700 disabled:bg-gray-400 px-6 py-2 rounded-md text-white font-medium"
                >
                  {isAddingVerifier ? '⏳ Adding...' : '➕ Add Verifier'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {/* Status Change Modal */}
      <StatusChangeModal
        isOpen={statusChangeModal.isOpen}
        onClose={handleStatusChangeCancel}
        onConfirm={handleStatusChangeConfirm}
        project={statusChangeModal.project}
        newStatus={statusChangeModal.newStatus}
        isChanging={isChangingStatus}
      />
      
      {/* Status History Modal */}
      {statusHistoryModal.isOpen && statusHistoryModal.project && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex justify-between items-center">
              <h3 className="text-lg font-semibold text-gray-900">
                Project Status History
              </h3>
              <button
                onClick={handleCloseStatusHistory}
                className="text-gray-400 hover:text-gray-600 text-xl"
              >
                ×
              </button>
            </div>
            <div className="p-4 overflow-y-auto">
              <StatusHistory project={statusHistoryModal.project} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default VerifierPanel;
