import React, { useState } from 'react';
import { useWeb3 } from '../context/Web3Context';
import { 
  testBuyRetireWorkflow, 
  testMarketplaceIntegrity,
  formatTestResults,
  WorkflowTestResult,
  WorkflowTestConfig,
  DEFAULT_TEST_CONFIG
} from '../utils/testWorkflow';

const TestingPanel: React.FC = () => {
  const { contract, provider, account, isConnected } = useWeb3();
  
  const [isTestingWorkflow, setIsTestingWorkflow] = useState(false);
  const [isTestingMarketplace, setIsTestingMarketplace] = useState(false);
  const [testResults, setTestResults] = useState<WorkflowTestResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  
  // Test configuration state
  const [testConfig, setTestConfig] = useState({
    purchaseAmount: DEFAULT_TEST_CONFIG.purchaseAmount,
    retireAmount: DEFAULT_TEST_CONFIG.retireAmount,
    retireReason: DEFAULT_TEST_CONFIG.retireReason,
    maxPricePerCredit: DEFAULT_TEST_CONFIG.maxPricePerCredit
  });

  const runWorkflowTest = async () => {
    if (!contract || !provider || !account) {
      alert('Please connect your wallet first');
      return;
    }

    setIsTestingWorkflow(true);
    setShowResults(false);
    setTestResults([]);

    try {
      const config: WorkflowTestConfig = {
        ...testConfig,
        account
      };

      const results = await testBuyRetireWorkflow(contract, provider, config);
      setTestResults(results);
      setShowResults(true);

      // Log formatted results to console
      console.log(formatTestResults(results));

    } catch (error: any) {
      console.error('Test execution failed:', error);
      setTestResults([{
        success: false,
        step: 'EXECUTION_ERROR',
        message: 'Test execution failed',
        error: error.message
      }]);
      setShowResults(true);
    } finally {
      setIsTestingWorkflow(false);
    }
  };

  const runMarketplaceTest = async () => {
    if (!contract) {
      alert('Please connect your wallet first');
      return;
    }

    setIsTestingMarketplace(true);
    setShowResults(false);
    setTestResults([]);

    try {
      const results = await testMarketplaceIntegrity(contract);
      setTestResults(results);
      setShowResults(true);

      // Log formatted results to console
      console.log(formatTestResults(results));

    } catch (error: any) {
      console.error('Marketplace test failed:', error);
      setTestResults([{
        success: false,
        step: 'MARKETPLACE_ERROR',
        message: 'Marketplace test failed',
        error: error.message
      }]);
      setShowResults(true);
    } finally {
      setIsTestingMarketplace(false);
    }
  };

  const clearResults = () => {
    setTestResults([]);
    setShowResults(false);
  };

  if (!isConnected) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">
          🧪 Testing Panel
        </h2>
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <p className="text-yellow-800">
            ⚠️ Connect your wallet to access testing functionality
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      <div className="border-b border-gray-200 pb-4">
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          🧪 Testing Panel
        </h2>
        <p className="text-gray-600">
          End-to-end testing tools for validating the carbon credit marketplace workflow
        </p>
      </div>

      {/* Test Configuration */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Test Configuration</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Purchase Amount (credits)
            </label>
            <input
              type="number"
              value={testConfig.purchaseAmount}
              onChange={(e) => setTestConfig(prev => ({ 
                ...prev, 
                purchaseAmount: parseInt(e.target.value) || 1 
              }))}
              min="1"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Retire Amount (credits)
            </label>
            <input
              type="number"
              value={testConfig.retireAmount}
              onChange={(e) => setTestConfig(prev => ({ 
                ...prev, 
                retireAmount: parseInt(e.target.value) || 1 
              }))}
              min="1"
              max={testConfig.purchaseAmount}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Price Per Credit (ETH)
            </label>
            <input
              type="number"
              step="0.001"
              value={testConfig.maxPricePerCredit}
              onChange={(e) => setTestConfig(prev => ({ 
                ...prev, 
                maxPricePerCredit: parseFloat(e.target.value) || 0.1 
              }))}
              min="0.001"
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>
        
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Retirement Reason
          </label>
          <input
            type="text"
            value={testConfig.retireReason}
            onChange={(e) => setTestConfig(prev => ({ 
              ...prev, 
              retireReason: e.target.value 
            }))}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:ring-blue-500 focus:border-blue-500"
            placeholder="Reason for retiring credits..."
          />
        </div>
      </div>

      {/* Test Actions */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Test Actions</h3>
        
        <div className="flex flex-wrap gap-4">
          <button
            onClick={runMarketplaceTest}
            disabled={isTestingMarketplace}
            className="bg-blue-600 hover:bg-blue-700 disabled:bg-gray-400 px-4 py-2 rounded-md text-white font-medium flex items-center space-x-2"
          >
            {isTestingMarketplace ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                <span>Testing...</span>
              </>
            ) : (
              <>
                <span>🏪</span>
                <span>Test Marketplace</span>
              </>
            )}
          </button>
          
          <button
            onClick={runWorkflowTest}
            disabled={isTestingWorkflow || testConfig.retireAmount > testConfig.purchaseAmount}
            className="bg-green-600 hover:bg-green-700 disabled:bg-gray-400 px-4 py-2 rounded-md text-white font-medium flex items-center space-x-2"
          >
            {isTestingWorkflow ? (
              <>
                <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full"></div>
                <span>Testing...</span>
              </>
            ) : (
              <>
                <span>🔄</span>
                <span>Test Full Workflow</span>
              </>
            )}
          </button>
          
          {showResults && (
            <button
              onClick={clearResults}
              className="bg-gray-500 hover:bg-gray-600 px-4 py-2 rounded-md text-white font-medium flex items-center space-x-2"
            >
              <span>🗑️</span>
              <span>Clear Results</span>
            </button>
          )}
        </div>
        
        {testConfig.retireAmount > testConfig.purchaseAmount && (
          <div className="bg-red-50 border border-red-200 rounded-md p-3">
            <p className="text-red-800 text-sm">
              ⚠️ Cannot retire more credits than you purchase
            </p>
          </div>
        )}
      </div>

      {/* Test Results */}
      {showResults && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-900">Test Results</h3>
            <div className="text-sm text-gray-500">
              {testResults.filter(r => r.success).length}/{testResults.length} tests passed
            </div>
          </div>
          
          <div className="bg-gray-50 border border-gray-200 rounded-md p-4 space-y-2 max-h-96 overflow-y-auto">
            {testResults.map((result, index) => (
              <div key={index} className={`flex items-start space-x-3 p-2 rounded ${
                result.success ? 'bg-green-50' : 'bg-red-50'
              }`}>
                <div className="flex-shrink-0 mt-1">
                  {result.success ? '✅' : '❌'}
                </div>
                <div className="flex-grow">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="font-medium text-sm text-gray-700">[{result.step}]</span>
                      <p className="text-sm text-gray-900">{result.message}</p>
                      {result.error && (
                        <p className="text-xs text-red-600 mt-1">Error: {result.error}</p>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 text-right">
                      {result.txHash && (
                        <div>TX: {result.txHash.slice(0, 8)}...</div>
                      )}
                      {result.gasUsed && (
                        <div>Gas: {result.gasUsed.toLocaleString()}</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3">
            <p className="text-blue-800 text-sm">
              💡 Detailed test results are also logged to the browser console
            </p>
          </div>
        </div>
      )}

      {/* Information */}
      <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
        <h4 className="font-medium text-yellow-900 mb-2">⚠️ Testing Notes</h4>
        <ul className="text-sm text-yellow-800 space-y-1">
          <li>• Full workflow tests will purchase and retire real credits using your ETH</li>
          <li>• Make sure you have sufficient ETH balance before running tests</li>
          <li>• Marketplace tests are read-only and don't cost gas</li>
          <li>• Check browser console for detailed test output</li>
        </ul>
      </div>
    </div>
  );
};

export default TestingPanel;
