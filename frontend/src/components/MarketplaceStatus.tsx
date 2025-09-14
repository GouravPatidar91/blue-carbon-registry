import React, { useState, useEffect } from 'react';
import { formatNotificationMessage } from '../services/notificationService';

interface ActivityEvent {
  id: string;
  type: 'mint' | 'purchase' | 'retire';
  timestamp: number;
  message: string;
  data: any;
}

const MarketplaceStatus: React.FC = () => {
  const [recentActivity, setRecentActivity] = useState<ActivityEvent[]>([]);
  const [isVisible, setIsVisible] = useState(true);

  const addActivity = (type: ActivityEvent['type'], data: any) => {
    const event: ActivityEvent = {
      id: `${type}-${Date.now()}-${Math.random()}`,
      type,
      timestamp: Date.now(),
      message: formatNotificationMessage(
        type === 'mint' ? 'creditsMinted' :
        type === 'purchase' ? 'creditsPurchased' : 'creditsRetired',
        data
      ),
      data
    };

    setRecentActivity(prev => [event, ...prev.slice(0, 4)]); // Keep only 5 most recent

    // Auto-hide after 30 seconds
    setTimeout(() => {
      setRecentActivity(prev => prev.filter(a => a.id !== event.id));
    }, 30000);
  };

  useEffect(() => {
    const handleCreditsMinted = (event: any) => {
      addActivity('mint', event.detail);
    };

    const handleCreditsPurchased = (event: any) => {
      addActivity('purchase', event.detail);
    };

    const handleCreditsRetired = (event: any) => {
      addActivity('retire', event.detail);
    };

    window.addEventListener('creditsMinted', handleCreditsMinted);
    window.addEventListener('creditsPurchased', handleCreditsPurchased);
    window.addEventListener('creditsRetired', handleCreditsRetired);

    return () => {
      window.removeEventListener('creditsMinted', handleCreditsMinted);
      window.removeEventListener('creditsPurchased', handleCreditsPurchased);
      window.removeEventListener('creditsRetired', handleCreditsRetired);
    };
  }, []);

  if (!isVisible || recentActivity.length === 0) {
    return null;
  }

  const getActivityIcon = (type: ActivityEvent['type']) => {
    switch (type) {
      case 'mint': return '✨';
      case 'purchase': return '💰';
      case 'retire': return '🔥';
      default: return '📢';
    }
  };

  const getActivityColor = (type: ActivityEvent['type']) => {
    switch (type) {
      case 'mint': return 'bg-green-50 border-green-200';
      case 'purchase': return 'bg-blue-50 border-blue-200';
      case 'retire': return 'bg-red-50 border-red-200';
      default: return 'bg-gray-50 border-gray-200';
    }
  };

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
      {recentActivity.map((activity) => (
        <div
          key={activity.id}
          className={`${getActivityColor(activity.type)} border rounded-lg p-3 shadow-lg animate-slide-in-right`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-2">
              <span className="text-lg">{getActivityIcon(activity.type)}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-900">
                  Marketplace Update
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  {activity.message}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {new Date(activity.timestamp).toLocaleTimeString()}
                </p>
              </div>
            </div>
            <button
              onClick={() => {
                setRecentActivity(prev => prev.filter(a => a.id !== activity.id));
              }}
              className="text-gray-400 hover:text-gray-600 text-sm"
            >
              ×
            </button>
          </div>
        </div>
      ))}
      
      {recentActivity.length > 0 && (
        <div className="text-center">
          <button
            onClick={() => setIsVisible(false)}
            className="text-xs text-gray-500 hover:text-gray-700 underline"
          >
            Hide updates
          </button>
        </div>
      )}
    </div>
  );
};

export default MarketplaceStatus;
