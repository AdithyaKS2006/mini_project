from locust import HttpUser, task, between


class CyberSandboxUser(HttpUser):
    wait_time = between(1, 3)

    def on_start(self):
        self.client.post(
            "/api/v1/auth/login/",
            json={"email": "analyst@cyber.io", "password": "demo1234"},
        )

    @task(3)
    def view_threat_feed(self):
        self.client.get("/api/v1/threats/")

    @task(2)
    def view_dashboard(self):
        self.client.get("/api/v1/analytics/dashboard/")

    @task(1)
    def classify_ioc(self):
        self.client.post(
            "/api/v1/ml/classify/",
            json={"value": "1.2.3.4", "type": "ip"},
        )
