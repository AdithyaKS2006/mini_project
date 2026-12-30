import { Device } from '@capacitor/device';

// DOM Elements
const connectionScreen = document.getElementById('connection-screen');
const chatScreen = document.getElementById('chat-screen');
const btnScan = document.getElementById('btn-scan');
const btnHost = document.getElementById('btn-host');
const btnDisconnect = document.getElementById('btn-disconnect');
const statusIndicator = document.getElementById('connection-status');
const connectedDeviceName = document.getElementById('connected-device-name');
const messagesContainer = document.getElementById('messages-container');
const messageInput = document.getElementById('message-input');
const btnSend = document.getElementById('btn-send');
const btnAttach = document.getElementById('btn-attach');
const fileInput = document.getElementById('file-input');
const navItems = document.querySelectorAll('.nav-item');

// Bluetooth State
let isConnected = false;

// Navigation
const settingsScreen = document.getElementById('settings-screen');

navItems.forEach(item => {
  item.addEventListener('click', () => {
    navItems.forEach(nav => nav.classList.remove('active'));
    item.classList.add('active');
    
    const target = item.getAttribute('data-target');
    
    // Hide all screens
    connectionScreen.classList.remove('active');
    chatScreen.classList.remove('active');
    settingsScreen.classList.remove('active');
    const agentScreen = document.getElementById('agent-screen');
    if (agentScreen) agentScreen.classList.remove('active');
    
    if (target === 'settings') {
      settingsScreen.classList.add('active');
    } else if (target === 'agent') {
      if (agentScreen) agentScreen.classList.add('active');
    } else if (target === 'secure-comms' || target === 'files') {
      if (isConnected) {
        chatScreen.classList.add('active');
      } else {
        connectionScreen.classList.add('active');
      }
    }
  });
});

// Switch Screens
function showChatScreen(deviceName) {
  connectedDeviceName.textContent = deviceName;
  statusIndicator.classList.remove('disconnected');
  statusIndicator.classList.add('connected');
  
  connectionScreen.classList.remove('active');
  chatScreen.classList.add('active');
  
  btnScan.classList.remove('pulse');
}

function showConnectionScreen() {
  statusIndicator.classList.remove('connected');
  statusIndicator.classList.add('disconnected');
  
  chatScreen.classList.remove('active');
  connectionScreen.classList.add('active');
  
  btnScan.classList.add('pulse');
  btnScan.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Scan / Host';
}

