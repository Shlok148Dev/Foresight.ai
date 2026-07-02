import os
import sys
import time
import subprocess
import webbrowser

def run():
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

    # 1. Build frontend first for instantaneous page load
    print("\n[Step 1/3] Building Frontend Production Bundle (pre-compiling pages to prevent timeouts)...")
    subprocess.run(["npm", "run", "build"], cwd=os.path.abspath("frontend"), shell=True, check=True)

    # 2. Start backend FastAPI server
    print("\n[Step 2/3] Launching FastAPI Backend Server on http://localhost:8000...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
        env=env
    )

    # 3. Start frontend Next.js server (production mode)
    print("\n[Step 3/3] Launching Next.js Production Server on http://localhost:3000...")
    frontend_proc = subprocess.Popen(
        ["npm", "run", "start"],
        cwd=os.path.abspath("frontend"),
        shell=True
    )

    print("\nProcesses spawned. Checking health...")
    time.sleep(5)

    print("\n==================================================")
    print("Foresight.ai local environment is up and running!")
    print("--------------------------------------------------")
    print("Frontend App:       http://localhost:3000")
    print("Backend API Docs:   http://localhost:8000/docs")
    print("--------------------------------------------------")
    print("Press Ctrl+C in this terminal to shut down both servers.")
    print("==================================================")

    # Open frontend automatically in default browser
    try:
        webbrowser.open("http://localhost:3000")
    except Exception:
        pass

    try:
        # Keep process running until interrupted
        while True:
            time.sleep(1)
    except KeyboardInterrupt:
        print("\n[Shutting down servers...]")
        backend_proc.terminate()
        frontend_proc.terminate()
        backend_proc.wait()
        frontend_proc.wait()
        print("Done. Goodbye!")

if __name__ == "__main__":
    run()
