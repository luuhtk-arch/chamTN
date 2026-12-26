"""TVL-OMR local static server. Camera/PWA require localhost or HTTPS."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
import mimetypes
import os

mimetypes.add_type("application/manifest+json", ".webmanifest")
mimetypes.add_type("application/javascript", ".js")
ROOT = Path(__file__).resolve().parent
os.chdir(ROOT)

class TVLOMRHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        clean_path = self.path.split("?", 1)[0]
        if clean_path.endswith(("/sw.js", "/manifest.webmanifest")):
            self.send_header("Cache-Control", "no-cache")
        super().end_headers()

address = ("0.0.0.0", 8000)
print(f"Serving {ROOT} at http://localhost:8000")
print("For phone camera/PWA installation, deploy on HTTPS; localhost is also a secure context.")
ThreadingHTTPServer(address, TVLOMRHandler).serve_forever()
