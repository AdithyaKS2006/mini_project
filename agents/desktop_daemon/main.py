import time
import psutil
import socket
import logging
import argparse
import requests
import platform
import subprocess
from typing import List, Dict

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger("CyberGuardian_Daemon")

class AgentClient:
    def __init__(self, server_url: str, agent_id: str, api_key: str):
        self.server_url = server_url.rstrip('/')
        self.agent_id = agent_id
        self.api_key = api_key
        self.headers = {
            'X-Agent-Key': self.api_key,
            'Content-Type': 'application/json'
        }

    def send_telemetry(self, events: List[Dict]):
        url = f"{self.server_url}/api/v1/agents/{self.agent_id}/data/"
        payload = {
            'hostname': socket.gethostname(),
            'ip_address': socket.gethostbyname(socket.gethostname()),
            'events': events
        }
        try:
            response = requests.post(url, json=payload, headers=self.headers, timeout=10)
            if response.status_code == 200:
                data = response.json()
                if data.get('new_threats_created', 0) > 0:
                    logger.warning(f"Backend detected {data['new_threats_created']} threats from our telemetry!")
                return data
            else:
                logger.error(f"Failed to send telemetry. Status: {response.status_code}")
        except requests.RequestException as e:
            logger.error(f"Network error sending telemetry: {e}")
        return {}

    def send_heartbeat(self):
        url = f"{self.server_url}/api/v1/agents/{self.agent_id}/heartbeat/"
        try:
            res = requests.post(url, headers=self.headers, timeout=5)
            if res.status_code == 200:
                return res.json()
        except requests.RequestException:
            pass
        return {}

class ProcessMonitor:
    def __init__(self):
        self.known_processes = set()

    def scan(self) -> List[Dict]:
        """Scan for new processes with network connections."""
        suspicious = []
        for proc in psutil.process_iter(['pid', 'name', 'cmdline', 'net_connections']):
            try:
                if proc.info['pid'] not in self.known_processes:
                    self.known_processes.add(proc.info['pid'])
                    conns = proc.info.get('net_connections', [])
                    
                    if conns:
                        for conn in conns:
                            if conn.status == 'ESTABLISHED' and conn.raddr:
                                remote_ip = conn.raddr.ip
                                # Filter out local IPs
                                if not remote_ip.startswith(('127.', '10.', '192.168.', '172.')):
                                    suspicious.append({
                                        'type': 'connection',
                                        'process_name': proc.info.get('name', 'unknown'),
                                        'remote_ip': remote_ip,
                                        'port': conn.raddr.port,
                                        'count': 1
                                    })
            except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                pass
        return suspicious


class FirewallController:
    def __init__(self):
        self.os_type = platform.system().lower()

    def block_ip(self, ip_address: str):
        logger.info(f"Issuing block command for IP: {ip_address}")
        try:
            if self.os_type == 'linux':
                subprocess.run(['sudo', 'iptables', '-A', 'INPUT', '-s', ip_address, '-j', 'DROP'], check=True)
                subprocess.run(['sudo', 'iptables', '-A', 'OUTPUT', '-d', ip_address, '-j', 'DROP'], check=True)
                logger.info("iptables updated successfully.")
            elif self.os_type == 'windows':
                cmd = f'netsh advfirewall firewall add rule name="Block-{ip_address}" dir=in action=block remoteip={ip_address}'
                subprocess.run(cmd, shell=True, check=True)
                cmd_out = f'netsh advfirewall firewall add rule name="Block-{ip_address}-out" dir=out action=block remoteip={ip_address}'
                subprocess.run(cmd_out, shell=True, check=True)
                logger.info("Windows Firewall updated successfully.")
        except subprocess.CalledProcessError as e:
            logger.error(f"Failed to apply firewall rule: {e}")

    def lockdown(self):
        logger.warning("Initiating EMERGENCY LOCKDOWN...")
        try:
            if self.os_type == 'linux':
                subprocess.run(['sudo', 'iptables', '-A', 'INPUT', '-j', 'DROP'], check=False)
                subprocess.run(['sudo', 'iptables', '-A', 'OUTPUT', '-j', 'DROP'], check=False)
                logger.info("System Locked Down.")
            elif self.os_type == 'windows':
                subprocess.run('netsh advfirewall set allprofiles firewallpolicy blockin,blockout', shell=True, check=False)
                logger.info("System Locked Down.")
        except Exception as e:
            logger.error(f"Lockdown failed: {e}")


def main():
    parser = argparse.ArgumentParser(description="CyberGuardian Desktop Agent")
    parser.add_argument('--id', required=True, help="Agent UUID assigned by the backend")
    parser.add_argument('--key', required=True, help="Agent API Key")
    parser.add_argument('--server', default="http://localhost:8000", help="Backend server URL")
    parser.add_argument('--interval', type=int, default=15, help="Scan interval in seconds")
    args = parser.parse_args()

    logger.info("Starting CyberGuardian Desktop Daemon...")
    logger.info(f"Connecting to {args.server} as Agent {args.id}")

    client = AgentClient(args.server, args.id, args.key)
    monitor = ProcessMonitor()
    fw = FirewallController()
    
    last_heartbeat = 0

    while True:
        try:
            # Send heartbeat every 60 seconds
            current_time = time.time()
            if current_time - last_heartbeat > 60:
                data = client.send_heartbeat()
                if data and data.get('lockdown_active'):
                    fw.lockdown()
                last_heartbeat = current_time

            # Scan and send telemetry
            events = monitor.scan()
            if events:
                logger.info(f"Found {len(events)} network events. Sending to backend...")
                data = client.send_telemetry(events)
                if data and data.get('lockdown_active'):
                    fw.lockdown()
            
            time.sleep(args.interval)

        except KeyboardInterrupt:
            logger.info("Daemon stopped by user.")
            break
        except Exception as e:
            logger.error(f"Error in main loop: {e}")
            time.sleep(5)

if __name__ == "__main__":
    main()
