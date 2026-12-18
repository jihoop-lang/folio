"""Preview a Folio build on loopback. Only Folio compiles the source files."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import os
import subprocess
import sys
import threading

out = Path(sys.argv[1]).resolve()
inputs = {Path(path).resolve() for path in sys.argv[2:7] if path}
build = sys.argv[7:]
port = int(os.environ.get("FOLIO_PORT", "4173"))
revision = 0


def snapshot():
    files = {}
    for root in inputs:
        for parent, dirs, names in os.walk(root):
            dirs[:] = [d for d in dirs if not d.startswith(".") and
                       d not in {"node_modules", "out"} and Path(parent, d) != out]
            for name in names:
                p = Path(parent, name)
                try:
                    files[p] = p.stat().st_mtime_ns
                except FileNotFoundError:
                    pass
    return files


def watch(previous):
    global revision
    while not done.wait(0.4):
        current = snapshot()
        if current != previous:
            previous = current
            if subprocess.run(build).returncode == 0:
                revision += 1


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *args):
        super().__init__(*args, directory=out)

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        path = Path(self.translate_path(self.path)).resolve()
        if not path.is_relative_to(out):
            return self.send_error(404)
        if self.path == "/__folio_revision":
            data = str(revision).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/plain")
        elif path.is_file() and path.suffix == ".html" or (
                self.path.split("?")[0].endswith("/") and (path / "index.html").is_file()):
            if path.is_dir():
                path = path / "index.html"
            data = path.read_bytes() + ("""
<script>
setInterval(async () => {
  try {
    const value = await (await fetch('/__folio_revision')).text()
    if (value !== '%s') location.reload()
  } catch {}
}, 700)
</script>
""" % revision).encode()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
        else:
            return super().do_GET()
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def log_message(self, *args):
        if self.path != "/__folio_revision":
            super().log_message(*args)


if __name__ == "__main__":
    done = threading.Event()
    with ThreadingHTTPServer(("127.0.0.1", port), Handler) as server:
        threading.Thread(target=watch, args=(snapshot(),), daemon=True).start()
        print(f"Preview at http://127.0.0.1:{server.server_port}/", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            done.set()
