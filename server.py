import os
import json
import http.server
import socketserver
import webbrowser
from urllib.parse import urlparse, parse_qs
from sudoku import generate_puzzle, SudokuBoard

class SudokuRequestHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        parsed_url = urlparse(self.path)
        path = parsed_url.path
        
        if path == '/api/generate':
            query_params = parse_qs(parsed_url.query)
            difficulty = query_params.get('difficulty', ['Medium'])[0]
            
            try:
                puzzle, solved = generate_puzzle(difficulty)
                response = {
                    "status": "success",
                    "puzzle": puzzle,
                    "solved": solved
                }
                self.send_json(response)
            except Exception as e:
                self.send_json({"status": "error", "message": str(e)}, status_code=500)
                
        elif path.startswith('/api/'):
            self.send_json({"status": "error", "message": "Endpoint not found"}, status_code=404)
        else:
            # Map index requests
            if path == '/':
                self.path = '/index.html'
            super().do_GET()

    def do_POST(self):
        parsed_url = urlparse(self.path)
        path = parsed_url.path
        
        if path == '/api/solve':
            content_length = int(self.headers.get('Content-Length', 0))
            post_data = self.rfile.read(content_length)
            
            try:
                data = json.loads(post_data.decode('utf-8'))
                grid = data.get('grid')
                
                if not grid or len(grid) != 9 or any(len(row) != 9 for row in grid):
                    self.send_json({"status": "error", "message": "Invalid grid format. Must be 9x9."}, status_code=400)
                    return
                
                board = SudokuBoard(grid)
                if board.get_conflicts():
                    self.send_json({"status": "error", "message": "Grid has duplicate number conflicts."}, status_code=400)
                    return
                
                success = board.solve_instant()
                if success:
                    self.send_json({
                        "status": "success",
                        "solution": board.grid
                    })
                else:
                    self.send_json({
                        "status": "error",
                        "message": "This Sudoku configuration has no valid solution."
                    }, status_code=400)
            except Exception as e:
                self.send_json({"status": "error", "message": str(e)}, status_code=500)
        else:
            self.send_json({"status": "error", "message": "Endpoint not found"}, status_code=404)

    def translate_path(self, path):
        # Maps HTTP request path to 'static' subfolder
        root_dir = os.path.dirname(os.path.abspath(__file__))
        static_dir = os.path.join(root_dir, "static")
        
        if path.startswith('/api/'):
            return path
            
        parsed_path = urlparse(path).path
        if parsed_path == '/':
            parsed_path = '/index.html'
        
        relative_path = parsed_path.lstrip('/')
        return os.path.join(static_dir, relative_path)

    def send_json(self, data, status_code=200):
        response_bytes = json.dumps(data).encode('utf-8')
        self.send_response(status_code)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Content-Length', str(len(response_bytes)))
        # Disable caching
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.end_headers()
        self.wfile.write(response_bytes)


def run_server(port=5000):
    handler = SudokuRequestHandler
    
    # Try ports in range if selected port is busy
    max_tries = 10
    server = None
    for attempt in range(max_tries):
        try:
            server = socketserver.TCPServer(("127.0.0.1", port), handler)
            break
        except OSError:
            print(f"Port {port} is busy. Trying next port...")
            port += 1
            
    if not server:
        print("Error: Could not bind to any open port.")
        return

    url = f"http://127.0.0.1:{port}"
    print(f"Sudoku local server started at {url}")
    print("Press Ctrl+C to stop the server.")
    
    # Open default browser
    webbrowser.open(url)
    
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down server...")
        server.server_close()


if __name__ == "__main__":
    run_server()
