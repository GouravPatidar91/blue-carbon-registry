import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Web3Provider } from './context/Web3Context';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import ProjectRegistry from './pages/ProjectRegistry';
import CarbonCreditsMarketplace from './pages/CarbonCreditsMarketplace';
import VerifiedProjectsMarketplace from './pages/VerifiedProjectsMarketplace';
import VerifierPanel from './pages/VerifierPanel';
import TestingPanel from './components/TestingPanel';
import MarketplaceStatus from './components/MarketplaceStatus';
import './App.css';

function App() {
  return (
    <Web3Provider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Header />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/projects" element={<ProjectRegistry />} />
              <Route path="/marketplace" element={<VerifiedProjectsMarketplace />} />
              <Route path="/credits" element={<CarbonCreditsMarketplace />} />
              <Route path="/verifier" element={<VerifierPanel />} />
              <Route path="/testing" element={<TestingPanel />} />
            </Routes>
          </main>
          
          {/* Real-time marketplace status updates */}
          <MarketplaceStatus />
        </div>
      </Router>
    </Web3Provider>
  );
}

export default App;
