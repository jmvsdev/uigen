import http.server, socketserver

class NoCacheHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate')
        self.send_header('Pragma', 'no-cache')
        super().end_headers()

with socketserver.TCPServer(('127.0.0.1', 8765), NoCacheHandler) as httpd:
    httpd.serve_forever()
