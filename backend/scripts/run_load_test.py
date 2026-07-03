import os
import sys
import time
import subprocess
import csv

# Add backend to python path
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), "..")))

def run():
    print("==================================================")
    print("Starting Automated Locust Load Testing Pipeline")
    print("==================================================")
    
    # 1. Clean old DB files
    db_file = "locust_test.db"
    if os.path.exists(db_file):
        os.remove(db_file)
        print(f"Removed old {db_file}")

    # Set up environments
    os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///locust_test.db"
    os.environ["KAFKA_ENABLED"] = "false"
    os.environ["REDIS_ENABLED"] = "false"
    os.environ["KMP_DUPLICATE_LIB_OK"] = "TRUE"
    os.environ["TESTING"] = "true"

    # 2. Seed data
    print("\n[Step 1/4] Seeding synthetic trends data...")
    seed_cmd = [sys.executable, "backend/scripts/seed_load_test_data.py"]
    subprocess.run(seed_cmd, check=True)

    # 3. Start Uvicorn Server in Background
    print("\n[Step 2/4] Starting FastAPI Uvicorn Server...")
    server_port = "8085"
    os.makedirs("backend/scratch", exist_ok=True)
    server_log = open("backend/scratch/uvicorn.log", "w")
    env = os.environ.copy()
    env["PYTHONPATH"] = os.path.abspath("backend")
    server_proc = subprocess.Popen(
        [sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", server_port],
        stdout=server_log,
        stderr=server_log,
        env=env
    )
    
    # Wait for server to boot (poll health check)
    print("Waiting for Uvicorn Server to finish startup (loading sentence-transformers)...", flush=True)
    import urllib.request
    booted = False
    for i in range(60):
        try:
            with urllib.request.urlopen(f"http://127.0.0.1:{server_port}/api/health/detailed", timeout=1) as resp:
                if resp.status == 200:
                    booted = True
                    break
        except Exception:
            pass
        time.sleep(1)
        if i % 5 == 0 and i > 0:
            print(f"Waiting... ({i}s elapsed)", flush=True)
            
    if not booted:
        print("Warning: Uvicorn Server did not respond within 60s. Proceeding anyway.", flush=True)
    else:
        print("Uvicorn Server is healthy and ready to accept connections!", flush=True)

    # 4. Run Locust Headlessly
    print("\n[Step 3/4] Running Locust Headless Performance Test (30 seconds, 50 concurrent users, spawn rate 10/sec)...")
    csv_prefix = "backend/scratch/locust_stats"
    locust_cmd = [
        "locust",
        "-f", "backend/locustfile.py",
        "--host", f"http://127.0.0.1:{server_port}",
        "--headless",
        "-u", "50",
        "-r", "10",
        "--run-time", "30s",
        "--csv", csv_prefix,
        "--only-summary"
    ]
    
    try:
        subprocess.run(locust_cmd, check=True)
    except Exception as le:
        print(f"Locust run encountered error/warning: {le}")
        # Print server logs on failure
        server_log.close()
        if os.path.exists("backend/scratch/uvicorn.log"):
            print("\n--- Uvicorn Server Logs on Failure ---")
            with open("backend/scratch/uvicorn.log", "r") as log_f:
                print(log_f.read())
            print("--------------------------------------")

    # 5. Shut Down Server
    print("\n[Step 4/4] Shutting down FastAPI server...")
    server_proc.terminate()
    server_proc.wait()
    try:
        server_log.close()
    except Exception:
        pass
    print("Server shut down.")

    # 6. Read and Print Locust Results CSV
    csv_file = f"{csv_prefix}_stats.csv"
    if os.path.exists(csv_file):
        print("\n==================================================")
        print("LOCUST LOAD TESTING SUMMARY RESULTS")
        print("==================================================")
        with open(csv_file, mode="r") as f:
            reader = csv.reader(f)
            for row in reader:
                if len(row) >= 6:
                    print(f"{row[0]:<40} {row[1]:<8} {row[2]:<8} {row[3]:<12} {row[4]:<12} {row[5]:<10}")
                else:
                    print(", ".join(row))
        print("==================================================")
    else:
        print(f"Locust stats file {csv_file} not found!")

if __name__ == "__main__":
    run()