// Add Message to UI
function appendMessage(text, type = 'sent', isImage = false) {
  const msgDiv = document.createElement('div');
  msgDiv.className = `msg ${type}`;
  
  if (isImage) {
    const img = document.createElement('img');
    img.src = text;
    img.className = 'msg-img';
    msgDiv.appendChild(img);
  } else {
    msgDiv.textContent = text;
  }
  
  messagesContainer.appendChild(msgDiv);
  messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Ensure permissions are granted
function ensurePermissions(callback) {
  if (!window.bluetoothSerial) {
    alert("Bluetooth plugin not found! Please run on Android.");
    return;
  }
  // For Android 12+ (API 31+), bluetoothSerial might need manual permission request or it handles it.
  // Actually, we can just try to enable it, which prompts the user.
  window.bluetoothSerial.enable(
    () => {
      callback();
    },
    () => {
      alert("Bluetooth must be enabled to continue.");
    }
  );
}

function startListening() {
  // Start server mode to listen for incoming connections
  // We use listenInsecure because native Linux python sockets often fail to negotiate encryption,
  // causing Android's kernel to reject the secure connection silently.
  if (window.bluetoothSerial.listenInsecure) {
    window.bluetoothSerial.listenInsecure(
      () => {
        isConnected = true;
        showChatScreen("Peer Device");
        subscribeToData();
      },
      (err) => {
        console.log("Listen failed or disconnected", err);
        handleDisconnect();
      }
    );
  } else {
    // Fallback if listenInsecure is somehow missing
    window.bluetoothSerial.listen(
      () => {
        isConnected = true;
        showChatScreen("Peer Device");
        subscribeToData();
      },
      (err) => {
        console.log("Listen failed or disconnected", err);
        handleDisconnect();
      }
    );
  }
  
  // Removed setDiscoverable and alert to prevent blocking the JS event loop
}

const deviceModal = document.getElementById('device-modal');
const deviceListContainer = document.getElementById('device-list-container');
const btnCloseModal = document.getElementById('btn-close-modal');

if (btnCloseModal) {
  btnCloseModal.addEventListener('click', () => {
    deviceModal.style.display = 'none';
    btnScan.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Scan for Devices';
  });
}

function connectToDevice(device) {
  deviceModal.style.display = 'none';
  btnScan.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Connecting to ' + (device.name || 'Device') + '...';
  
  window.bluetoothSerial.connect(
    device.id,
    () => {
      isConnected = true;
      showChatScreen(device.name || "Peer Device");
      subscribeToData();
    },
    (err) => {
      alert("Connection failed: " + err);
      btnScan.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Scan for Devices';
    }
  );
}

function scanAndConnect() {
  btnScan.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scanning...';
  
  // Get both paired and unpaired devices
  window.bluetoothSerial.list((pairedDevices) => {
    window.bluetoothSerial.discoverUnpaired(
      (unpairedDevices) => {
        const allDevices = [...pairedDevices, ...unpairedDevices];
        
        if (allDevices.length === 0) {
          alert("No devices found nearby. Please make sure the other device is discoverable or paired in Android Settings.");
          btnScan.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Scan for Devices';
          return;
        }
        
        // Populate the modal
        deviceListContainer.innerHTML = '';
        allDevices.forEach((device, index) => {
          const isPaired = index < pairedDevices.length;
          
          const devBtn = document.createElement('button');
          devBtn.className = 'primary-btn';
          devBtn.style.textAlign = 'left';
          devBtn.innerHTML = `
            <i class="fa-brands fa-bluetooth"></i> 
            ${device.name || device.id} 
            <span style="font-size: 0.8em; opacity: 0.7;">${isPaired ? '(Paired)' : ''}</span>
          `;
          devBtn.onclick = () => connectToDevice(device);
          deviceListContainer.appendChild(devBtn);
        });
        
        // Show modal
        deviceModal.style.display = 'block';
      },
      (err) => {
        alert("Scan for unpaired failed: " + err);
        btnScan.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Scan for Devices';
      }
    );
  }, (err) => {
    alert("Could not fetch paired devices: " + err);
    btnScan.innerHTML = '<i class="fa-solid fa-satellite-dish"></i> Scan for Devices';
  });
}

// Subscribe to incoming data chunks
function subscribeToData() {
  let buffer = '';
  window.bluetoothSerial.subscribe('\n', (data) => {
    // We append \n as delimiter
    let text = data.trim();
    if(text.startsWith('data:image')) {
      appendMessage(text, 'received', true);
    } else {
      appendMessage(text, 'received');
    }
  }, (err) => {
    console.log("Subscription error", err);
  });
}

// Scan Button Event Listener
btnScan.addEventListener('click', async () => {
  try {
    ensurePermissions(() => {
      btnScan.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Scanning...';
      scanAndConnect();
    });
  } catch (error) {
    console.error(error);
  }
});

// Host Button Event Listener
btnHost.addEventListener('click', async () => {
  try {
    ensurePermissions(() => {
      btnHost.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Hosting...';
      startListening();
    });
  } catch (error) {
    console.error(error);
  }
});

btnDisconnect.addEventListener('click', () => {
  if (window.bluetoothSerial) {
    window.bluetoothSerial.disconnect();
  }
  handleDisconnect();
});

function handleDisconnect() {
  isConnected = false;
  showConnectionScreen();
}

// Sending Logic
btnSend.addEventListener('click', () => {
  const text = messageInput.value.trim();
  if (!text) return;
  
  appendMessage(text, 'sent');
  messageInput.value = '';
  
  if (isConnected && window.bluetoothSerial) {
    // Send data with newline as delimiter
    sendDataInChunks(text + '\n');
  }
});

messageInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') btnSend.click();
});

// Helper to send data in chunks to prevent Bluetooth socket crashes
function sendDataInChunks(dataStr) {
  const chunkSize = 4096;
  let offset = 0;
  
  const sendNextChunk = () => {
    if (offset >= dataStr.length) return;
    const chunk = dataStr.substring(offset, offset + chunkSize);
    window.bluetoothSerial.write(chunk, () => {
      offset += chunkSize;
      // Use minimal timeout to yield thread
      setTimeout(sendNextChunk, 2);
    }, (err) => {
      console.error("Failed to send chunk", err);
    });
  };
  
  sendNextChunk();
}

