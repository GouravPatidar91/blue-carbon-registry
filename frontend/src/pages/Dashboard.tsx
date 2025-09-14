import React, { useEffect, useState } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { getProjectStats, getProject, Project } from '../services/projectService';
import { getCreditsStats } from '../services/creditService';
import WalletConnectionTest from '../components/WalletConnectionTest';

interface DashboardStats {
  totalProjects: number;
  totalCreditsIssued: number;
  totalCreditsRetired: number;
  totalCarbonSequestered: number;
}

const Dashboard: React.FC = () => {
  const { contract } = useWeb3();
  const [stats, setStats] = useState<DashboardStats>({
    totalProjects: 0,
    totalCreditsIssued: 0,
    totalCreditsRetired: 0,
    totalCarbonSequestered: 0,
  });
  const [recentProjects, setRecentProjects] = useState<Project[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const loadDashboardData = async () => {
    if (!contract) return;
    
    setIsLoading(true);
    try {
      // Load project stats
      const projectStats = await getProjectStats(contract);
      
      // Load credit stats
      const creditStats = await getCreditsStats(contract);
      
      // Calculate total carbon sequestered (assuming 1 credit = 1 tCO2e)
      const totalCarbonSequestered = creditStats.totalCreditsIssued / 1000; // Convert to thousands
      
      setStats({
        totalProjects: projectStats.totalProjects,
        totalCreditsIssued: creditStats.totalCreditsIssued,
        totalCreditsRetired: creditStats.totalCreditsRetired,
        totalCarbonSequestered,
      });
      
      // Load recent projects (last 5)
      const projects: Project[] = [];
      const maxProjects = Math.min(5, projectStats.nextProjectId - 1);
      
      for (let i = Math.max(1, projectStats.nextProjectId - 5); i < projectStats.nextProjectId; i++) {
        const project = await getProject(contract, i);
        if (project) {
          projects.push(project);
        }
      }
      
      // Reverse to show newest first
      setRecentProjects(projects.reverse());
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadDashboardData();
  }, [contract]);

  return (
    <div className="space-y-8">
      {/* Wallet Connection Test Component */}
      <WalletConnectionTest />
      
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-blue-carbon-600 to-ocean-500 text-white rounded-lg p-8">
        <h1 className="text-4xl font-bold mb-4">
          Blue Carbon Registry Dashboard
        </h1>
        <p className="text-xl opacity-90">
          Track and manage blue carbon projects worldwide. Help restore coastal ecosystems 
          while generating verified carbon credits.
        </p>
        {isLoading && (
          <div className="mt-4 text-ocean-200">
            🔄 Loading data from blockchain...
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-blue-carbon-500">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
            Total Projects
          </h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {stats.totalProjects}
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-ocean-500">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
            Credits Issued
          </h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {stats.totalCreditsIssued.toLocaleString()}
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-green-500">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
            Credits Retired
          </h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {stats.totalCreditsRetired.toLocaleString()}
          </p>
        </div>
        
        <div className="bg-white p-6 rounded-lg shadow-md border-l-4 border-emerald-500">
          <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wide">
            CO₂ Sequestered (tons)
          </h3>
          <p className="text-3xl font-bold text-gray-900 mt-2">
            {stats.totalCarbonSequestered}K
          </p>
        </div>
      </div>

      {/* Recent Projects */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">
          Recent Projects
        </h2>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Project
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Area
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Developer
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {recentProjects.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-8 text-center text-gray-500">
                    {isLoading ? 'Loading projects...' : 'No projects registered yet'}
                  </td>
                </tr>
              ) : (
                recentProjects.map((project) => {
                  const getStatusText = (status: number) => {
                    switch (status) {
                      case 0: return 'Pending';
                      case 1: return 'Verified';
                      case 2: return 'Active';
                      case 3: return 'Suspended';
                      case 4: return 'Completed';
                      default: return 'Unknown';
                    }
                  };
                  
                  const getStatusColor = (status: number) => {
                    switch (status) {
                      case 0: return 'bg-yellow-100 text-yellow-800';
                      case 1: return 'bg-blue-100 text-blue-800';
                      case 2: return 'bg-green-100 text-green-800';
                      case 3: return 'bg-red-100 text-red-800';
                      case 4: return 'bg-gray-100 text-gray-800';
                      default: return 'bg-gray-100 text-gray-800';
                    }
                  };
                  
                  return (
                    <tr key={project.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm font-medium text-gray-900">
                          {project.name}
                        </div>
                        <div className="text-xs text-gray-500">
                          ID: {project.id}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="inline-flex px-2 py-1 text-xs font-semibold rounded-full bg-blue-100 text-blue-800">
                          {project.ecosystemType}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {project.location}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                        {project.area} hectares
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(project.status)}`}>
                          {getStatusText(project.status)}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="text-xs text-gray-500">
                          Developer: {project.developer.slice(0, 6)}...{project.developer.slice(-4)}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center mb-4">
            <div className="text-3xl mr-3">🌿</div>
            <h3 className="text-xl font-semibold text-gray-900">
              Mangroves
            </h3>
          </div>
          <p className="text-gray-600">
            Coastal wetland forests that store 3-4 times more carbon than terrestrial forests.
            Protect coastlines from storms and erosion.
          </p>
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center mb-4">
            <div className="text-3xl mr-3">🌾</div>
            <h3 className="text-xl font-semibold text-gray-900">
              Seagrass
            </h3>
          </div>
          <p className="text-gray-600">
            Underwater flowering plants that sequester carbon in sediments. 
            Provide nursery habitat for marine life.
          </p>
        </div>
        
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex items-center mb-4">
            <div className="text-3xl mr-3">🏔️</div>
            <h3 className="text-xl font-semibold text-gray-900">
              Salt Marshes
            </h3>
          </div>
          <p className="text-gray-600">
            Coastal wetlands with salt-tolerant vegetation. Store carbon in 
            anaerobic sediments for centuries.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
