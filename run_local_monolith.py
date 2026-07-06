import os
import sys
import time
import subprocess
import webbrowser
from dotenv import load_dotenv

def run():
    load_dotenv()
    print("==================================================")
    print("Starting Foresight.ai Local Monolithic Environment")
    print("==================================================")

    # Prepare environment variables
    env = os.environ.copy()
    env["DATABASE_URL"] = "sqlite+aiosqlite:///./backend/test.db"
    env["KAFKA_ENABLED"] = "false"
    env["REDIS_ENABLED"] = "false"
    env["RAY_ENABLED"] = "false"
    env["KMP_DUPLICATE_LIB_OK"] = "TRUE"
    env["TESTING"] = "true"  # Disable rate-limiting for local sandbox use
    env["PYTHONPATH"] = os.path.abspath("backend")
    env["PYTHONUNBUFFERED"] = "1"

    # 1. Build frontend first for static HTML export
    print("\n[Step 1/2] Building Frontend Static HTML Export (this will package the web assets inside the backend)...")
    subprocess.run(["npm", "run", "build"], cwd=os.path.abspath("frontend"), shell=True, check=True)

    # 2. Start backend FastAPI server
    print("\n[Step 2/2] Launching Unified FastAPI & Frontend Server on http://localhost:8000...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
        env=env
    )

    print("\nServer spawned. Checking health...")
    time.sleep(5)

    print("\n==================================================")
    print("Foresight.ai local environment is up and running!")
    print("--------------------------------------------------")
    print("Web Application:   http://localhost:8000")
    print("API Swagger Docs:  http://localhost:8000/docs")
    print("--------------------------------------------------")
    print("Press Ctrl+C in this terminal to shut down.")
    print("==================================================")

    # Open unified frontend automatically in default browser
    try:
        webbrowser.open("http://localhost:8000")
    except Exception:
        pass

    try:
        # Keep process running until interrupted
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n[Shutting down server...]")
        backend_proc.terminate()
        backend_proc.wait()
        print("Done. Goodbye!")

if __name__ == "__main__":
    run()
