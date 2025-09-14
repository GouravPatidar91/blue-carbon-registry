import React, { useState } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { registerProject, ProjectFormData } from '../services/projectService';

interface FormData {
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

const ProjectRegistry: React.FC = () => {
  const { contract, isConnected, account, connect } = useWeb3();
  const [formData, setFormData] = useState<FormData>({
    name: '',
    ecosystemType: 'mangroves',
    location: '',
    latitude: 0,
    longitude: 0,
    area: 0,
    description: '',
    baselineData: '',
    contactEmail: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<'success' | 'error' | null>(null);
  const [projectId, setProjectId] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'latitude' || name === 'longitude' || name === 'area' ? parseFloat(value) : value
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isConnected || !contract) {
      await connect();
      return;
    }
    
    setIsSubmitting(true);
    setSubmitStatus(null);
    
    try {
      console.log('Submitting project to blockchain:', formData);
      
      const resultProjectId = await registerProject(contract, formData);
      
      setProjectId(resultProjectId);
      setSubmitStatus('success');
      
      // Reset form
      setFormData({
        name: '',
        ecosystemType: 'mangroves',
        location: '',
        latitude: 0,
        longitude: 0,
        area: 0,
        description: '',
        baselineData: '',
        contactEmail: '',
      });
    } catch (error: any) {
      console.error('Error registering project:', error);
      setSubmitStatus('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white rounded-lg shadow-md p-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Register Blue Carbon Project
          </h1>
          <p className="text-gray-600">
            Register your blue carbon project to start generating verified carbon credits.
            All projects undergo verification before credits can be issued.
          </p>
        </div>

        {/* Status Messages */}
        {submitStatus === 'success' && (
          <div className="bg-green-50 border border-green-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <div className="text-green-600 text-xl">✅</div>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-green-800">
                  Project Registered Successfully!
                </h3>
                <div className="mt-2 text-sm text-green-700">
                  <p>Your project has been submitted to the blockchain.</p>
                  {projectId && <p>Project ID: {projectId}</p>}
                  <p>It will be reviewed by verifiers before credits can be issued.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {submitStatus === 'error' && (
          <div className="bg-red-50 border border-red-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <div className="text-red-600 text-xl">❌</div>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">
                  Registration Failed
                </h3>
                <div className="mt-2 text-sm text-red-700">
                  <p>There was an error registering your project. Please check your wallet connection and try again.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {!isConnected && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4 mb-6">
            <div className="flex">
              <div className="flex-shrink-0">
                <div className="text-yellow-600 text-xl">⚠️</div>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-yellow-800">
                  Wallet Connection Required
                </h3>
                <div className="mt-2 text-sm text-yellow-700">
                  <p>Please connect your wallet to register a project on the blockchain.</p>
                </div>
              </div>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Project Basic Information */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Project Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                placeholder="e.g., Mangrove Restoration - Belize"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Ecosystem Type *
              </label>
              <select
                name="ecosystemType"
                value={formData.ecosystemType}
                onChange={handleInputChange}
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
              >
                <option value="mangroves">Mangroves</option>
                <option value="seagrass">Seagrass</option>
                <option value="salt-marshes">Salt Marshes</option>
                <option value="mixed">Mixed Ecosystems</option>
              </select>
            </div>
          </div>

          {/* Location Information */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Location *
            </label>
            <input
              type="text"
              name="location"
              value={formData.location}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
              placeholder="e.g., Belize City, Belize"
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Latitude *
              </label>
              <input
                type="number"
                name="latitude"
                value={formData.latitude}
                onChange={handleInputChange}
                required
                step="any"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                placeholder="17.4899"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Longitude *
              </label>
              <input
                type="number"
                name="longitude"
                value={formData.longitude}
                onChange={handleInputChange}
                required
                step="any"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                placeholder="-88.1899"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Area (hectares) *
              </label>
              <input
                type="number"
                name="area"
                value={formData.area}
                onChange={handleInputChange}
                required
                min="0"
                step="0.01"
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
                placeholder="250.5"
              />
            </div>
          </div>

          {/* Project Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Project Description *
            </label>
            <textarea
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              required
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
              placeholder="Describe the project objectives, restoration activities, and expected outcomes..."
            />
          </div>

          {/* Baseline Data */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Baseline Carbon Stock Data
            </label>
            <textarea
              name="baselineData"
              value={formData.baselineData}
              onChange={handleInputChange}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
              placeholder="Enter baseline carbon measurements, survey data, or reference studies..."
            />
          </div>

          {/* Contact Information */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contact Email *
            </label>
            <input
              type="email"
              name="contactEmail"
              value={formData.contactEmail}
              onChange={handleInputChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-carbon-500 focus:border-blue-carbon-500"
              placeholder="contact@example.com"
            />
            {isConnected && (
              <p className="text-sm text-gray-500 mt-1">
                Project developer: {account}
              </p>
            )}
          </div>

          {/* Information Box */}
          <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <div className="text-blue-600 text-xl">ℹ️</div>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-blue-800">
                  Project Verification Process
                </h3>
                <div className="mt-2 text-sm text-blue-700">
                  <ul className="list-disc list-inside space-y-1">
                    <li>Project data is stored on IPFS for transparency</li>
                    <li>Smart contract validates project information</li>
                    <li>Independent verification before credit issuance</li>
                    <li>Regular monitoring through satellite data integration</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-8 py-3 rounded-md text-white font-medium ${
                isSubmitting
                  ? 'bg-gray-400 cursor-not-allowed'
                  : isConnected
                  ? 'bg-blue-carbon-600 hover:bg-blue-carbon-700 focus:ring-2 focus:ring-blue-carbon-500'
                  : 'bg-ocean-500 hover:bg-ocean-600 focus:ring-2 focus:ring-ocean-500'
              } transition-colors`}
            >
              {isSubmitting 
                ? 'Registering Project...' 
                : isConnected 
                ? 'Register Project' 
                : 'Connect Wallet & Register'
              }
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectRegistry;
