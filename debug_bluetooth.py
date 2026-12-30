import socket
import sys
import time
import json

MAC_ADDRESS = "78:36:CC:F8:E9:80"  # Your phone's MAC address

print(f"[*] Starting Bluetooth Debugger...")
print(f"[*] Target Device: {MAC_ADDRESS}")
print(f"[*] Please ensure the Cyber Sandbox app is open on your phone and you tapped 'Host'.")

# Connect specifically to Port 22 only (the port our reflection trick uses)
port = 22
print(f"\n[*] Trying RFCOMM Port {port}...")

try:
    sock = socket.socket(socket.AF_BLUETOOTH, socket.SOCK_STREAM, socket.BTPROTO_RFCOMM)
    sock.settimeout(5.0)
    sock.connect((MAC_ADDRESS, port))
    print(f"  [+] SUCCESS! Connected to port {port}.")
    
    msg_data = {
        "device_name": "Linux PC Debugger",
        "device_id": "00:11:22:33:44",
        "message": "hello from python - port 12"
    }
    
    # Needs a newline if the app uses readline!
    message_str = json.dumps(msg_data) + "\n"
    
    print(f"[*] Sending message...")
    sock.send(message_str.encode('utf-8'))
    print(f"  [+] Message sent successfully!")
    
    print("\n[*] Sent! Keeping sockets open for 3 seconds to ensure delivery...")
    time.sleep(3)
    
    print("[*] Closing sockets...")
    sock.close()
    print("[*] Debugging complete.")

except Exception as e:
    print(f"  [-] Failed on port {port}: {e}")
    sys.exit(1)
