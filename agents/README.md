# CyberGuardian Agent Scaffolding

This directory contains the scaffolds for the cross-platform citizen protection agents.

## 1. Desktop Daemon (`desktop_daemon/`)
- A lightweight Python daemon to monitor processes and network activity.
- Designed to integrate with OS-level firewalls (iptables/Windows Firewall).
- Next steps: Implement telemetry reporting back to the CyberGuardian Django backend, integrate ML scoring via the backend API.

## 2. Mobile Android (`mobile_android/`)
- Initial `AndroidManifest.xml` scaffold defining the `AccessibilityService` and `DeviceAdminReceiver`.
- `ThreatMonitorAccessibilityService` will be used to monitor SMS content and browser downloads to warn/block malicious links and files in real-time.
- Next steps: Generate a full Android project (Kotlin) or React Native project to implement the service logic and UI.
