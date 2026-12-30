import React, { Suspense, lazy } from 'react';
import ErrorBoundary from '../ui/ErrorBoundary';
import { LoadingScreen } from '../ui/Common';

// Lazy load pages for better performance
import LandingPage from '../pages/LandingPage';
const Dashboard = lazy(() => import('../pages/Dashboard'));
const DeviceManagement = lazy(() => import('../pages/DeviceManagement'));
const SecureSandboxPortal = lazy(() => import('../pages/SecureSandboxPortal'));
const SecureComms = lazy(() => import('../pages/SecureComms'));
const CyberGuru = lazy(() => import('../ai/CyberGuru'));
const ProfilePage = lazy(() => import('../pages/ProfilePage'));
import ARIDashboard from '../pages/ARIDashboard';
const ThreatFeed = lazy(() => import('../pages/ThreatFeed'));
const EvidenceVaultPage = lazy(() => import('../pages/EvidenceVaultPage'));
const RemediationHistoryPage = lazy(() => import('../pages/RemediationHistoryPage'));
const PacketAnalyzer = lazy(() => import('../pages/PacketAnalyzer'));
const CVEPrioritizer = lazy(() => import('../pages/CVEPrioritizer'));
const PriorityQueue = lazy(() => import('../pages/PriorityQueue'));
const PlaybooksPage = lazy(() => import('../collaboration/PlaybooksPage'));
const AnalyticsPage = lazy(() => import('../analytics/AnalyticsPage'));
const AdminUsers = lazy(() => import('../admin/AdminUsers'));

// Access Denied / 404 Pages
const AccessDeniedPage = lazy(() => import('../pages/AccessDeniedPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));



const PAGE_ROLES = {
  'ari-dashboard': ['analyst','validator','administrator','operator','consumer'],
  'complaint-feed': ['analyst','validator','administrator','operator','consumer'],
  'evidence-vault': ['analyst','validator','administrator','operator','consumer'],
  'threat-feed': ['analyst','validator','administrator','operator','consumer'],
  'dashboard': ['analyst','validator','administrator','operator','consumer'],
  'device-management': ['analyst','validator','administrator','operator','consumer'],
  'analyzer/sandbox': ['analyst','administrator','operator','consumer'],
  'secure-comms': ['analyst','validator','administrator','operator','consumer'],
  'guru': ['analyst','validator','administrator','operator','consumer'],
  'safety-scout': ['analyst','validator','administrator'],
  'ai/threat-scoring': ['administrator'],
  'ai/autohunt': ['analyst','validator','administrator'],
  'ai/auto-response': ['analyst','validator','administrator'],
  'blockchain/explorer': ['validator','administrator'],
  'blockchain/contracts': ['validator','administrator'],
  'blockchain/reputation': ['validator','administrator'],
  'blockchain/evidence-vault': ['validator','administrator'],
  'blockchain/zk-proofs': ['validator','administrator'],
  'blockchain/governance': ['validator','administrator'],
  'blockchain/audit-log': ['administrator'],
  'incidents': ['analyst','validator','administrator'],
  'playbooks': ['analyst','validator','administrator'],
  'hunt': ['analyst','validator','administrator'],
  'shifts': ['analyst','validator','administrator'],
  'network': ['validator','administrator'],
  'dashboard/executive': ['analyst','validator','administrator'],
  'analytics': ['analyst','validator','administrator'],
  'analytics/map': ['analyst','validator','administrator'],
  'reports': ['analyst','validator','administrator'],
  'reports/builder': ['analyst','validator','administrator'],
  'compliance/engine': ['administrator'],
  'admin/users': ['administrator'],
  'admin/system': ['administrator'],
  'admin/api-keys': ['administrator'],
  'admin/ml-models': ['administrator'],
  'integrations': ['administrator'],
  'priority-queue': ['analyst','validator','administrator'],
  'cve-prioritizer': ['analyst','validator','administrator','operator','consumer'],
  'playbook-memory': ['analyst','validator','administrator','operator','consumer'],
  'pattern-analysis': ['analyst','validator','administrator','operator','consumer'],
  'ai-assist': ['analyst','validator','administrator','operator','consumer'],
  'admin-users': ['administrator'],
  'system-connections': ['analyst','validator','administrator'],
  'blocklist': ['analyst','validator','administrator'],
  'remediation-history': ['analyst','validator','administrator'],
  'sharing-network': ['analyst','validator','administrator'],
  'api-docs': ['analyst','validator','administrator'],
  'profile': ['analyst','validator','administrator','operator','consumer'],
  'auth/mfa/setup': ['analyst','validator','administrator'],
  'security/dependency-scanner': ['analyst','validator','administrator'],
  'enterprise-defense': ['analyst','validator','administrator'],
};


const PageRenderer = ({ activePage, currentPage, navigate, user, onUpdateUser }) => {
  const fullPage = activePage || currentPage;
  
  // Clean up path and extract query params
  const cleanPath = fullPage.replace(/^\//, '');
  const [targetPage, queryString] = cleanPath.split('?');
  
  // Strict Role Requirements Guard Check
  const allowedRoles = PAGE_ROLES[targetPage];
  if (allowedRoles && !allowedRoles.includes(user?.role?.toLowerCase())) {
    return <AccessDeniedPage navigate={navigate} />;
  }

  const renderPage = () => {
    switch (targetPage) {
      case 'landing': return <LandingPage onEnter={() => navigate('dashboard')} />;
      case 'ari-dashboard': return <ARIDashboard user={user} />;
      case 'complaint-feed': return <ThreatFeed navigate={navigate} />;
      case 'evidence-vault': return <EvidenceVaultPage />;
      case 'threat-feed': return <ThreatFeed navigate={navigate} />;
      case 'remediation-history': return <RemediationHistoryPage navigate={navigate} />;
      case 'packet-analyzer': return <PacketAnalyzer navigate={navigate} />;
      case 'cve-prioritizer': return <CVEPrioritizer />;
      case 'priority-queue': return <PriorityQueue navigate={navigate} />;
      case 'playbook-memory': return <PlaybooksPage navigate={navigate} />;
      case 'pattern-analysis': return <AnalyticsPage navigate={navigate} />;
      case 'ai-assist': return <CyberGuru />;
      case 'admin-users': return <AdminUsers navigate={navigate} />;
      case 'dashboard': return <Dashboard navigate={navigate} user={user} />;
      case 'device-management': return <DeviceManagement navigate={navigate} />;
      case 'analyzer/sandbox': return <SecureSandboxPortal navigate={navigate} queryString={queryString} />;
      case 'secure-comms': return <SecureComms navigate={navigate} />;
      case 'guru': return <CyberGuru />;
      case 'profile': return <ProfilePage user={user} onUpdateUser={onUpdateUser} navigate={navigate} />;

      default: return <NotFoundPage navigate={navigate} />;
    }
  };

  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingScreen />}>
        {renderPage()}
      </Suspense>
    </ErrorBoundary>
  );
};

export default React.memo(PageRenderer);
