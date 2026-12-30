import socket
device_id = "B8:34:46:DD:0C:AE"
port = 7
try:
    print(f"Connecting to {device_id} on port {port}...")
    sock = socket.socket(socket.AF_BLUETOOTH, socket.SOCK_STREAM, socket.BTPROTO_RFCOMM)
    sock.connect((device_id, port))
    print("Connected! Sending message...")
    sock.send(b"test message\n")
    print("Sent. Waiting for response...")
    sock.settimeout(2)
    print(sock.recv(1024))
except Exception as e:
    print("Error:", e)
