/**
 * Notification Service for Real-time Marketplace Updates
 * 
 * Handles cross-component communication for marketplace events
 * like credit minting, purchases, and retirements.
 */

export interface CreditMintedEvent {
  projectId: number;
  projectName: string;
  amount: number;
  vintage: number;
  txHash: string;
  minter: string;
}

export interface CreditPurchasedEvent {
  tokenId: number;
  amount: number;
  buyer: string;
  seller: string;
  totalPrice: string; // In ETH
  txHash: string;
}

export interface CreditRetiredEvent {
  tokenId: number;
  amount: number;
  retiree: string;
  reason: string;
  txHash: string;
}

export interface CreditsListedEvent {
  tokenId: number;
  amount: number;
  pricePerCredit: number; // In ETH
  seller: string;
  txHash: string;
}

export interface CreditsUnlistedEvent {
  tokenId: number;
  seller: string;
  txHash: string;
}

export interface MarketplaceRefreshEvent {
  trigger: 'mint' | 'purchase' | 'retire';
  timestamp: number;
}

/**
 * Emit a credit minted event
 */
export const emitCreditMinted = (event: CreditMintedEvent) => {
  window.dispatchEvent(new CustomEvent('creditsMinted', {
    detail: event
  }));
  
  // Also emit a general marketplace refresh event
  emitMarketplaceRefresh('mint');
  
  console.log('📢 Credits minted event emitted:', event);
};

/**
 * Emit a credit purchased event
 */
export const emitCreditPurchased = (event: CreditPurchasedEvent) => {
  window.dispatchEvent(new CustomEvent('creditsPurchased', {
    detail: event
  }));
  
  emitMarketplaceRefresh('purchase');
  
  console.log('📢 Credits purchased event emitted:', event);
};

/**
 * Emit a credit retired event
 */
export const emitCreditRetired = (event: CreditRetiredEvent) => {
  window.dispatchEvent(new CustomEvent('creditsRetired', {
    detail: event
  }));
  
  emitMarketplaceRefresh('retire');
  
  console.log('📢 Credits retired event emitted:', event);
};

/**
 * Emit a credits listed event
 */
export const emitCreditsListed = (event: CreditsListedEvent) => {
  window.dispatchEvent(new CustomEvent('creditsListed', {
    detail: event
  }));
  
  emitMarketplaceRefresh('mint'); // Listing is similar to making credits available
  
  console.log('📢 Credits listed event emitted:', event);
};

/**
 * Emit a credits unlisted event
 */
export const emitCreditsUnlisted = (event: CreditsUnlistedEvent) => {
  window.dispatchEvent(new CustomEvent('creditsUnlisted', {
    detail: event
  }));
  
  emitMarketplaceRefresh('retire'); // Unlisting removes credits from market
  
  console.log('📢 Credits unlisted event emitted:', event);
};

/**
 * Emit a marketplace refresh event
 */
export const emitMarketplaceRefresh = (trigger: MarketplaceRefreshEvent['trigger']) => {
  window.dispatchEvent(new CustomEvent('marketplaceRefresh', {
    detail: {
      trigger,
      timestamp: Date.now()
    }
  }));
};

/**
 * Hook for listening to credit minted events
 */
export const useCreditMintedListener = (callback: (event: CreditMintedEvent) => void) => {
  const handler = (event: any) => callback(event.detail);
  
  window.addEventListener('creditsMinted', handler);
  
  return () => {
    window.removeEventListener('creditsMinted', handler);
  };
};

/**
 * Hook for listening to credit purchased events
 */
export const useCreditPurchasedListener = (callback: (event: CreditPurchasedEvent) => void) => {
  const handler = (event: any) => callback(event.detail);
  
  window.addEventListener('creditsPurchased', handler);
  
  return () => {
    window.removeEventListener('creditsPurchased', handler);
  };
};

/**
 * Hook for listening to credit retired events
 */
export const useCreditRetiredListener = (callback: (event: CreditRetiredEvent) => void) => {
  const handler = (event: any) => callback(event.detail);
  
  window.addEventListener('creditsRetired', handler);
  
  return () => {
    window.removeEventListener('creditsRetired', handler);
  };
};

/**
 * Hook for listening to marketplace refresh events
 */
export const useMarketplaceRefreshListener = (callback: (event: MarketplaceRefreshEvent) => void) => {
  const handler = (event: any) => callback(event.detail);
  
  window.addEventListener('marketplaceRefresh', handler);
  
  return () => {
    window.removeEventListener('marketplaceRefresh', handler);
  };
};

/**
 * Format notification messages for different event types
 */
export const formatNotificationMessage = (eventType: string, eventData: any): string => {
  switch (eventType) {
    case 'creditsMinted':
      return `✨ New credits available! ${eventData.amount.toLocaleString()} credits from "${eventData.projectName}" (vintage ${eventData.vintage}) are now available for purchase.`;
      
    case 'creditsPurchased':
      return `💰 Credits purchased! ${eventData.amount.toLocaleString()} credits bought for ${eventData.totalPrice} ETH.`;
      
    case 'creditsRetired':
      return `🔥 Credits retired! ${eventData.amount.toLocaleString()} credits permanently removed from circulation. Reason: ${eventData.reason}`;
      
    case 'creditsListed':
      return `📋 Credits listed! ${eventData.amount.toLocaleString()} credits now available at ${eventData.pricePerCredit.toFixed(6)} ETH each.`;
      
    case 'creditsUnlisted':
      return `🗑️ Credits unlisted! Credits for token ${eventData.tokenId} removed from marketplace.`;
      
    default:
      return 'Marketplace updated!';
  }
};

/**
 * Show browser notification (if permitted)
 */
export const showBrowserNotification = (title: string, message: string, icon?: string) => {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(title, {
      body: message,
      icon: icon || '/favicon.ico',
      tag: 'carbon-credits-marketplace'
    });
  }
};

/**
 * Request browser notification permission
 */
export const requestNotificationPermission = async (): Promise<boolean> => {
  if (!('Notification' in window)) {
    return false;
  }
  
  if (Notification.permission === 'granted') {
    return true;
  }
  
  if (Notification.permission === 'denied') {
    return false;
  }
  
  const permission = await Notification.requestPermission();
  return permission === 'granted';
};

/**
 * Enhanced notification with both in-app and browser notifications
 */
export const showEnhancedNotification = async (
  eventType: string, 
  eventData: any,
  showBrowser: boolean = false
) => {
  const message = formatNotificationMessage(eventType, eventData);
  
  if (showBrowser) {
    const hasPermission = await requestNotificationPermission();
    if (hasPermission) {
      showBrowserNotification(
        'Blue Carbon Registry',
        message,
        '/favicon.ico'
      );
    }
  }
  
  return message;
};
