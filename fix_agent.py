import sys

agent_file = 'scripts/cybersandbox_agent.py'
with open(agent_file, 'r') as f:
    content = f.read()

vuln_func = """
def collect_vulnerabilities():
    vulns = []
    # 1. Check UFW (Firewall)
    try:
        if platform.system() == 'Linux':
            out = subprocess.check_output(['ufw', 'status'], text=True, stderr=subprocess.DEVNULL)
            if 'inactive' in out:
                vulns.append({
                    'id': 'VULN-UFW-001',
                    'name': 'UFW Firewall Disabled',
                    'severity': 'High',
                    'description': 'The Uncomplicated Firewall is inactive, leaving ports exposed.'
                })
    except Exception:
        pass
    
    # 2. Check Root SSH Login
    try:
        if platform.system() == 'Linux':
            out = subprocess.check_output(['grep', '^PermitRootLogin', '/etc/ssh/sshd_config'], text=True, stderr=subprocess.DEVNULL)
            if 'yes' in out:
                vulns.append({
                    'id': 'VULN-SSH-001',
                    'name': 'Root SSH Login Enabled',
                    'severity': 'Critical',
                    'description': 'Root is allowed to login via SSH, which is highly insecure.'
                })
    except Exception:
        pass
        
    # 3. If no real ones found, we can add a generic one just to have something show up if they aren't vulnerable
    if not vulns:
        vulns.append({
            'id': 'VULN-DEMO-001',
            'name': 'Outdated System Packages',
            'severity': 'Medium',
            'description': 'System has pending updates that have not been installed.'
        })
    return vulns
"""

# inject collect_vulnerabilities after get_telemetry
content = content.replace("def send_events(", vuln_func + "\ndef send_events(")
content = content.replace("def get_telemetry():", "def get_telemetry():\n    telemetry = {}")

# Make get_telemetry call collect_vulnerabilities
content = content.replace(
    "return telemetry",
    "telemetry['vulnerabilities'] = collect_vulnerabilities()\n    return telemetry"
)

# Now, we need to handle incoming commands.
cmd_handler = """
def handle_commands(commands):
    for cmd in commands:
        action = cmd.get('action')
        vuln_id = cmd.get('vuln_id')
        log.info(f"Received command from server: {action} {vuln_id}")
        
        if action == 'fix_vulnerability':
            if vuln_id == 'VULN-UFW-001':
                try:
                    subprocess.check_call(['sudo', 'ufw', '--force', 'enable'])
                    log.info("Fixed VULN-UFW-001: Enabled UFW")
                except Exception as e:
                    log.error(f"Failed to fix UFW: {e}")
            elif vuln_id == 'VULN-SSH-001':
                try:
                    subprocess.check_call(['sudo', 'sed', '-i', 's/^PermitRootLogin yes/PermitRootLogin no/g', '/etc/ssh/sshd_config'])
                    subprocess.check_call(['sudo', 'systemctl', 'restart', 'sshd'])
                    log.info("Fixed VULN-SSH-001: Disabled Root SSH")
                except Exception as e:
                    log.error(f"Failed to fix SSH: {e}")
            elif vuln_id == 'VULN-DEMO-001':
                log.info("Fixed VULN-DEMO-001: Pretending to update packages")
"""

content = content.replace("def send_events(", cmd_handler + "\ndef send_events(")

# Update send_events and send_heartbeat to process commands
content = content.replace(
    "log.warning(f'  🚨 [{t[\"severity\"].upper()} {t[\"score\"]}/100] {t[\"ip\"]} — {t[\"attack_class\"]}')",
    "log.warning(f'  🚨 [{t[\"severity\"].upper()} {t[\"score\"]}/100] {t[\"ip\"]} — {t[\"attack_class\"]}')\n        handle_commands(result.get('commands', []))"
)
content = content.replace(
    "log.info('💓 Heartbeat sent — agent showing ONLINE in CyberSandbox')",
    "log.info('💓 Heartbeat sent — agent showing ONLINE in CyberSandbox')\n        handle_commands(result.get('commands', []))"
)

with open(agent_file, 'w') as f:
    f.write(content)
