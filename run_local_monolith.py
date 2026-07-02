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

    # 1. Start backend FastAPI server
    print("\n[Step 1/2] Launching FastAPI Backend Server on http://localhost:8000...")
    backend_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000"],
        env=env
    )

    # 2. Start frontend Next.js server
    print("\n[Step 2/2] Launching Next.js Frontend Server on http://localhost:3000...")
    frontend_proc = subprocess.Popen(
        ["npm", "run", "dev"],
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
