import { ethers } from 'ethers';
import { formatCoordinates, formatArea, parseCoordinates, parseArea } from '../utils/web3';

export interface ProjectFormData {
  name: string;
  ecosystemType: string;
  location: string;
  latitude: number;
  longitude: number;
  area: number;
  description: string;
  baselineData: string;
  contactEmail: string;
}

export interface Project {
  id: number;
  name: string;
  ecosystemType: string;
  location: string;
  latitude: number;
  longitude: number;
  area: number;
  description: string;
  baselineData: string;
  developer: string;
  contactEmail: string;
  status: number;
  createdAt: number;
  ipfsHash: string;
}

export enum ProjectStatus {
  Pending = 0,
  Verified = 1,
  Active = 2,
  Suspended = 3,
  Completed = 4,
  Rejected = 5
}

export const registerProject = async (
  contract: ethers.Contract,
  projectData: ProjectFormData
): Promise<string> => {
  try {
    // Format coordinates and area for the smart contract
    const { latitude, longitude } = formatCoordinates(
      projectData.latitude,
      projectData.longitude
    );
    const formattedArea = formatArea(projectData.area);

    // Create IPFS hash placeholder (in real implementation, would upload to IPFS)
    const ipfsHash = `project-${Date.now()}-${Math.random().toString(36).substring(7)}`;

    // Call smart contract function
    const tx = await contract.registerProject(
      projectData.name,
      projectData.ecosystemType,
      projectData.location,
      latitude,
      longitude,
      formattedArea,
      projectData.description,
      projectData.baselineData,
      projectData.contactEmail,
      ipfsHash
    );

    console.log('Transaction submitted:', tx.hash);
    
    // Wait for transaction confirmation
    const receipt = await tx.wait();
    console.log('Transaction confirmed:', receipt);

    // Extract project ID from event logs
    const event = receipt.logs?.find((log: any) => {
      try {
        const parsedLog = contract.interface.parseLog(log);
        return parsedLog?.name === 'ProjectRegistered';
      } catch {
        return false;
      }
    });

    if (event) {
      const parsedEvent = contract.interface.parseLog(event);
      const projectId = parsedEvent?.args[0];
      console.log('Project registered with ID:', projectId.toString());
      return projectId.toString();
    }

    return tx.hash;
  } catch (error) {
    console.error('Error registering project:', error);
    throw error;
  }
};

export const getProject = async (
  contract: ethers.Contract,
  projectId: number
): Promise<Project | null> => {
  try {
    const projectData = await contract.getProject(projectId);
    
    if (projectData.id === BigInt(0)) {
      return null;
    }

    // Parse coordinates and area
    const { latitude, longitude } = parseCoordinates(
      projectData.latitude,
      projectData.longitude
    );
    const area = parseArea(projectData.area);

    return {
      id: Number(projectData.id),
      name: projectData.name,
      ecosystemType: projectData.ecosystemType,
      location: projectData.location,
      latitude,
      longitude,
      area,
      description: projectData.description,
      baselineData: projectData.baselineData,
      developer: projectData.developer,
      contactEmail: projectData.contactEmail,
      status: Number(projectData.status),
      createdAt: Number(projectData.createdAt),
      ipfsHash: projectData.ipfsHash,
    };
  } catch (error) {
    console.error('Error fetching project:', error);
    return null;
  }
};

export const getProjectsByDeveloper = async (
  contract: ethers.Contract,
  developer: string,
  offset: number = 0,
  limit: number = 10
): Promise<number[]> => {
  try {
    const projectIds = await contract.getProjectsByDeveloper(developer, offset, limit);
    return projectIds.map((id: bigint) => Number(id));
  } catch (error) {
    console.error('Error fetching projects by developer:', error);
    return [];
  }
};

export const getProjectStats = async (
  contract: ethers.Contract
): Promise<{
  totalProjects: number;
  nextProjectId: number;
}> => {
  try {
    const nextProjectId = await contract.nextProjectId();
    const totalProjects = Number(nextProjectId) - 1;

    return {
      totalProjects,
      nextProjectId: Number(nextProjectId),
    };
  } catch (error) {
    console.error('Error fetching project stats:', error);
    return {
      totalProjects: 0,
      nextProjectId: 1,
    };
  }
};

export const verifyProject = async (
  contract: ethers.Contract,
  projectId: number
): Promise<string> => {
  try {
    const tx = await contract.verifyProject(projectId);
    const receipt = await tx.wait();
    console.log('Project verified:', receipt);
    return tx.hash;
  } catch (error) {
    console.error('Error verifying project:', error);
    throw error;
  }
};

export const rejectProject = async (
  contract: ethers.Contract,
  projectId: number,
  reason: string
): Promise<string> => {
  try {
    const tx = await contract.rejectProject(projectId, reason);
    const receipt = await tx.wait();
    console.log('Project rejected:', receipt);
    return tx.hash;
  } catch (error) {
    console.error('Error rejecting project:', error);
    throw error;
  }
};

export const getAllProjects = async (
  contract: ethers.Contract,
  offset: number = 0,
  limit: number = 50
): Promise<{ projectIds: number[]; statuses: number[] }> => {
  try {
    const [projectIds, statuses] = await contract.getAllProjects(offset, limit);
    return {
      projectIds: projectIds.map((id: bigint) => Number(id)),
      statuses: statuses.map((status: bigint) => Number(status))
    };
  } catch (error) {
    console.error('Error fetching all projects:', error);
    return { projectIds: [], statuses: [] };
  }
};

export const getMarketplaceProjects = async (
  contract: ethers.Contract
): Promise<{
  projectIds: number[];
  totalCreditsAvailable: number[];
  lowestPrices: number[];
}> => {
  try {
    const [projectIds, totalCreditsAvailable, lowestPrices] = await contract.getMarketplaceProjects();
    return {
      projectIds: projectIds.map((id: bigint) => Number(id)),
      totalCreditsAvailable: totalCreditsAvailable.map((amount: bigint) => Number(amount)),
      lowestPrices: lowestPrices.map((price: bigint) => Number(ethers.formatEther(price)))
    };
  } catch (error) {
    console.error('Error fetching marketplace projects:', error);
    return { projectIds: [], totalCreditsAvailable: [], lowestPrices: [] };
  }
};

export const checkIsVerifier = async (
  contract: ethers.Contract,
  address: string
): Promise<boolean> => {
  try {
    return await contract.verifiers(address);
  } catch (error) {
    console.error('Error checking verifier status:', error);
    return false;
  }
};

export const getStatusText = (status: number): string => {
  switch (status) {
    case ProjectStatus.Pending:
      return 'Pending';
    case ProjectStatus.Verified:
      return 'Verified';
    case ProjectStatus.Active:
      return 'Active';
    case ProjectStatus.Suspended:
      return 'Suspended';
    case ProjectStatus.Completed:
      return 'Completed';
    case ProjectStatus.Rejected:
      return 'Rejected';
    default:
      return 'Unknown';
  }
};

export const getStatusColor = (status: number): string => {
  switch (status) {
    case ProjectStatus.Pending:
      return 'bg-yellow-100 text-yellow-800';
    case ProjectStatus.Verified:
      return 'bg-blue-100 text-blue-800';
    case ProjectStatus.Active:
      return 'bg-green-100 text-green-800';
    case ProjectStatus.Suspended:
      return 'bg-red-100 text-red-800';
    case ProjectStatus.Completed:
      return 'bg-gray-100 text-gray-800';
    case ProjectStatus.Rejected:
      return 'bg-red-200 text-red-900';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};
