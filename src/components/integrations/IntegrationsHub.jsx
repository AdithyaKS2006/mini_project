import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, X, Check, ArrowRight, Settings, Plus, Loader2, Info, CheckCircle2, AlertCircle, RefreshCw 
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const IntegrationsHub = () => {
  const [integrations, setIntegrations] = useState([
    { id: 'int-splunk', name: 'Splunk SIEM', category: 'SIEM', desc: 'Forward security incident logs and sandbox traces directly to Splunk indices.', icon: '🌀', connected: true, lastSync: '2 min ago' },
    { id: 'int-slack', name: 'Slack Alerts', category: 'Communication', desc: 'Dispatch active containment and high-priority threat warnings to security channels.', icon: '💬', connected: true, lastSync: '15 min ago' },
    { id: 'int-jira', name: 'Jira Ticketing', category: 'Ticketing', desc: 'Automatically spin up compliance tracking tickets on high severity breach indicators.', icon: '📋', connected: false },
    { id: 'int-aws', name: 'AWS Cloud Guard', category: 'Cloud', desc: 'Securely audit AWS IAM policies and compute metadata on-ledger.', icon: '☁', connected: false },
    { id: 'int-crowdstrike', name: 'Crowdstrike Falcon', category: 'Threat Intel', desc: 'Enrich local detonated binaries indicators with global telemetry indices.', icon: '🦅', connected: true, lastSync: 'just now' },
    { id: 'int-okta', name: 'Okta Identity', category: 'Identity', desc: 'Enforce rigid multi-factor single sign-on access loops for operators.', icon: '🆔', connected: false },
    { id: 'int-ms-teams', name: 'Microsoft Teams', category: 'Communication', desc: 'Push active sandbox alert updates to Microsoft Teams workspaces.', icon: '👥', connected: false },
    { id: 'int-servicenow', name: 'ServiceNow SecOps', category: 'Ticketing', desc: 'Escalate active sandbox detonation issues to enterprise compliance tickets.', icon: '🛠', connected: false },
    { id: 'int-alienvault', name: 'AlienVault OTX', category: 'Threat Intel', desc: 'Poll public threat intelligence indices for zero-day IP indicators.', icon: '⚡', connected: false }
  ]);

  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [configuring, setConfiguring] = useState(null);
  
  // Connection Test simulation
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);

  // Connection fields state (dynamic container)
  const [fields, setFields] = useState({
    url: '',
    token: '',
    index: 'cyber_sandbox',
    tls: true,
    webhookUrl: '',
    channel: '#soc-alerts',
    apiKey: '',
    enrich: true,
    region: 'us-east-1',
    accessKey: '',
    secretKey: '',
    ssoUrl: '',
    clientId: '',
    clientSecret: ''
  });

  const CATEGORIES = ['All', 'SIEM', 'Ticketing', 'Communication', 'Threat Intel', 'Cloud', 'Identity'];

  const handleTestConnection = () => {
    setTesting(true);
    setTestResult(null);
    setTimeout(() => {
      setTesting(false);
      // 80% success probability
      const success = Math.random() < 0.8;
      setTestResult(success ? 'success' : 'error');
    }, 2000);
  };

  const handleSaveConfig = () => {
    if (configuring) {
      setIntegrations(prev => prev.map(item => 
        item.id === configuring.id ? { ...item, connected: true, lastSync: 'just now' } : item
      ));
      toast.success(`Integration "${configuring.name}" is now connected!`);
      setConfiguring(null);
      setTestResult(null);
    }
  };

  const handleDisconnect = () => {
    if (configuring) {
      if (window.confirm(`Are you sure you want to disconnect "${configuring.name}"? Active data pipelines will fail.`)) {
        setIntegrations(prev => prev.map(item => 
          item.id === configuring.id ? { ...item, connected: false } : item
        ));
        toast.error(`Disconnected from ${configuring.name}.`);
        setConfiguring(null);
        setTestResult(null);
      }
    }
  };

  // Filters
  const filteredIntegrations = integrations
    .filter(item => {
      const matchesCategory = category === 'All' || item.category === category;
      const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase()) || item.desc.toLowerCase().includes(search.toLowerCase());
      return matchesCategory && matchesSearch;
    })
    // Connected integrations shown first
    .sort((a, b) => b.connected - a.connected);

  // Dynamic Form Renderer based on category
  const renderConnectionForm = (cat) => {
    switch (cat) {
      case 'SIEM':
        return (
          <>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">Collector Endpoint URL</label>
              <input
                type="text"
                placeholder="https://siem-collector.enterprise.security:8088"
                value={fields.url}
                onChange={(e) => setFields({ ...fields, url: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">HTTP Event Collector Token</label>
              <input
                type="password"
                placeholder="••••••••••••••••••••••••••••••••"
                value={fields.token}
                onChange={(e) => setFields({ ...fields, token: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-zinc-500 block">Target Index</label>
                <input
                  type="text"
                  placeholder="cyber_sandbox"
                  value={fields.index}
                  onChange={(e) => setFields({ ...fields, index: e.target.value })}
                  className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
                />
              </div>
              <div className="space-y-1 flex flex-col justify-end">
                <label className="flex items-center gap-2 cursor-pointer py-3.5 uppercase text-[9px] text-zinc-400 font-mono">
                  <input
                    type="checkbox"
                    checked={fields.tls}
                    onChange={() => setFields({ ...fields, tls: !fields.tls })}
                    className="accent-emerald-500 rounded"
                  />
                  <span>Enforce SSL/TLS</span>
                </label>
              </div>
            </div>
          </>
        );

      case 'Ticketing':
        return (
          <>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">Workspace Base URL</label>
              <input
                type="text"
                placeholder="https://enterprise-jira.atlassian.net"
                value={fields.url}
                onChange={(e) => setFields({ ...fields, url: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-zinc-500 block">API Access Token</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={fields.apiKey}
                  onChange={(e) => setFields({ ...fields, apiKey: e.target.value })}
                  className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-zinc-500 block">Project Key Reference</label>
                <input
                  type="text"
                  placeholder="SEC"
                  className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
                />
              </div>
            </div>
          </>
        );

      case 'Communication':
        return (
          <>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">Target Webhook URL</label>
              <input
                type="text"
                placeholder="https://hooks.slack.com/services/T00/B00/X00"
                value={fields.webhookUrl}
                onChange={(e) => setFields({ ...fields, webhookUrl: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">Channel Designation</label>
              <input
                type="text"
                placeholder="#soc-alerts"
                value={fields.channel}
                onChange={(e) => setFields({ ...fields, channel: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
          </>
        );

      case 'Threat Intel':
        return (
          <>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">OTX / Threat Intel API Key</label>
              <input
                type="password"
                placeholder="••••••••••••••••••••••••••••••••"
                value={fields.apiKey}
                onChange={(e) => setFields({ ...fields, apiKey: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
            <div className="space-y-1 py-1">
              <label className="flex items-center gap-2 cursor-pointer uppercase text-[9px] text-zinc-400 font-mono">
                <input
                  type="checkbox"
                  checked={fields.enrich}
                  onChange={() => setFields({ ...fields, enrich: !fields.enrich })}
                  className="accent-emerald-500 rounded"
                />
                <span>Auto-enrich detonated IoCs</span>
              </label>
            </div>
          </>
        );

      case 'Cloud':
        return (
          <>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-zinc-500 block">Default AWS Region</label>
                <select
                  value={fields.region}
                  onChange={(e) => setFields({ ...fields, region: e.target.value })}
                  className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 outline-none focus:border-emerald-500 font-mono text-[11px]"
                >
                  <option value="us-east-1">US-EAST-1</option>
                  <option value="us-west-2">US-WEST-2</option>
                  <option value="eu-central-1">EU-CENTRAL-1</option>
                  <option value="ap-northeast-1">AP-NORTHEAST-1</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-zinc-500 block">AWS Access Key ID</label>
                <input
                  type="text"
                  placeholder="AKIAIOSFODNN7EXAMPLE"
                  value={fields.accessKey}
                  onChange={(e) => setFields({ ...fields, accessKey: e.target.value })}
                  className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">AWS Secret Access Key</label>
              <input
                type="password"
                placeholder="••••••••••••••••••••••••••••••••"
                value={fields.secretKey}
                onChange={(e) => setFields({ ...fields, secretKey: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
          </>
        );

      case 'Identity':
        return (
          <>
            <div className="space-y-1">
              <label className="text-[8px] font-bold text-zinc-500 block">SSO IDP Metadata URL</label>
              <input
                type="text"
                placeholder="https://okta.enterprise.identity/sso/saml/v2"
                value={fields.ssoUrl}
                onChange={(e) => setFields({ ...fields, ssoUrl: e.target.value })}
                className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-zinc-500 block">Client ID Identifier</label>
                <input
                  type="text"
                  placeholder="0oa1b2c3d4e5f6g7h8i9"
                  value={fields.clientId}
                  onChange={(e) => setFields({ ...fields, clientId: e.target.value })}
                  className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[8px] font-bold text-zinc-500 block">Client Secret Token</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={fields.clientSecret}
                  onChange={(e) => setFields({ ...fields, clientSecret: e.target.value })}
                  className="w-full bg-black border border-emerald-900/20 rounded-xl p-3 text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 font-mono text-[11px]"
                />
              </div>
            </div>
          </>
        );

      default:
        return null;
    }
  };

  return (
    <div className="space-y-8 pb-12 relative">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white uppercase tracking-tighter">Integration Hub</h1>
          <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Anchor external data platforms on-ledger</p>
        </div>
        
        {/* Search */}
        <div className="relative w-full md:w-80 font-mono">
          <Search className="w-4 h-4 text-emerald-800 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="FILTER PLATFORMS..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-black border border-emerald-900/20 rounded-xl pl-9 pr-4 py-2 text-xs text-emerald-500 placeholder-emerald-900 outline-none focus:border-emerald-500 transition-all uppercase"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 custom-scrollbar font-mono">
        {CATEGORIES.map(cat => (
          <button
            key={cat}
            onClick={() => setCategory(cat)}
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-tight transition-all flex-shrink-0
              ${category === cat ? 'bg-emerald-600 text-black shadow' : 'bg-zinc-950/60 border border-emerald-900/10 text-zinc-500 hover:text-emerald-500'}`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid Container */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredIntegrations.map((item) => (
          <div
            key={item.id}
            className={`p-5 rounded-2xl bg-zinc-950/80 border flex flex-col justify-between min-h-[180px] hover:scale-[1.01] hover:border-emerald-500/20 transition-all font-mono group
              ${item.connected ? 'border-emerald-500/20' : 'border-zinc-900'}`}
          >
            <div className="space-y-3">
              <div className="flex justify-between items-start">
                <span className="text-3xl leading-none">{item.icon}</span>
                <span className="text-[7px] font-black text-zinc-500 bg-zinc-900 border border-emerald-950 px-2 py-0.5 rounded uppercase">
                  {item.category}
                </span>
              </div>
              <div>
                <p className="text-xs font-black text-white uppercase tracking-tight">{item.name}</p>
                <p className="text-[9px] text-zinc-500 uppercase mt-1 leading-normal font-medium">{item.desc}</p>
              </div>
            </div>

            <div className="flex justify-between items-center border-t border-emerald-900/5 pt-3.5 mt-4">
              <div className="flex items-center gap-1.5 text-[8px] font-black uppercase">
                <div className={`w-1.5 h-1.5 rounded-full ${item.connected ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-700'}`} />
                <span className={item.connected ? 'text-emerald-500' : 'text-zinc-600'}>
                  {item.connected ? 'Connected' : 'Not Connected'}
                </span>
              </div>

              <button
                onClick={() => setConfiguring(item)}
                className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase transition-all
                  ${item.connected 
                    ? 'bg-zinc-900 border border-emerald-900/20 text-emerald-500 hover:bg-emerald-600 hover:text-black' 
                    : 'bg-emerald-600 text-black font-black hover:bg-emerald-500 hover:shadow-[0_0_8px_#10b981]'}`}
              >
                {item.connected ? 'Configure' : 'Connect'}
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* CONFIG DRAWER (Right Slide-over) */}
      <AnimatePresence>
        {configuring && (
          <div className="fixed inset-0 z-[150] flex justify-end">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => { if (!testing) { setConfiguring(null); setTestResult(null); } }}
              className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            />

            {/* Drawer Container */}
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="relative w-full max-w-sm bg-zinc-950 border-l border-emerald-500/20 h-full shadow-2xl flex flex-col"
            >
              {/* Header */}
              <div className="p-6 border-b border-emerald-900/10 flex justify-between items-center bg-black/40 font-mono">
                <div className="flex items-center gap-3">
                  <span className="text-3xl">{configuring.icon}</span>
                  <div>
                    <h3 className="text-xs font-black text-white uppercase">{configuring.name}</h3>
                    <p className="text-[8px] text-zinc-500 uppercase mt-0.5">{configuring.category} integration setup</p>
                  </div>
                </div>
                <button 
                  onClick={() => { setConfiguring(null); setTestResult(null); }} 
                  className="p-2 rounded bg-zinc-900 border border-emerald-950 text-zinc-500 hover:text-white"
                  disabled={testing}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Body */}
              <div className="flex-1 overflow-y-auto p-6 custom-scrollbar space-y-6 font-mono text-xs uppercase">
                {/* Status card */}
                <div className={`p-3 rounded-xl border flex items-center justify-between font-mono text-[9px] font-black uppercase
                  ${configuring.connected ? 'bg-emerald-950/10 border-emerald-500/20 text-emerald-400' : 'bg-zinc-900/60 border-zinc-800 text-zinc-500'}`}>
                  <div className="flex items-center gap-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${configuring.connected ? 'bg-emerald-500 animate-pulse' : 'bg-zinc-600'}`} />
                    <span>STATUS: {configuring.connected ? 'CONNECTED' : 'DISCONNECTED'}</span>
                  </div>
                  {configuring.connected && <span className="text-[7px] text-zinc-500">SYNC: {configuring.lastSync}</span>}
                </div>

                {/* Connection Form */}
                <div className="space-y-4">
                  <p className="text-[8px] font-black text-zinc-500 tracking-widest border-b border-emerald-900/10 pb-1.5">Platform Credentials</p>
                  {renderConnectionForm(configuring.category)}
                </div>

                {/* Test results banner */}
                <AnimatePresence>
                  {testResult && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={`p-3 rounded-xl border flex gap-2.5 items-start text-[9px] font-mono uppercase leading-normal
                        ${testResult === 'success' ? 'bg-emerald-950/15 border-emerald-500/20 text-emerald-400' : 'bg-red-950/15 border-red-500/20 text-red-400'}`}
                    >
                      {testResult === 'success' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 flex-shrink-0 text-emerald-500" />
                          <div>
                            <span className="font-black">TEST SUCCESSFUL:</span>
                            <p className="mt-0.5 text-zinc-400">Verifiable connection established. Mock telemetry event transmitted and anchored successfully.</p>
                          </div>
                        </>
                      ) : (
                        <>
                          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500 animate-pulse" />
                          <div>
                            <span className="font-black">TEST FAILED:</span>
                            <p className="mt-0.5 text-zinc-400">Handshake negotiations rejected. Please verify URL endpoints, auth credentials tokens, and TLS whitelist rules.</p>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Actions */}
                <div className="space-y-3 pt-4 border-t border-emerald-900/5">
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testing}
                    className="w-full py-3 rounded-xl border border-emerald-500/20 text-emerald-500 bg-emerald-950/5 font-black hover:bg-emerald-500 hover:text-black transition-colors flex items-center justify-center gap-2"
                  >
                    {testing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>TESTING CONNECTION...</span>
                      </>
                    ) : (
                      <>
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>TEST CONNECTION</span>
                      </>
                    )}
                  </button>

                  <Button
                    onClick={handleSaveConfig}
                    disabled={testing}
                    className="w-full py-3"
                  >
                    SAVE PLATFORM CONFIG
                  </Button>

                  {configuring.connected && (
                    <button
                      type="button"
                      onClick={handleDisconnect}
                      disabled={testing}
                      className="w-full py-3 rounded-xl border border-red-950 text-red-500 hover:bg-red-600 hover:text-white transition-colors font-black"
                    >
                      DISCONNECT PLATFORM
                    </button>
                  )}
                </div>

                {/* Sync history logs (when connected) */}
                {configuring.connected && (
                  <div className="space-y-3 pt-6 border-t border-emerald-900/5">
                    <p className="text-[8px] font-bold text-zinc-500 tracking-widest uppercase">Last 3 Sync Events</p>
                    <div className="border border-emerald-950 rounded-xl overflow-hidden text-[8px] uppercase">
                      <div className="grid grid-cols-4 bg-black/60 p-2 font-black text-zinc-500 border-b border-emerald-950">
                        <span>Timestamp</span>
                        <span>Events</span>
                        <span>State</span>
                        <span className="text-right">Latency</span>
                      </div>
                      {[
                        { time: '14:22', events: 142, status: 'Success', duration: '0.8s' },
                        { time: '13:22', events: 98, status: 'Success', duration: '0.6s' },
                        { time: '12:22', events: 210, status: 'Success', duration: '1.2s' }
                      ].map((sync, sidx) => (
                        <div key={sidx} className="grid grid-cols-4 p-2 text-zinc-400 border-b border-emerald-900/5 last:border-b-0 hover:bg-black/20">
                          <span>{sync.time}</span>
                          <span className="font-bold text-white">{sync.events}</span>
                          <span className="text-emerald-500 font-bold">{sync.status}</span>
                          <span className="text-right">{sync.duration}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default IntegrationsHub;
