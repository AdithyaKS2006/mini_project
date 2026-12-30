export const ROLES = {
  ANALYST: 'Analyst',
  VALIDATOR: 'Validator',
  ADMIN: 'Administrator'
};

export const MOCK_USERS = [
  { id: 'u1', name: 'Adithya K S', role: ROLES.ADMIN, avatar: 'AK' },
  { id: 'u2', name: 'Analyst Jane', role: ROLES.ANALYST, avatar: 'AJ' },
  { id: 'u3', name: 'Validator Bob', role: ROLES.VALIDATOR, avatar: 'VB' },
];

export const SEVERITY = {
  CRITICAL: { label: 'Critical', color: 'bg-red-600', text: 'text-white' },
  HIGH: { label: 'High', color: 'bg-orange-600', text: 'text-white' },
  MEDIUM: { label: 'Medium', color: 'bg-yellow-500', text: 'text-gray-900' },
  LOW: { label: 'Low', color: 'bg-emerald-600', text: 'text-white' },
  INFO: { label: 'Info', color: 'bg-emerald-500', text: 'text-white' }
};

export const MOCK_INCIDENTS = [
  { id: 'INC-2024-001', title: 'Active Ransomware Campaign — Finance Systems', severity: 'CRITICAL', status: 'Triaging', sla: '2h 14m', lead: 'J. Smith', iocs: 8 },
  { id: 'INC-2024-002', title: 'Suspected APT28 C2 Beaconing', severity: 'HIGH', status: 'Contained', sla: '8h 02m', lead: 'A. Patel', iocs: 3 },
  { id: 'INC-2024-003', title: 'Mass Phishing Wave — HR Department', severity: 'HIGH', status: 'New', sla: '22h 30m', lead: 'M. Chen', iocs: 14 },
  { id: 'INC-2024-004', title: 'Insider Threat Lateral Movement', severity: 'MEDIUM', status: 'Eradicating', sla: '47h 00m', lead: 'J. Smith', iocs: 2 },
  { id: 'INC-2024-005', title: 'Misconfigured S3 Bucket Exposure', severity: 'LOW', status: 'Resolved', sla: 'Closed', lead: 'A. Patel', iocs: 1 },
];

export const MOCK_CAMPAIGNS = [
  { id: 'CAMP-001', name: 'Operation Ghost Protocol', iocs: 14, actor: 'Lazarus Group', confidence: 87, status: 'Active' },
  { id: 'CAMP-002', name: 'SolarShadow', iocs: 8, actor: 'APT29', confidence: 72, status: 'Monitoring' },
];

