import json
import os
import re
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from rembg import new_session, remove

PORT = int(os.environ.get('REMBG_PORT', '7000'))
DEFAULT_MODEL = os.environ.get('REMBG_MODEL', 'isnet-general-use')

_sessions = {}


def get_session(model):
    name = model or DEFAULT_MODEL
    if name not in _sessions:
        print(f'[rembg-server] loading model: {name} (first call may download to {os.environ.get("U2NET_HOME", "~/.u2net")})', flush=True)
        _sessions[name] = new_session(name)
    return _sessions[name]


def extract_multipart(body, boundary):
    fields = {}
    delim = b'--' + boundary
    for part in body.split(delim):
        part = part.strip(b'\r\n \t')
        if not part or part == b'--':
            continue
        idx = part.find(b'\r\n\r\n')
        if idx == -1:
            continue
        headers = part[:idx]
        content = part[idx + 4:]
        if content.endswith(b'\r\n'):
            content = content[:-2]
        m = re.search(rb'name="([^"]+)"', headers)
        if m:
            fields[m.group(1).decode('utf-8', 'ignore')] = content
    return fields


class Handler(BaseHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'

    def log_message(self, fmt, *args):
        print(f'[rembg-server] {self.address_string()} - {fmt % args}', flush=True)

    def _cors(self):
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Methods', 'POST, GET, OPTIONS')
        self.send_header('Access-Control-Allow-Headers', '*')

    def _json(self, code, payload):
        data = json.dumps(payload).encode('utf-8')
        self.send_response(code)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(data)))
        self._cors()
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Content-Length', '0')
        self._cors()
        self.end_headers()

    def do_GET(self):
        if self.path.split('?')[0].rstrip('/') == '/health':
            self._json(200, {'ok': True, 'model': DEFAULT_MODEL, 'loaded': list(_sessions.keys())})
        else:
            self._json(404, {'error': 'not found'})

    def do_POST(self):
        if self.path.split('?')[0].rstrip('/') != '/removebg':
            self._json(404, {'error': 'not found'})
            return
        try:
            length = int(self.headers.get('Content-Length', '0'))
        except ValueError:
            self._json(400, {'error': 'bad content-length'})
            return
        if length <= 0:
            self._json(400, {'error': 'empty body'})
            return
        body = self.rfile.read(length)
        ct = self.headers.get('Content-Type', '')
        m = re.search(r'boundary=(?:"([^"]+)"|([^;]+))', ct)
        if not m:
            self._json(400, {'error': 'multipart/form-data required'})
            return
        boundary = (m.group(1) or m.group(2)).strip().encode('utf-8')
        fields = extract_multipart(body, boundary)
        image = fields.get('image_file')
        if not image:
            self._json(400, {'error': "form field 'image_file' is required"})
            return
        model = (fields.get('model') or b'').decode('utf-8', 'ignore').strip() or None
        try:
            out = remove(image, session=get_session(model))
        except Exception as e:
            self._json(500, {'error': f'{type(e).__name__}: {e}'})
            return
        self.send_response(200)
        self.send_header('Content-Type', 'image/png')
        self.send_header('Content-Length', str(len(out)))
        self._cors()
        self.end_headers()
        self.wfile.write(out)


def main():
    print(f'[rembg-server] warming model {DEFAULT_MODEL} ...', flush=True)
    get_session(None)
    server = ThreadingHTTPServer(('0.0.0.0', PORT), Handler)
    print(f'[rembg-server] listening on http://0.0.0.0:{PORT}/removebg', flush=True)
    server.serve_forever()


if __name__ == '__main__':
    main()
