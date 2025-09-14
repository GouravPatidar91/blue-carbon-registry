import React from 'react';
import { getStatusName } from '../services/verifierService';

interface StatusHistoryEntry {
  status: number;
  timestamp: number;
  reason?: string;
  verifier?: string;
}

interface StatusHistoryProps {
  project: {
    id: number;
    name: string;
    status: number;
    createdAt: number;
  };
  statusHistory?: StatusHistoryEntry[];
}

const StatusHistory: React.FC<StatusHistoryProps> = ({ project, statusHistory = [] }) => {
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

  const getStatusColor = (status: number) => {
    switch (status) {
      case 0: return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 1: return 'text-blue-600 bg-blue-50 border-blue-200';
      case 2: return 'text-green-600 bg-green-50 border-green-200';
      case 3: return 'text-red-600 bg-red-50 border-red-200';
      case 4: return 'text-gray-600 bg-gray-50 border-gray-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  // Create default history from project data
  const defaultHistory: StatusHistoryEntry[] = [
    {
      status: 0,
      timestamp: project.createdAt,
      reason: 'Project registered',
    }
  ];

  // If current status is different from pending, add it
  if (project.status !== 0) {
    defaultHistory.push({
      status: project.status,
      timestamp: Date.now() / 1000, // Current time as fallback
      reason: 'Status updated via verifier panel',
    });
  }

  const combinedHistory = [...defaultHistory, ...statusHistory].sort((a, b) => a.timestamp - b.timestamp);

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4">
      <h4 className="text-lg font-semibold text-gray-900 mb-4">
        📋 Status History - {project.name}
      </h4>
      
      <div className="space-y-3">
        {combinedHistory.map((entry, index) => (
          <div
            key={index}
            className={`flex items-start space-x-3 p-3 rounded-lg border ${getStatusColor(entry.status)}`}
          >
            <div className="flex-shrink-0 mt-0.5">
              <span className="text-lg">{getStatusIcon(entry.status)}</span>
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium">
                  {getStatusName(entry.status)}
                </p>
                <p className="text-xs text-gray-500">
                  {new Date(entry.timestamp * 1000).toLocaleString()}
                </p>
              </div>
              
              {entry.reason && (
                <p className="text-sm text-gray-600 mt-1">
                  {entry.reason}
                </p>
              )}
              
              {entry.verifier && (
                <p className="text-xs text-gray-500 mt-1">
                  By: {entry.verifier.slice(0, 10)}...{entry.verifier.slice(-8)}
                </p>
              )}
            </div>
          </div>
        ))}
        
        {combinedHistory.length === 1 && (
          <div className="text-center py-4 text-gray-500 text-sm">
            <p>No status changes yet. Project is in its initial state.</p>
          </div>
        )}
      </div>
      
      <div className="mt-4 p-3 bg-blue-50 rounded-lg">
        <p className="text-sm text-blue-700">
          <strong>Current Status:</strong> {getStatusIcon(project.status)} {getStatusName(project.status)}
        </p>
      </div>
    </div>
  );
};

export default StatusHistory;