export const MOCK_INTEGRATIONS = [
  { id: 'splunk', name: 'Splunk', category: 'SIEM', desc: 'Push IoCs via HTTP Event Collector', connected: false, icon: '⚡' },
  { id: 'sentinel', name: 'Microsoft Sentinel', category: 'SIEM', desc: 'Stream events to Sentinel workspace', connected: false, icon: '🛡️' },
  { id: 'qradar', name: 'IBM QRadar', category: 'SIEM', desc: 'Bidirectional offense and IoC sync', connected: false, icon: '🔵' },
  { id: 'elastic', name: 'Elastic SIEM', category: 'SIEM', desc: 'Index all events to Elasticsearch', connected: false, icon: '🔍' },
  { id: 'chronicle', name: 'Google Chronicle', category: 'SIEM', desc: 'Forward IoCs as UDM events', connected: false, icon: '📊' },
  { id: 'jira', name: 'Jira Software', category: 'Ticketing', desc: 'Auto-create issues from incidents', connected: false, icon: '🎯' },
  { id: 'servicenow', name: 'ServiceNow', category: 'Ticketing', desc: 'ITSM incident and change management', connected: false, icon: '🔧' },
  { id: 'pagerduty', name: 'PagerDuty', category: 'Ticketing', desc: 'Alert routing for critical incidents', connected: false, icon: '🚨' },
  { id: 'opsgenie', name: 'Opsgenie', category: 'Ticketing', desc: 'On-call routing by threat category', connected: false, icon: '📟' },
  { id: 'slack', name: 'Slack', category: 'Communication', desc: 'Threat alerts and slash commands', connected: true, icon: '💬' },
  { id: 'teams', name: 'Microsoft Teams', category: 'Communication', desc: 'Adaptive cards and Teams bot', connected: false, icon: '🔷' },
  { id: 'webhook', name: 'Webhook (Generic)', category: 'Communication', desc: 'POST JSON to any HTTP endpoint', connected: false, icon: '🔗' },
  { id: 'virustotal', name: 'VirusTotal', category: 'Threat Intel', desc: 'File hash and IP reputation scores', connected: false, icon: '🦠' },
  { id: 'shodan', name: 'Shodan', category: 'Threat Intel', desc: 'IP open ports and service discovery', connected: false, icon: '🔭' },
  { id: 'abuseipdb', name: 'AbuseIPDB', category: 'Threat Intel', desc: 'IP abuse confidence scores', connected: false, icon: '⚠️' },
  { id: 'misp', name: 'MISP', category: 'Threat Intel', desc: 'Bidirectional IoC sync with MISP', connected: false, icon: '🔄' },
  { id: 'otx', name: 'AlienVault OTX', category: 'Threat Intel', desc: 'Subscribe to OTX pulses', connected: false, icon: '👽' },
  { id: 'recordedfuture', name: 'Recorded Future', category: 'Threat Intel', desc: 'Risk scores and threat actor data', connected: false, icon: '📡' },
  { id: 'guardduty', name: 'AWS GuardDuty', category: 'Cloud', desc: 'Import findings as IoCs', connected: false, icon: '☁️' },
  { id: 'azuredefender', name: 'Azure Defender', category: 'Cloud', desc: 'Security alert ingestion', connected: false, icon: '🔷' },
  { id: 'gcpscc', name: 'GCP Security Command Center', category: 'Cloud', desc: 'SCC finding import', connected: false, icon: '🟢' },
  { id: 's3logs', name: 'AWS S3 Log Ingest', category: 'Cloud', desc: 'VPC Flow Logs, CloudTrail, ALB', connected: false, icon: '🪣' },
  { id: 'okta', name: 'Okta', category: 'Identity', desc: 'SAML 2.0 SSO and SCIM provisioning', connected: false, icon: '🔐' },
  { id: 'azuread', name: 'Azure Active Directory', category: 'Identity', desc: 'Azure AD SSO and group sync', connected: false, icon: '🏢' },
  { id: 'googlews', name: 'Google Workspace', category: 'Identity', desc: 'Google SSO and directory sync', connected: false, icon: '🔑' },
];

export const MOCK_PLAYBOOKS = [
  { id: 'pb-1', title: 'Ransomware Response', category: 'Ransomware', steps: 7, updated: '2024-05-10', steps_list: [
    { title: 'Isolate Systems', desc: 'Immediately disconnect affected endpoints from the network.', initials: 'JS' },
    { title: 'Identify Family', desc: 'Run sandbox analysis to identify ransomware variant.', initials: 'AP' },
    { title: 'Notify Stakeholders', desc: 'Alert CISO, legal, and PR teams of the incident.', initials: 'MC' },
    { title: 'Preserve Evidence', desc: 'Secure memory dumps and logs for forensic analysis.', initials: 'JS' },
    { title: 'Eradicate', desc: 'Remove malicious binaries and close entry vectors.', initials: 'AP' },
    { title: 'Recover', desc: 'Restore from verified offline backups.', initials: 'MC' },
    { title: 'Post-Mortem', desc: 'Conduct internal review and update defenses.', initials: 'JS' }
  ] },
  { id: 'pb-2', title: 'DDoS Mitigation', category: 'DDoS', steps: 8, updated: '2024-05-08', steps_list: [] },
  { id: 'pb-3', title: 'Phishing Investigation', category: 'Phishing', steps: 10, updated: '2024-05-15', steps_list: [] },
  { id: 'pb-4', title: 'Supply Chain Compromise', category: 'Supply Chain', steps: 15, updated: '2024-04-28', steps_list: [] },
  { id: 'pb-5', title: 'Insider Threat Response', category: 'Insider Threat', steps: 9, updated: '2024-05-01', steps_list: [] },
  { id: 'pb-6', title: 'Zero-Day Exploitation', category: 'Exploit', steps: 14, updated: '2024-05-12', steps_list: [] },
  { id: 'pb-7', title: 'Data Exfiltration', category: 'Exfiltration', steps: 11, updated: '2024-05-06', steps_list: [] },
  { id: 'pb-8', title: 'C2 Beaconing', category: 'C2', steps: 7, updated: '2024-05-14', steps_list: [] },
  { id: 'pb-9', title: 'Credential Stuffing', category: 'Phishing', steps: 6, updated: '2024-05-09', steps_list: [] },
  { id: 'pb-10', title: 'Cloud Misconfiguration', category: 'Supply Chain', steps: 8, updated: '2024-05-11', steps_list: [] },
  { id: 'pb-11', title: 'Lateral Movement', category: 'Insider Threat', steps: 10, updated: '2024-05-03', steps_list: [] },
  { id: 'pb-12', title: 'Malware Persistence', category: 'Ransomware', steps: 13, updated: '2024-05-07', steps_list: [] },
];

