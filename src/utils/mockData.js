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

export const INITIAL_IOCS = [
  { id: '1', type: 'IP', value: '185.220.101.45', severity: 'CRITICAL', status: 'verified', timestamp: '2024-05-20 14:22:01', source: 'CrowdStrike' },
  { id: '2', type: 'Domain', value: 'c2-server.ru', severity: 'CRITICAL', status: 'verified', timestamp: '2024-05-20 13:45:12', source: 'AlienVault' },
  { id: '3', type: 'Hash', value: 'a3f8c21d9e4b7a6f2c1d8e5b9f3c7a2d', severity: 'CRITICAL', status: 'pending', timestamp: '2024-05-20 12:10:55', source: 'Internal' },
];