// File/Photo Sending Logic
btnAttach.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = async (event) => {
    const base64Data = event.target.result;
    
    // Check if image
    const isImage = file.type.startsWith('image/');
    appendMessage(isImage ? base64Data : `📁 Sent file: ${file.name}`, 'sent', isImage);
    
    if (isConnected && window.bluetoothSerial) {
      const payload = isImage ? base64Data : `[FILE: ${file.name}]`;
      sendDataInChunks(payload + '\n');
    }
  };
  
  reader.readAsDataURL(file);
});

// ==========================================
// Agent Logic
// ==========================================
const inputAgentUuid = document.getElementById('agent-uuid');
const inputAgentKey = document.getElementById('agent-key');
const inputAgentServer = document.getElementById('agent-server');
const btnStartAgent = document.getElementById('btn-start-agent');
const btnStopAgent = document.getElementById('btn-stop-agent');
const agentConfigGroup = document.getElementById('agent-config-group');
const agentStatusGroup = document.getElementById('agent-status-group');
const agentLastPing = document.getElementById('agent-last-ping');

let agentInterval = null;

if (inputAgentUuid && inputAgentKey && inputAgentServer) {
  // Auto-connect with hardcoded details for the user
  inputAgentUuid.value = 'c478d25c-9c86-4a71-9916-17d052a774e2';
  inputAgentKey.value = '89dcbb92c3d11926830675ab893f181759ba17acdcb6a732c2c8144d2dac2678';
  inputAgentServer.value = 'http://192.168.29.85:8000';
  
  localStorage.setItem('agent_uuid', inputAgentUuid.value);
  localStorage.setItem('agent_key', inputAgentKey.value);
  localStorage.setItem('agent_server', inputAgentServer.value);

  // Auto start
  startAgent();

  btnStartAgent.addEventListener('click', () => {
    localStorage.setItem('agent_uuid', inputAgentUuid.value.trim());
    localStorage.setItem('agent_key', inputAgentKey.value.trim());
    localStorage.setItem('agent_server', inputAgentServer.value.trim());
    startAgent();
  });

  btnStopAgent.addEventListener('click', stopAgent);
}

function startAgent() {
  const uuid = inputAgentUuid.value.trim();
  const key = inputAgentKey.value.trim();
  const server = inputAgentServer.value.trim();
  
  if (!uuid || !key || !server) {
    alert("Please fill all agent fields.");
    return;
  }
  
  localStorage.setItem('agent_running', 'true');
  agentConfigGroup.style.display = 'none';
  agentStatusGroup.style.display = 'block';
  
  // Initial ping
  sendAgentHeartbeat(uuid, key, server);
  
  // Interval ping every 30 seconds
  agentInterval = setInterval(() => {
    sendAgentHeartbeat(uuid, key, server);
  }, 30000);
  
  startMeshEngine();
}

function stopAgent() {
  localStorage.setItem('agent_running', 'false');
  clearInterval(agentInterval);
  agentInterval = null;
  agentConfigGroup.style.display = 'block';
  agentStatusGroup.style.display = 'none';
  stopMeshEngine();
}

async function sendAgentHeartbeat(uuid, key, server) {
  try {
    const info = await Device.getInfo();
    const battery = await Device.getBatteryInfo();
    
    const telemetry = {
      os_version: `${info.operatingSystem} ${info.osVersion}`,
      cpu_usage: 0.0,
      memory_usage: 0.0,
      battery_level: Math.round((battery.batteryLevel || 1) * 100),
      is_charging: battery.isCharging || false,
      vulnerabilities: []
    };
    
    // Determine OS security risks (Demo)
    if (info.operatingSystem === 'android' && parseFloat(info.osVersion) < 11) {
      telemetry.vulnerabilities.push({
        id: 'VULN-ANDR-001',
        name: 'Outdated Android OS',
        severity: 'High',
        description: 'Device is running an older version of Android missing critical security patches.'
      });
    }
    
    const payload = { telemetry };
    
    const url = `${server.replace(/\/$/, '')}/api/v1/agents/${uuid}/heartbeat/`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Agent-Key': key
      },
      body: JSON.stringify(payload)
    });
    
    if (response.ok) {
      const now = new Date();
      agentLastPing.textContent = `Last ping: ${now.toLocaleTimeString()}`;
    } else {
      agentLastPing.textContent = `Error: HTTP ${response.status}`;
    }
  } catch (error) {
    console.error("Agent error", error);
    agentLastPing.textContent = `Error: Failed to connect`;
  }
}

