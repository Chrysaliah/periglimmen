"""带 gzip 与 keep-alive 的静态服务器，用来近似 GitHub Pages 的传输方式。

用法：python3 static-server.py <端口> <站点根目录>
例如：python3 static-server.py 8080 /tmp/perf/www
"""
import http.server, socketserver, gzip, os, sys, functools

ROOT = sys.argv[2] if len(sys.argv) > 2 else '/tmp/perf/www'
TEXT = ('.html', '.css', '.js', '.json', '.webmanifest', '.svg')

class H(http.server.SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'   # keep-alive，接近 GitHub Pages

    def end_headers(self):
        self.send_header('Cache-Control', 'public, max-age=600')
        super().end_headers()

    def do_GET(self):
        path = self.translate_path(self.path)
        if os.path.isdir(path):
            path = os.path.join(path, 'index.html')
        if not os.path.isfile(path):
            self.send_error(404); return
        with open(path, 'rb') as f:
            body = f.read()
        ctype = self.guess_type(path)
        gz = False
        if path.endswith(TEXT) and 'gzip' in self.headers.get('Accept-Encoding', ''):
            body = gzip.compress(body, 6)
            gz = True
        self.send_response(200)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(body)))
        if gz:
            self.send_header('Content-Encoding', 'gzip')
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a):
        pass

socketserver.ThreadingTCPServer.allow_reuse_address = True
with socketserver.ThreadingTCPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8080), functools.partial(H, directory=ROOT)) as httpd:
    httpd.serve_forever()
