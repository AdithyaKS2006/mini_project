import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Terminal, Code, BookOpen, Download, Copy, Check, ChevronDown, ChevronUp, 
  ExternalLink, Layers, ArrowRight, ShieldCheck, Play 
} from 'lucide-react';
import Card from '../ui/Card';
import Button from '../ui/Button';
import toast from 'react-hot-toast';

const ApiDocs = () => {
  const [selectedEndpoint, setSelectedEndpoint] = useState(null);
  const [codeTab, setCodeTab] = useState('python');
  
  // Accordion state for endpoint groups (tags)
  const [expandedTags, setExpandedTags] = useState({
    'Threat Detection': true,
    'Blockchain': true,
    'Sandbox': true,
    'AI': true,
    'Threat Intelligence': true,
    'Auth': true,
    'Collaboration': true,
  });

  // Accordion state for changelog items
  const [expandedChangelog, setExpandedChangelog] = useState({
    'v2.0': false,
    'v1.5': false,
    'v1.0': false,
  });

  const ENDPOINTS = [
    { 
      id: 'e1',
      method: 'POST', 
      path: '/api/v1/analyze/packet/', 
      tag: 'Threat Detection', 
      desc: 'Upload raw PCAP network transaction data for high-speed behavioral anomaly detection.', 
      params: [
        { name: 'file', type: 'file', required: true, desc: 'Raw packet capture file payload.' }, 
        { name: 'depth', type: 'string', required: false, desc: 'Analysis depth scale: (standard, deep).' }
      ], 
      response: '{\n  "executive_summary": "Suspicious DNS entropy queries surfaced.",\n  "anomalies": [\n    {\n      "id": "ANOM-048",\n      "type": "High Entropy Query"\n    }\n  ],\n  "flagged_ips": [\n    "185.220.101.45"\n  ]\n}' 
    },
    { 
      id: 'e2',
      method: 'GET', 
      path: '/api/v1/blockchain/verify/', 
      tag: 'Blockchain', 
      desc: 'Check the immutability anchoring status of a specific Threat Indicator ID.', 
      params: [
        { name: 'threat_id', type: 'string', required: true, desc: 'Ident hash of target indicator record.' }
      ], 
      response: '{\n  "verified": true,\n  "tx_hash": "0x4b78...df92",\n  "block": 18420847\n}' 
    },
    { 
      id: 'e3',
      method: 'POST', 
      path: '/api/v1/sandbox/detonate/', 
      tag: 'Sandbox', 
      desc: 'Submit a file hash or binary payload to the virtual sandbox detonation sequence.', 
      params: [
        { name: 'hash', type: 'string', required: true, desc: 'Target MD5/SHA256 binary hash signature.' },
        { name: 'os', type: 'string', required: false, desc: 'OS Target environment: (win10, linux_x64).' }
      ], 
      response: '{\n  "score": 87,\n  "family": "Emotet",\n  "confidence": 94.2,\n  "report_url": "https://cybersandbox.io/sandbox/rep/8472"\n}' 
    },
    { 
      id: 'e4',
      method: 'POST', 
      path: '/api/v1/guru/query/', 
      tag: 'AI', 
      desc: 'Interact programmatically with the Gemini-powered Cyber Guru virtual assistance daemon.', 
      params: [
        { name: 'query', type: 'string', required: true, desc: 'Natural language diagnostic prompt query.' },
        { name: 'context', type: 'string', required: false, desc: 'Active environment metadata packet payload.' }
      ], 
      response: '{\n  "response": "Ensure port 445 (SMB) containment is strictly active.",\n  "sources": [\n    "NIST SP 800-61 Rev 2"\n  ],\n  "mitre_refs": [\n    "T1021.002"\n  ]\n}' 
    },
    { 
      id: 'e5',
      method: 'GET', 
      path: '/api/v1/threats/', 
      tag: 'Threat Intelligence', 
      desc: 'Retrieve validated threat indicators with advanced filtering params.', 
      params: [
        { name: 'severity', type: 'string', required: false, desc: 'Filter by level: (CRITICAL, HIGH, MEDIUM).' },
        { name: 'limit', type: 'integer', required: false, desc: 'Total indicator returns limit. (default: 10).' }
      ], 
      response: '[\n  {\n    "id": "THREAT-084",\n    "type": "IP",\n    "value": "185.220.101.45",\n    "severity": "CRITICAL"\n  }\n]' 
    },
    { 
      id: 'e6',
      method: 'POST', 
      path: '/api/v1/auth/login/', 
      tag: 'Auth', 
      desc: 'Authenticate operator terminals and receive secure JWT tokens.', 
      params: [
        { name: 'email', type: 'string', required: true, desc: 'Operator terminal email credential.' },
        { name: 'password', type: 'string', required: true, desc: 'Operator authentication pass string.' }
      ], 
      response: '{\n  "access": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",\n  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",\n  "role": "Analyst"\n}' 
    },
    { 
      id: 'e7',
      method: 'POST', 
      path: '/api/v1/incidents/', 
      tag: 'Collaboration', 
      desc: 'Anchor a new security incident case file within the global collaboration log.', 
      params: [
        { name: 'title', type: 'string', required: true, desc: 'Incident descriptor case title.' },
        { name: 'severity', type: 'string', required: true, desc: 'Case severity limits: (CRITICAL, HIGH).' }
      ], 
      response: '{\n  "id": "INC-2024-006",\n  "status": "New",\n  "created": "2024-05-19T21:42:01Z"\n}' 
    },
    { 
      id: 'e8',
      method: 'GET', 
      path: '/api/v2/ai/autohunt/results/', 
      tag: 'AI', 
      desc: 'List historical AutoHunt threat campaign audit records.', 
      params: [
        { name: 'limit', type: 'integer', required: false, desc: 'Record returns limit. (default: 10).' }
      ], 
      response: '[\n  {\n    "hypothesis": "Suspected DNS tunneling exfil.",\n    "findings": 4,\n    "severity": "CRITICAL"\n  }\n]' 
    },
    { 
      id: 'e9',
      method: 'POST', 
      path: '/api/v2/blockchain/evidence/anchor/', 
      tag: 'Blockchain', 
      desc: 'Commit file hashes and associated context metadata to ledger smart contracts.', 
      params: [
        { name: 'hash', type: 'string', required: true, desc: 'Target MD5/SHA256 evidence record signature.' },
        { name: 'metadata', type: 'object', required: false, desc: 'Case context key-value parameter payloads.' }
      ], 
      response: '{\n  "tx_hash": "0x8f2d...b15c",\n  "status": "pending"\n}' 
    },
    { 
      id: 'ea',
      method: 'POST', 
      path: '/api/v2/ai/nlq/parse/', 
      tag: 'AI', 
      desc: 'Translate natural language queries into structured database filter JSON formats.', 
      params: [
        { name: 'query', type: 'string', required: true, desc: 'Natural language query prompt string.' }
      ], 
      response: '{\n  "filters": {\n    "severity": "CRITICAL"\n  },\n  "viz_type": "bar_chart",\n  "confidence": 0.92\n}' 
    },
  ];

  const getTagColorClass = (tag) => {
    switch (tag) {
      case 'Threat Detection': return 'text-emerald-400 border-emerald-950';
      case 'Blockchain': return 'text-blue-400 border-blue-950';
      case 'Sandbox': return 'text-orange-400 border-orange-950';
      case 'AI': return 'text-purple-400 border-purple-950';
      case 'Threat Intelligence': return 'text-teal-400 border-teal-950';
      case 'Auth': return 'text-red-400 border-red-950';
      case 'Collaboration': return 'text-indigo-400 border-indigo-950';
      default: return 'text-zinc-400 border-zinc-900';
    }
  };

  const getMethodBadgeClass = (method) => {
    switch (method) {
      case 'GET': return 'text-emerald-400 bg-emerald-950/20 border-emerald-500/20';
      case 'POST': return 'text-blue-400 bg-blue-950/20 border-blue-500/20';
      default: return 'text-zinc-400 bg-zinc-900 border-zinc-800';
    }
  };

  // Group endpoints by tag
  const groups = {};
  ENDPOINTS.forEach(e => {
    if (!groups[e.tag]) groups[e.tag] = [];
    groups[e.tag].push(e);
  });

  // Generate templates for code block tabs
  const generateSnippet = (ep, lang) => {
    const formattedParams = {};
    ep.params.forEach(p => {
      formattedParams[p.name] = p.type === 'integer' ? 10 : p.type === 'file' ? '<BINARY_PAYLOAD>' : 'string_value';
    });
    const paramJson = JSON.stringify(formattedParams, null, 2);

    if (lang === 'python') {
      return `import requests\n\nheaders = {\n    "Authorization": "Bearer <JWT_TOKEN>"\n}\n\nresponse = requests.${ep.method.toLowerCase()}(\n    "https://api.cybersandbox.io${ep.path}",\n    headers=headers,\n    json=${paramJson.replace(/\n/g, '\n    ')}\n)\n\nprint(response.json())`;
    }

    if (lang === 'javascript') {
      return `const response = await fetch("https://api.cybersandbox.io${ep.path}", {\n    method: "${ep.method}",\n    headers: {\n        "Authorization": "Bearer <JWT_TOKEN>",\n        "Content-Type": "application/json"\n    },\n    body: JSON.stringify(${paramJson.replace(/\n/g, '\n    ')})\n});\n\nconst data = await response.json();\nconsole.info(data);`;
    }

    if (lang === 'curl') {
      return `curl -X ${ep.method} "https://api.cybersandbox.io${ep.path}" \\\n     -H "Authorization: Bearer <JWT_TOKEN>" \\\n     -H "Content-Type: application/json" \\\n     -d '${paramJson.replace(/\n/g, '\n     ')}'`;
    }

    return '';
  };

  const handleCopyCode = (code) => {
    navigator.clipboard.writeText(code);
    toast.success("Code snippet copied to clipboard!");
  };

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-black text-white uppercase tracking-tighter">API Documentation</h1>
        <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mt-1">Programmatic interface references & SDKs</p>
      </div>

      {/* Main Endpoint layout */}
      <div className="flex flex-col lg:flex-row gap-6 items-stretch">
        
        {/* LEFT PANEL: Endpoint index (260px wide fixed) */}
        <div className="w-full lg:w-[280px] flex-shrink-0 space-y-4">
          <Card title="API Endpoints" subtitle="Services index catalog">
            <div className="space-y-3 mt-3 font-mono text-[9px] uppercase">
              {Object.keys(groups).map((tagName) => {
                const isTagExpanded = expandedTags[tagName];
                const list = groups[tagName];
                return (
                  <div key={tagName} className="space-y-1">
                    {/* Tag Header Accordion click */}
                    <button
                      type="button"
                      onClick={() => setExpandedTags({ ...expandedTags, [tagName]: !isTagExpanded })}
                      className={`w-full p-2 border rounded-lg flex items-center justify-between text-[8px] font-black transition-all
                        ${getTagColorClass(tagName)} bg-zinc-950/20`}
                    >
                      <span>{tagName}</span>
                      {isTagExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                    </button>

                    {/* Endpoint lists */}
                    <AnimatePresence>
                      {isTagExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="pl-2 space-y-1 overflow-hidden"
                        >
                          {list.map((ep) => {
                            const isSelected = selectedEndpoint?.id === ep.id;
                            return (
                              <button
                                key={ep.id}
                                type="button"
                                onClick={() => setSelectedEndpoint(ep)}
                                className={`w-full p-2 rounded-lg flex items-center gap-2 border text-left transition-all group
                                  ${isSelected 
                                    ? 'border-emerald-500 bg-emerald-950/5 text-emerald-400 font-bold' 
                                    : 'border-transparent hover:border-zinc-900 text-zinc-500 hover:text-white'}`}
                              >
                                <span className={`text-[7px] border px-1 py-0.2 rounded font-black flex-shrink-0 ${getMethodBadgeClass(ep.method)}`}>
                                  {ep.method}
                                </span>
                                <span className="font-mono text-[9px] truncate tracking-tight">{ep.path}</span>
                              </button>
                            );
                          })}
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </Card>
        </div>

        {/* RIGHT PANEL: Details canvas */}
        <div className="flex-1 min-w-0">
          
          <AnimatePresence mode="wait">
            {!selectedEndpoint ? (
              /* Welcome Overview */
              <motion.div
                key="welcome"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="h-full"
              >
                <Card title="Rest API Overview" subtitle="Anchor integrations on programmatic interfaces">
                  <div className="space-y-6 mt-4 font-mono text-xs uppercase text-zinc-400 leading-relaxed">
                    
                    <div className="p-4 bg-zinc-950 border border-emerald-900/10 rounded-2xl flex gap-3 text-[10px] leading-normal items-start">
                      <BookOpen className="w-5 h-5 text-emerald-500 flex-shrink-0" />
                      <div>
                        <span className="font-black text-white">RESTFUL ENDPOINT COMPENDIUM</span>
                        <p className="mt-1 text-zinc-500">Every endpoint is anchored behind JWT token authorizations. Ensure tokens are appended inside standard request headers. API queries are processed over SSL/TLS secure boundaries.</p>
                      </div>
                    </div>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t border-emerald-900/5">
                      {[
                        { label: 'Active Endpoints', val: '10' },
                        { label: 'API Versions', val: 'v1 / v2' },
                        { label: 'Token Vault', val: 'JWT RSA' },
                        { label: 'Gemini Engine', val: 'Active' }
                      ].map((st, idx) => (
                        <div key={idx} className="bg-black/40 border border-emerald-950/20 p-3 rounded-xl">
                          <span className="text-[7px] text-zinc-500 block uppercase font-bold">{st.label}</span>
                          <span className="text-sm font-black text-white block mt-1">{st.val}</span>
                        </div>
                      ))}
                    </div>

                    <p className="text-[10px] text-zinc-500 uppercase mt-4">
                      Select an endpoint from the left directory sidebar panel to access parameter tables, validation rules, secure JSON response examples, and tabbed code snippets in Python, JavaScript, and cURL commands.
                    </p>

                  </div>
                </Card>
              </motion.div>
            ) : (
              /* Endpoint Detail */
              <motion.div
                key="detail"
                initial={{ opacity: 0, y: 5 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="space-y-6"
              >
                <Card 
                  title={`${selectedEndpoint.tag} Module`} 
                  subtitle="Detailed endpoint routing parameters"
                >
                  <div className="space-y-6 mt-4 font-mono text-xs uppercase">
                    
                    {/* Header: Method + Path */}
                    <div className="flex flex-wrap items-center gap-3 bg-black/40 p-4 border border-emerald-950/20 rounded-xl">
                      <span className={`text-[10px] border px-2 py-0.5 rounded font-black ${getMethodBadgeClass(selectedEndpoint.method)}`}>
                        {selectedEndpoint.method}
                      </span>
                      <code className="text-white font-black text-xs break-all tracking-tight uppercase">
                        {selectedEndpoint.path}
                      </code>
                    </div>

                    {/* Description */}
                    <p className="text-[11px] text-zinc-400 leading-relaxed uppercase">{selectedEndpoint.desc}</p>

                    {/* Parameters Table */}
                    <div className="space-y-2 border-t border-emerald-900/5 pt-4">
                      <span className="text-[8px] font-black text-zinc-500 block tracking-widest">Request Parameters</span>
                      <div className="overflow-x-auto w-full border border-emerald-950 rounded-xl">
                        <table className="w-full border-collapse text-left text-[10px] bg-black/20">
                          <thead>
                            <tr className="bg-black/60 border-b border-emerald-950 text-[8px] font-black text-zinc-500">
                              <th className="p-3">Field Name</th>
                              <th className="p-3">Type</th>
                              <th className="p-3">Requirement</th>
                              <th className="p-3 pr-2">Descriptor</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-emerald-900/5">
                            {selectedEndpoint.params.map((pm, idx) => (
                              <tr key={idx} className="hover:bg-black/20 text-zinc-400">
                                <td className="p-3 font-bold text-white font-mono">{pm.name}</td>
                                <td className="p-3 text-emerald-500 font-bold">{pm.type}</td>
                                <td className="p-3">
                                  {pm.required ? (
                                    <span className="text-red-500 font-black">REQUIRED</span>
                                  ) : (
                                    <span className="text-zinc-600">OPTIONAL</span>
                                  )}
                                </td>
                                <td className="p-3 pr-2 lowercase first-letter:uppercase">{pm.desc}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Side-by-side Response & Code tabs */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-emerald-900/5">
                      
                      {/* JSON Response Example */}
                      <div className="space-y-2">
                        <span className="text-[8px] font-black text-zinc-500 block tracking-widest">Response Schema</span>
                        <div className="p-4 bg-zinc-900/60 border border-emerald-950 rounded-xl max-h-[220px] overflow-y-auto custom-scrollbar">
                          <pre className="text-emerald-400 font-mono text-[9px] leading-relaxed select-all">
                            <code>{selectedEndpoint.response}</code>
                          </pre>
                        </div>
                      </div>

                      {/* Code Examples tabs */}
                      <div className="space-y-2">
                        <div className="flex justify-between items-center">
                          <span className="text-[8px] font-black text-zinc-500 block tracking-widest">Code Snippets</span>
                          <div className="flex gap-1">
                            {['python', 'javascript', 'curl'].map(lang => (
                              <button
                                key={lang}
                                onClick={() => setCodeTab(lang)}
                                className={`px-2 py-0.5 rounded text-[7px] font-black uppercase tracking-tighter transition-all
                                  ${codeTab === lang 
                                    ? 'bg-zinc-800 text-white border border-zinc-700' 
                                    : 'bg-zinc-950 border border-emerald-950/20 text-zinc-500'}`}
                              >
                                {lang}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Code box */}
                        <div className="relative group">
                          <div className="p-4 bg-zinc-900/80 border border-emerald-950 rounded-xl max-h-[220px] overflow-y-auto custom-scrollbar font-mono text-[9px] text-zinc-300 leading-normal">
                            <pre><code>{generateSnippet(selectedEndpoint, codeTab)}</code></pre>
                          </div>
                          
                          {/* Copy button */}
                          <button
                            onClick={() => handleCopyCode(generateSnippet(selectedEndpoint, codeTab))}
                            className="absolute right-3 top-3 p-1.5 rounded bg-zinc-900 border border-emerald-900/10 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-all opacity-0 group-hover:opacity-100"
                            title="Copy snippet"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                    </div>

                  </div>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

        </div>

      </div>

      {/* BOTTOM SECTION: SDK & CHANGELOG */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
        
        {/* SDK Download Row */}
        <div className="lg:col-span-1">
          <Card title="Developer SDKs" subtitle="Official client libraries libraries download">
            <div className="space-y-3.5 mt-4 font-mono text-xs uppercase">
              
              {/* SDK Item 1 */}
              <div className="p-3.5 bg-zinc-950/60 border border-emerald-900/5 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black text-white block">Python SDK v1.2.0</span>
                  <span className="text-[7.5px] text-zinc-500 block font-bold mt-0.5">Anchor threat pipelines programmatically</span>
                </div>
                <button
                  onClick={() => toast.success("Downloading Python SDK bundle...")}
                  className="p-2 rounded-lg bg-zinc-900 border border-emerald-900/10 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-colors"
                  title="Download SDK"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>

              {/* SDK Item 2 */}
              <div className="p-3.5 bg-zinc-950/60 border border-emerald-900/5 rounded-xl flex items-center justify-between gap-4">
                <div>
                  <span className="text-[10px] font-black text-white block">Node.js SDK v1.1.0</span>
                  <span className="text-[7.5px] text-zinc-500 block font-bold mt-0.5">Integrate JS backend daemons securely</span>
                </div>
                <button
                  onClick={() => toast.success("Downloading JavaScript SDK bundle...")}
                  className="p-2 rounded-lg bg-zinc-900 border border-emerald-900/10 text-emerald-500 hover:bg-emerald-500 hover:text-black transition-colors"
                  title="Download SDK"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>

            </div>
          </Card>
        </div>

        {/* CHANGELOG Accordions */}
        <div className="lg:col-span-2">
          <Card title="API Changelog Ledger" subtitle="Historical record of programming interface updates">
            <div className="space-y-2 mt-4 font-mono text-[9px] uppercase">
              
              {[
                { 
                  version: 'v2.0', 
                  date: '2024-05-01', 
                  changes: ['Added AutoHunt endpoints for autonomous briefs', 'ZK Proof validation engine API', 'NLQ natural language database translator parsing'] 
                },
                { 
                  version: 'v1.5', 
                  date: '2024-03-15', 
                  changes: ['Added smart contract evidence vault anchoring', 'Security governance voting ledger API'] 
                },
                { 
                  version: 'v1.0', 
                  date: '2024-01-01', 
                  changes: ['Initial REST release and gateway provisioning', 'Core sandbox detonation and file query endpoints'] 
                }
              ].map((log) => {
                const isChExpanded = expandedChangelog[log.version];
                return (
                  <div key={log.version} className="border border-emerald-950 rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setExpandedChangelog({ ...expandedChangelog, [log.version]: !isChExpanded })}
                      className="w-full p-3 bg-black/40 hover:bg-black/60 flex items-center justify-between font-black text-white transition-all text-left"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-emerald-400 font-bold">{log.version}</span>
                        <span className="text-[8px] text-zinc-500">Released: {log.date}</span>
                      </div>
                      {isChExpanded ? <ChevronUp className="w-4 h-4 text-zinc-500" /> : <ChevronDown className="w-4 h-4 text-zinc-500" />}
                    </button>

                    <AnimatePresence>
                      {isChExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden bg-black/20"
                        >
                          <ul className="p-3.5 space-y-2 text-zinc-400 list-disc pl-6 leading-normal font-bold">
                            {log.changes.map((chText, cidx) => (
                              <li key={cidx} className="lowercase first-letter:uppercase">{chText}</li>
                            ))}
                          </ul>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}

            </div>
          </Card>
        </div>

      </div>

    </div>
  );
};

export default ApiDocs;