// ==========================================
// Offline Mesh SOS Engine
// ==========================================
const btnTriggerSos = document.getElementById('btn-trigger-sos');
const meshQueueStatus = document.getElementById('mesh-queue-status');

function getOfflineSOSPackets() {
  const data = localStorage.getItem('offline_sos_queue');
  return data ? JSON.parse(data) : [];
}

function saveOfflineSOSPacket(packet) {
  const queue = getOfflineSOSPackets();
  const existingIndex = queue.findIndex(p => p.id === packet.id);
  
  if (existingIndex !== -1) {
    if (new Date(packet.lastUpdated) > new Date(queue[existingIndex].lastUpdated)) {
      queue[existingIndex] = packet;
    }
  } else {
    queue.push(packet);
  }
  
  localStorage.setItem('offline_sos_queue', JSON.stringify(queue));
  updateMeshQueueStatus();
}

function updateMeshQueueStatus() {
  const queue = getOfflineSOSPackets();
  if (meshQueueStatus) {
    meshQueueStatus.textContent = `Mesh Queue: ${queue.length} pending packets`;
  }
}

document.body.addEventListener('click', (e) => {
  const btn = e.target.closest('#btn-trigger-sos');
  if (btn) {
    const uuid = inputAgentUuid ? inputAgentUuid.value.trim() : document.getElementById('agent-uuid').value.trim();
    if (!uuid) return alert('Agent UUID is required');
    
    // Create SOS Packet
    const packet = {
      id: 'sos-' + Date.now() + '-' + Math.floor(Math.random()*1000),
      origin_agent_uuid: uuid,
      timestamp: new Date().toISOString(),
      lastUpdated: new Date().toISOString(),
      type: 'EMERGENCY_LOCKDOWN',
      synced: false
    };
    
    saveOfflineSOSPacket(packet);
    alert('Offline SOS triggered and stored in mesh queue. It will be relayed via Bluetooth.');
  }
});

// Sync Bridge
async function syncOfflineSOSPackets(server, key) {
  const queue = getOfflineSOSPackets();
  const unsynced = queue.filter(p => !p.synced);
  
  if (unsynced.length === 0) return;
  
  try {
    const url = `${server.replace(/\/$/, '')}/api/v1/agents/sos/sync/`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Agent-Key': key
      },
      body: JSON.stringify({ packets: unsynced })
    });
    
    if (response.ok) {
      // Remove synced packets
      const updatedQueue = queue.filter(p => !unsynced.some(u => u.id === p.id));
      localStorage.setItem('offline_sos_queue', JSON.stringify(updatedQueue));
      updateMeshQueueStatus();
      console.log('Successfully synced SOS packets to backend.');
    }
  } catch (error) {
    console.warn('Sync bridge failed, will retry later:', error);
  }
}

// Bluetooth Mesh Relay (Store & Forward)
let meshInterval = null;
function startMeshEngine() {
  if (meshInterval) clearInterval(meshInterval);
  updateMeshQueueStatus();
  
  meshInterval = setInterval(() => {
    // 1. Try to sync to backend if online
    if (navigator.onLine && inputAgentServer && inputAgentKey) {
      syncOfflineSOSPackets(inputAgentServer.value.trim(), inputAgentKey.value.trim());
    }
    
    // 2. Try to broadcast to paired Bluetooth devices
    if (window.bluetoothSerial) {
      bluetoothSerial.list((devices) => {
        const queue = getOfflineSOSPackets();
        if (queue.length === 0) return; // nothing to broadcast
        
        // Attempt to connect and broadcast to first device (Naive implementation for demo)
        if (devices && devices.length > 0) {
          const target = devices[0];
          bluetoothSerial.connect(target.address, () => {
             const payload = JSON.stringify({ type: 'SYNC', packets: queue });
             bluetoothSerial.write(payload + '\\n', () => {
                 bluetoothSerial.disconnect();
             });
          }, () => {
             // Connection failed
          });
        }
      });
      
      // Also listen for incoming packets
      bluetoothSerial.subscribe('\\n', (data) => {
        try {
          const payload = JSON.parse(data);
          if (payload.type === 'SYNC' && payload.packets) {
            payload.packets.forEach(packet => saveOfflineSOSPacket(packet));
          }
        } catch (e) {
          console.error("Failed to parse mesh packet", e);
        }
      });
    }
  }, 10000); // run every 10 seconds
}

function stopMeshEngine() {
  if (meshInterval) {
    clearInterval(meshInterval);
    meshInterval = null;
  }
}