export const MITRE_TECHNIQUES = [
  { id: 'T1059.001', name: 'PowerShell', tactic: 'Execution' },
  { id: 'T1071.001', name: 'Web Protocols', tactic: 'C2' },
  { id: 'T1547.001', name: 'Registry Run Keys', tactic: 'Persistence' },
  { id: 'T1055', name: 'Process Injection', tactic: 'Defense Evasion' },
  { id: 'T1041', name: 'Exfiltration Over C2', tactic: 'Exfiltration' },
  { id: 'T1082', name: 'System Information Discovery', tactic: 'Discovery' },
  { id: 'T1486', name: 'Data Encrypted for Impact', tactic: 'Impact' },
  { id: 'T1190', name: 'Exploit Public-Facing Application', tactic: 'Initial Access' },
];

export const INITIAL_NOTIFICATIONS = [
  { id: 'n1', type: 'CRITICAL_THREAT', title: 'Critical Alert', message: 'Malicious IP 185.220.101.45 detected in live stream.', read: false, page: 'threat-feed', time: '2 min ago' },
  { id: 'n2', type: 'VALIDATION', title: 'Validation Request', message: 'IoC hash a3f8c21d requires your validation.', read: false, page: 'blockchain/contracts', time: '8 min ago' },
  { id: 'n3', type: 'INCIDENT', title: 'Incident Assigned', message: 'You are now lead on INC-2024-001.', read: false, page: 'incidents', time: '15 min ago' },
  { id: 'n4', type: 'SANDBOX', title: 'Sandbox Complete', message: 'Detonation of Emotet sample finished. Score: 87/100.', read: true, page: 'analyzer/sandbox', time: '32 min ago' },
  { id: 'n5', type: 'REPORT', title: 'Report Ready', message: 'Weekly SOC summary report is ready to download.', read: true, page: 'reports', time: '1h ago' },
];

export const MOCK_BLOCKCHAIN_TXS = Array.from({ length: 20 }, (_, i) => ({
  id: `tx-${i}`,
  hash: `0x${Math.random().toString(16).slice(2, 10)}...${Math.random().toString(16).slice(2, 6)}`,
  fullHash: `0x4f8c21d9e4b7a6f2c1d8e5b9f3c7a2d1e6b5a8c3f7d2e9b4c1a6f8d3e2b5c7a`,
  block: 18420000 + i,
  action: ['validateThreat', 'anchorEvidence', 'updateReputation', 'grantRole'][i % 4],
  from: `0x${Math.random().toString(16).slice(2, 10)}`,
  timestamp: new Date(Date.now() - i * 45000).toISOString(),
  status: i % 7 === 0 ? 'Pending' : 'Confirmed',
  gas: Math.floor(Math.random() * 80000) + 21000,
}));

export const MOCK_IOCS_FULL = Array.from({ length: 30 }, (_, i) => ({
  id: `ioc-${i}`,
  type: ['IP', 'Domain', 'Hash', 'URL'][i % 4],
  value: ['185.220.101.45', 'c2-server.ru', 'a3f8c21d9e4b7a6f', 'https://malware-dist.cn/payload'][i % 4],
  severity: ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'][i % 4],
  source: ['CrowdStrike', 'AlienVault', 'Internal', 'MISP'][i % 4],
  timestamp: new Date(Date.now() - i * 3600000).toISOString().replace('T', ' ').slice(0, 19),
  verified: i % 3 !== 0,
  contributor: ['J. Smith', 'A. Patel', 'M. Chen'][i % 3],
  reputation: Math.floor(Math.random() * 400) + 600,
  txHash: `0x${Math.random().toString(16).slice(2, 18)}`,
  tags: [['APT28', 'C2'], ['Emotet', 'Malware'], ['Phishing'], ['Botnet']][i % 4],
}));

