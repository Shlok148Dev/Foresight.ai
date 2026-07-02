import random
import uuid
from locust import HttpUser, task, between

class ForesightUser(HttpUser):
    wait_time = between(0.5, 2.0)
    
    def on_start(self):
        """Registers a locust user and obtains a valid JWT token."""
        self.username = f"locust_user_{uuid.uuid4().hex[:6]}"
        self.email = f"{self.username}@foresight.ai"
        self.password = "LocustPass123!"
        
        # Register user
        register_payload = {
            "email": self.email,
            "username": self.username,
            "password": self.password,
            "full_name": "Locust Load Tester"
        }
        resp = self.client.post("/api/auth/register", json=register_payload)
        
        if resp.status_code == 201:
            self.token = resp.json().get("access_token")
        else:
            # Fallback to login if already exists (should not happen with unique usernames)
            login_payload = {
                "username": self.username,
                "password": self.password
            }
            login_resp = self.client.post("/api/auth/login", data=login_payload)
            self.token = login_resp.json().get("access_token")
            
        self.headers = {"Authorization": f"Bearer {self.token}"}
        self.trend_ids = []

    def _refresh_trend_ids(self):
        """Fetches the list of trends to discover valid IDs for detail routes."""
        resp = self.client.get("/api/trends/", headers=self.headers)
        if resp.status_code == 200:
            trends = resp.json()
            self.trend_ids = [t["id"] for t in trends if "id" in t]

    @task(3)
    def get_trends(self):
        """Requests list of trends."""
        self.client.get("/api/trends/", headers=self.headers)

    @task(1)
    def ingest_signal(self):
        """Ingests a random synthetic signal."""
        platforms = ["twitter", "reddit", "discord", "hackernews", "youtube", "tiktok"]
        payload = {
            "text": f"Locust load test signal content with random uuid {uuid.uuid4().hex[:12]} regarding emerging tech trends.",
            "platform": random.choice(platforms),
            "author": f"user_{uuid.uuid4().hex[:4]}",
            "metadata": {"source": "locust"}
        }
        self.client.post("/api/signals/ingest", json=payload, headers=self.headers)

    @task(2)
    def get_trend_detail(self):
        """Requests details of a random trend."""
        if not self.trend_ids:
            self._refresh_trend_ids()
            
        if self.trend_ids:
            trend_id = random.choice(self.trend_ids)
            self.client.get(f"/api/trends/{trend_id}", headers=self.headers)

    @task(2)
    def get_propagation(self):
        """Requests propagation path for a trend."""
        if not self.trend_ids:
            self._refresh_trend_ids()
            
        if self.trend_ids:
            trend_id = random.choice(self.trend_ids)
            self.client.get(f"/api/trends/{trend_id}/propagation", headers=self.headers)

    @task(1)
    def get_comparison(self):
        """Requests social reaction / model comparison for a trend."""
        if not self.trend_ids:
            self._refresh_trend_ids()
            
        if self.trend_ids:
            trend_id = random.choice(self.trend_ids)
            self.client.get(f"/api/trends/{trend_id}/comparison", headers=self.headers)
