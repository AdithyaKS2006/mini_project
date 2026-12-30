import asyncio
import json
import websockets
import sys
import requests

async def run_cdp():
    res = requests.get('http://localhost:9222/json').json()
    ws_url = res[0]['webSocketDebuggerUrl']
    
    async with websockets.connect(ws_url) as ws:
        # Type message and click send
        js_code = """
        document.getElementById('message-input').value = "Hello from Android!";
        document.getElementById('btn-send').click();
        """
        req = {
            "id": 1,
            "method": "Runtime.evaluate",
            "params": {
                "expression": js_code
            }
        }
        await ws.send(json.dumps(req))
        res = await ws.recv()
        print(f"CDP response: {res}")

asyncio.run(run_cdp())
