# 📡 Off-Grid & Offline Alert Mesh Architecture Guide

> **Universal Blueprint**: Implementing Zero-Internet Emergency Communication and Peer-to-Peer Mesh Networks in Mobile Applications.

---

## 📌 1. Overview & Problem Statement

In critical scenarios—such as natural disasters, subterranean operations, remote field work, or network blackouts—traditional infrastructure (cellular towers, Wi-Fi routers, satellite links) becomes unavailable or overloaded. 

This document details the **Offline Mesh Alert Architecture**, a proven design pattern for building off-grid emergency notification and communication systems. By combining **Bluetooth Low Energy (BLE)** and **Wi-Fi Direct** with a **Store-and-Forward** mobile mesh network, devices can communicate, pass location data, and relay emergency alerts across multi-hop node networks without any internet connection.

---

## 🏗️ 2. Architectural Blueprint

```
                                 OFFLINE MESH NETWORK (Multi-Hop P2P)
                                 
  [ Node A: Victim ] ───(BLE/Wi-Fi Direct)───► [ Node B: Relay Node ] ───(BLE/Wi-Fi Direct)───► [ Node C: Gateway Node ]
  (Stranded / Offline)                         (Moving Volunteer/App)                          (Base Station / Hotspot)
           │                                              │                                               │
           ▼                                              ▼                                               ▼
  [ Local Hive DB ]                              [ Local Hive DB ]                               [ Sync Bridge Engine ]
 (Packet Created & Cached)                     (Ingests & Re-broadcasts)                              │
                                                                                                        ▼
                                                                                             [ Cloud / Web HQ Server ]
                                                                                               (When Link Available)
```

### Key Pillars
1. **Ad-Hoc Peer Discovery**: Devices continuously listen for and advertise emergency service IDs (`com.app.mesh`).
2. **Auto-Handshake**: Automatic pairing without manual user pin codes or router access points.
3. **Local Persistence**: Every device caches incoming/outgoing packets locally in flash storage (Hive/SQLite).
4. **Store-and-Forward Hopping**: Moving devices physically transport packets between disconnected clusters (Data Mules).
5. **Bidirectional Feedback Loop**: Status updates (e.g., "Rescue Team Dispatched") travel *backwards* through the mesh to notify offline senders.

---

## 🛠️ 3. Protocol & Data Payload Schema

### 3.1 SOS Alert Packet Schema
```json
{
  "id": "sos-uuid-v4-8f92a3",
  "name": "User or Device Name",
  "need": "Medical / Evacuation / Supplies",
  "people": 3,
  "location": "Lat: 12.5118, Lng: 76.8851",
  "status": "CREATED", 
  "relayDecision": "APPROVED",
  "commandDecision": "DISPATCHED",
  "eta": "Rescuer En Route (15 mins)",
  "timestamp": "2026-08-14T18:10:00.000Z",
  "lastUpdated": "2026-08-14T18:12:30.000Z",
  "safetyChecklist": ["First Aid Needed", "Drinking Water"],
  "synced": false
}
```

### 3.2 Status Lifecycle Enum
* `CREATED`: Generated locally on victim device.
* `RELAY_PENDING`: Ingested by a neighboring mobile relay node.
* `RELAY_ACCEPTED`: Verified and prioritized by a relay volunteer.
* `COMMAND_PENDING`: Delivered to field command gateway node.
* `DISPATCHED`: Resource allocated by HQ command staff.
* `COMPLETED` / `RESOLVED`: Emergency resolved on site.

### 3.3 Network Payload Format (`SYNC` Packet)
```json
{
  "type": "SYNC",
  "role": "Relay / Victim / Command",
  "deviceName": "Galaxy-S24-Relay-01",
  "sosList": [
    { /* SOS Packet Schema 1 */ },
    { /* SOS Packet Schema 2 */ }
  ]
}
```

---

## 🔄 4. Conflict Resolution & Convergence Algorithm

To avoid broadcast storms and infinite loops when dozens of nodes connect:

1. **Unique ID Matching**: Every packet has an immutable UUID (`id`).
2. **Timestamp Comparison (`lastUpdated`)**:
   * If incoming packet ID does not exist in local database $\rightarrow$ **Save & Store**.
   * If incoming packet ID exists, compare `lastUpdated` timestamp:
     * If incoming `lastUpdated` > existing `lastUpdated` $\rightarrow$ **Overwrite local state**.
     * If incoming `lastUpdated` $\le$ existing `lastUpdated` $\rightarrow$ **Discard incoming packet**.
