import socket
import threading
import time
import sys

MAC_ADDRESS = "78:36:CC:F8:E9:80"
port = 22

def listener(sock):
    buffer = b""
    while True:
        try:
            data = sock.recv(4096)
            if not data:
                print("Socket closed by remote.")
                break
            buffer += data
            while b'\n' in buffer:
                line, buffer = buffer.split(b'\n', 1)
                print(f"RECEIVED FROM PHONE: {line.decode('utf-8')}")
        except Exception as e:
            print(f"Exception: {e}")
            break

try:
    sock = socket.socket(socket.AF_BLUETOOTH, socket.SOCK_STREAM, socket.BTPROTO_RFCOMM)
    sock.settimeout(5.0)
    sock.connect((MAC_ADDRESS, port))
    sock.settimeout(None)
    print("Connected!")
    
    t = threading.Thread(target=listener, args=(sock,), daemon=True)
    t.start()
    
    sock.send(b"Hello from Mock Dashboard!\n")
    print("Sent message.")
    
    time.sleep(15) # Wait for 15 seconds to receive messages
    print("Done waiting.")
    sock.close()
except Exception as e:
    print(f"Error: {e}")
