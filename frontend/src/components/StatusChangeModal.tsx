import React, { useState } from 'react';
import { Project } from '../services/projectService';
import { getStatusName, getStatusDescription } from '../services/verifierService';

interface StatusChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (reason: string) => void;
  project: Project | null;
  newStatus: number;
  isChanging: boolean;
}

const StatusChangeModal: React.FC<StatusChangeModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  project,
  newStatus,
  isChanging
}) => {
  const [reason, setReason] = useState('');

  const handleConfirm = () => {
    if (!reason.trim()) {
      alert('Please provide a reason for the status change.');
      return;
    }
    onConfirm(reason);
  };

  const handleClose = () => {
    setReason('');
    onClose();
  };

  if (!isOpen || !project) return null;

  const getStatusColor = (status: number) => {
    switch (status) {
      case 0: return 'text-yellow-600 bg-yellow-100';
      case 1: return 'text-blue-600 bg-blue-100';
      case 2: return 'text-green-600 bg-green-100';
      case 3: return 'text-red-600 bg-red-100';
      case 4: return 'text-gray-600 bg-gray-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getStatusIcon = (status: number) => {
    switch (status) {
      case 0: return '🟡';
      case 1: return '✅';
      case 2: return '🟢';
      case 3: return '⛔';
      case 4: return '✅';
      default: return '❓';
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Confirm Status Change
            </h3>
            <button
              onClick={handleClose}
              className="text-gray-400 hover:text-gray-600"
              disabled={isChanging}
            >
              <span className="text-xl">×</span>
            </button>
          </div>

          <div className="space-y-4">
            {/* Project Info */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 mb-2">Project Details</h4>
              <p className="text-sm text-gray-600">
                <strong>Name:</strong> {project.name}
              </p>
              <p className="text-sm text-gray-600">
                <strong>ID:</strong> {project.id}
              </p>
              <p className="text-sm text-gray-600">
                <strong>Developer:</strong> {project.developer.slice(0, 10)}...{project.developer.slice(-8)}
              </p>
            </div>

            {/* Status Change Info */}
            <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg">
              <div className="flex items-center space-x-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(project.status)}`}>
                  {getStatusIcon(project.status)} {getStatusName(project.status)}
                </span>
                <span className="text-gray-500">→</span>
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(newStatus)}`}>
                  {getStatusIcon(newStatus)} {getStatusName(newStatus)}
                </span>
              </div>
            </div>

            {/* New Status Description */}
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-700">
                <strong>Status Description:</strong> {getStatusDescription(newStatus)}
              </p>
            </div>

            {/* Reason Input */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Reason for Status Change *
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
                placeholder="Explain why you're changing the status (e.g., 'Project meets all verification criteria', 'Missing required documentation', etc.)"
                disabled={isChanging}
              />
            </div>

            {/* Warning for Sensitive Status Changes */}
            {newStatus === 3 && (
              <div className="bg-red-50 border border-red-200 rounded-md p-3">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <span className="text-red-500">⚠️</span>
                  </div>
                  <div className="ml-2">
                    <p className="text-sm text-red-700">
                      <strong>Warning:</strong> Suspending a project will prevent credit minting and may affect existing credits.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {newStatus === 4 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <span className="text-yellow-500">ℹ️</span>
                  </div>
                  <div className="ml-2">
                    <p className="text-sm text-yellow-700">
                      <strong>Note:</strong> Completing a project marks it as finished. This action should be used when the project lifecycle is complete.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-3 mt-6">
            <button
              onClick={handleClose}
              disabled={isChanging}
              className="flex-1 px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 disabled:bg-gray-50 disabled:text-gray-400 rounded-md font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleConfirm}
              disabled={isChanging || !reason.trim()}
              className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 text-white rounded-md font-medium transition-colors"
            >
              {isChanging ? 'Updating...' : 'Confirm Change'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatusChangeModal;