3. **Cascading Re-broadcast**: Whenever local database state changes due to a sync, immediately trigger a re-broadcast to all other connected peers.

---

## 💻 5. Step-by-Step Implementation for Other Projects

### Step 1: Add Dependencies (Flutter Example)
In `pubspec.yaml`:
```yaml
dependencies:
  nearby_connections: ^4.3.0
  hive: ^2.2.3
  hive_flutter: ^1.1.0
  geolocator: ^11.0.0
  http: ^1.2.0
  uuid: ^4.3.3
```

### Step 2: Configure Android Permissions (`AndroidManifest.xml`)
```xml
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.BLUETOOTH_ADVERTISE" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.CHANGE_WIFI_STATE" />
<uses-permission android:name="android.permission.ACCESS_WIFI_STATE" />
<uses-permission android:name="android.permission.NEARBY_WIFI_DEVICES" />
<uses-permission android:name="android.permission.INTERNET" />
```

### Step 3: Mesh Service Implementation (`wifi_service.dart`)
```dart
import 'dart:convert';
import 'dart:typed_data';
import 'package:nearby_connections/nearby_connections.dart';

class MeshNetworkService {
  static const String serviceId = "com.app.mesh";
  static const Strategy strategy = Strategy.P2P_CLUSTER;

  // Start both advertising and discovery for ad-hoc mesh
  Future<void> startMesh() async {
    await Nearby().startAdvertising(
      "Device_Name",
      strategy,
      onConnectionInitiated: (endpointId, info) {
        // Auto-accept connection
        Nearby().acceptConnection(
          endpointId,
          onPayLoadRecieved: (id, payload) => _handlePayload(payload),
          onPayloadTransferUpdate: (id, update) {},
        );
      },
      onConnectionResult: (id, status) {
        if (status == Status.CONNECTED) syncLocalDataWithPeer(id);
      },
      onDisconnected: (id) {},
      serviceId: serviceId,
    );

    await Nearby().startDiscovery(
      "Device_Name",
      strategy,
      onEndpointFound: (id, name, serviceId) {
        Nearby().requestConnection(
          "Device_Name",
          id,
          onConnectionInitiated: (id, info) {
            Nearby().acceptConnection(id, onPayLoadRecieved: (id, payload) => _handlePayload(payload), onPayloadTransferUpdate: (id, update) {});
          },
          onConnectionResult: (id, status) {
            if (status == Status.CONNECTED) syncLocalDataWithPeer(id);
          },
          onDisconnected: (id) {},
        );
      },
      onEndpointLost: (id) {},
      serviceId: serviceId,
    );
  }

  void syncLocalDataWithPeer(String endpointId) {
    // 1. Fetch all local packets from Hive DB
    // 2. Encode to JSON bytes payload
    // 3. Send payload via Nearby().sendBytesPayload(endpointId, bytes);
  }

  void _handlePayload(Payload payload) {
    if (payload.type == PayloadType.BYTES && payload.bytes != null) {
      final jsonString = utf8.decode(payload.bytes!);
      final dataMap = json.decode(jsonString);
      // Process sync, resolve conflicts based on timestamp, and save to local storage
    }
  }
}
```

### Step 4: Server Sync Bridge (`sync_bridge_service.dart`)
Whenever a device connects to Wi-Fi/Cellular, run this background job:

```dart
Future<void> syncUnsyncedPacketsToServer(String apiEndpoint) async {
  final unsyncedPackets = storage.getUnsyncedSOS();
  
  if (unsyncedPackets.isEmpty) return;

  final response = await http.post(
    Uri.parse(apiEndpoint),
    headers: {'Content-Type': 'application/json'},
    body: json.encode(unsyncedPackets.map((e) => e.toMap()).toList()),
  );

  if (response.statusCode == 200) {
    for (var packet in unsyncedPackets) {
      packet.synced = true;
      storage.save(packet);
    }
  }
}
```

---

## ⚡ 6. Best Practices & Optimization Checklist

1. **Battery Consumption**: Throttle continuous BLE discovery when device battery falls below 15%.
2. **Garbage Collection (TTL)**: Auto-purge packets marked `COMPLETED` after 72 hours to prevent unlimited storage growth.
3. **Payload Compression**: For high-density deployments, compress payload JSON with GZIP before transmitting over bytes channel.
4. **Data Security**: Encrypt sensitive fields (names, phone numbers) using AES-256 with shared group keys prior to broadcasting.
