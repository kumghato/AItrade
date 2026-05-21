"""
Kronos Microservice — Startup Script
=====================================
Clones the official Kronos repository, installs dependencies,
and starts the Flask microservice.

Usage (Windows PowerShell):
  cd f:/web/aitrade/kronos_service
  python setup_and_run.py

Or manually:
  git clone https://github.com/shiyu-coder/Kronos kronos_repo
  pip install -r requirements.txt
  python app.py
"""

import subprocess
import sys
import os
from pathlib import Path

SERVICE_DIR = Path(__file__).parent
REPO_DIR    = SERVICE_DIR.parent / "kronos_repo"

def run(cmd: list[str], **kw):
    print(f"> {' '.join(cmd)}")
    subprocess.run(cmd, check=True, **kw)

def main():
    # 1. Clone Kronos repo if not already present
    if not REPO_DIR.exists():
        print("Cloning Kronos repository …")
        run(["git", "clone", "https://github.com/shiyu-coder/Kronos", str(REPO_DIR)])
    else:
        print(f"Kronos repo already at {REPO_DIR}")

    # 2. Install dependencies
    print("Installing Python dependencies …")
    run([sys.executable, "-m", "pip", "install", "-r", str(SERVICE_DIR / "requirements.txt")])

    # 3. Add kronos_repo to PYTHONPATH so Flask can import `model`
    env = os.environ.copy()
    env["PYTHONPATH"] = str(REPO_DIR) + os.pathsep + env.get("PYTHONPATH", "")

    # 4. Start the Flask service
    print("Starting Kronos microservice on http://localhost:5050 …")
    run([sys.executable, str(SERVICE_DIR / "app.py")], env=env)

if __name__ == "__main__":
    main()
