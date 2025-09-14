import { ethers } from 'ethers';
import { Project } from './projectService';

export interface VerifierInfo {
  address: string;
  isVerifier: boolean;
  isOwner: boolean;
}

export const checkVerifierStatus = async (
  contract: ethers.Contract,
  address: string
): Promise<VerifierInfo> => {
  try {
    const isVerifier = await contract.verifiers(address);
    const owner = await contract.owner();
    const isOwner = address.toLowerCase() === owner.toLowerCase();
    
    return {
      address,
      isVerifier: isVerifier || isOwner, // Owner is always a verifier
      isOwner
    };
  } catch (error) {
    console.error('Error checking verifier status:', error);
    return {
      address,
      isVerifier: false,
      isOwner: false
    };
  }
};

export const verifyProject = async (
  contract: ethers.Contract,
  projectId: number
): Promise<string> => {
  try {
    console.log(`🔍 Verifying project ${projectId}...`);
    
    const tx = await contract.verifyProject(projectId);
    console.log('⏳ Verification transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Project verified successfully!', receipt.hash);
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error verifying project:', error);
    throw error;
  }
};

export const updateProjectStatus = async (
  contract: ethers.Contract,
  projectId: number,
  newStatus: number
): Promise<string> => {
  try {
    console.log(`🔄 Updating project ${projectId} status to ${newStatus}...`);
    
    const tx = await contract.updateProjectStatus(projectId, newStatus);
    console.log('⏳ Status update transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Project status updated successfully!', receipt.hash);
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error updating project status:', error);
    throw error;
  }
};

export const getStatusName = (status: number): string => {
  switch (status) {
    case 0: return 'Pending';
    case 1: return 'Verified';
    case 2: return 'Active';
    case 3: return 'Suspended';
    case 4: return 'Completed';
    default: return 'Unknown';
  }
};

export const getStatusDescription = (status: number): string => {
  switch (status) {
    case 0: return 'Project submitted and awaiting verification';
    case 1: return 'Project verified and ready for credit minting';
    case 2: return 'Project is active with credits minted';
    case 3: return 'Project suspended due to issues or violations';
    case 4: return 'Project completed and no longer active';
    default: return 'Status unknown';
  }
};

export const getAvailableStatusChanges = (currentStatus: number): Array<{value: number, label: string, description: string}> => {
  const allStatuses = [
    { value: 0, label: 'Pending', description: 'Reset to pending for re-review' },
    { value: 1, label: 'Verified', description: 'Approve project for credit minting' },
    { value: 2, label: 'Active', description: 'Mark as active (usually after minting)' },
    { value: 3, label: 'Suspended', description: 'Suspend due to issues or violations' },
    { value: 4, label: 'Completed', description: 'Mark project as completed' }
  ];
  
  // Return all statuses except the current one
  return allStatuses.filter(status => status.value !== currentStatus);
};

export const addVerifier = async (
  contract: ethers.Contract,
  verifierAddress: string
): Promise<string> => {
  try {
    console.log(`👤 Adding verifier: ${verifierAddress}`);
    
    const tx = await contract.addVerifier(verifierAddress);
    console.log('⏳ Add verifier transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Verifier added successfully!', receipt.hash);
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error adding verifier:', error);
    throw error;
  }
};

export const removeVerifier = async (
  contract: ethers.Contract,
  verifierAddress: string
): Promise<string> => {
  try {
    console.log(`🚫 Removing verifier: ${verifierAddress}`);
    
    const tx = await contract.removeVerifier(verifierAddress);
    console.log('⏳ Remove verifier transaction submitted:', tx.hash);
    
    const receipt = await tx.wait();
    console.log('✅ Verifier removed successfully!', receipt.hash);
    
    return tx.hash;
  } catch (error) {
    console.error('❌ Error removing verifier:', error);
    throw error;
  }
};

export const getPendingProjects = async (
  contract: ethers.Contract
): Promise<Project[]> => {
  try {
    const nextProjectId = await contract.nextProjectId();
    const pendingProjects: Project[] = [];
    
    // Check all projects for pending status
    for (let i = 1; i < Number(nextProjectId); i++) {
      try {
        const projectData = await contract.getProject(i);
        
        if (projectData.id !== BigInt(0) && projectData.status === 0) { // Pending status
          // Parse project data same as in projectService
          const project: Project = {
            id: Number(projectData.id),
            name: projectData.name,
            ecosystemType: projectData.ecosystemType,
            location: projectData.location,
            latitude: Number(projectData.latitude) / 1000000,
            longitude: Number(projectData.longitude) / 1000000,
            area: Number(projectData.area) / 100,
            description: projectData.description,
            baselineData: projectData.baselineData,
            developer: projectData.developer,
            contactEmail: projectData.contactEmail,
            status: Number(projectData.status),
            createdAt: Number(projectData.createdAt),
            ipfsHash: projectData.ipfsHash,
          };
          
          pendingProjects.push(project);
        }
      } catch (error) {
        console.error(`Error loading project ${i}:`, error);
      }
    }
    
    return pendingProjects;
  } catch (error) {
    console.error('Error getting pending projects:', error);
    return [];
  }
};

export const getAllProjects = async (
  contract: ethers.Contract
): Promise<Project[]> => {
  try {
    const nextProjectId = await contract.nextProjectId();
    const allProjects: Project[] = [];
    
    // Check all projects
    for (let i = 1; i < Number(nextProjectId); i++) {
      try {
        const projectData = await contract.getProject(i);
        
        if (projectData.id !== BigInt(0)) {
          // Parse project data same as in projectService
          const project: Project = {
            id: Number(projectData.id),
            name: projectData.name,
            ecosystemType: projectData.ecosystemType,
            location: projectData.location,
            latitude: Number(projectData.latitude) / 1000000,
            longitude: Number(projectData.longitude) / 1000000,
            area: Number(projectData.area) / 100,
            description: projectData.description,
            baselineData: projectData.baselineData,
            developer: projectData.developer,
            contactEmail: projectData.contactEmail,
            status: Number(projectData.status),
            createdAt: Number(projectData.createdAt),
            ipfsHash: projectData.ipfsHash,
          };
          
          allProjects.push(project);
        }
      } catch (error) {
        console.error(`Error loading project ${i}:`, error);
      }
    }
    
    // Sort by creation date (newest first)
    return allProjects.sort((a, b) => b.createdAt - a.createdAt);
  } catch (error) {
    console.error('Error getting all projects:', error);
    return [];
  }
};
