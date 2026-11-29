import pytest

def test_dashboard_summary_api(client, admin_token):
    headers = {"Authorization": f"Bearer {admin_token}"}
    response = client.get("/api/dashboard/summary", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "total_transactions_analyzed" in data
    assert "false_positive_rate" in data
    assert "model_precision" in data

def test_transactions_list_api(client, analyst_token):
    headers = {"Authorization": f"Bearer {analyst_token}"}
    response = client.get("/api/transactions?limit=10", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data
    assert len(data["items"]) <= 10

def test_customers_list_api(client, analyst_token):
    headers = {"Authorization": f"Bearer {analyst_token}"}
    response = client.get("/api/customers?limit=5", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data

def test_alerts_list_and_feedback_api(client, analyst_token):
    headers = {"Authorization": f"Bearer {analyst_token}"}
    # List alerts
    response = client.get("/api/alerts?limit=5", headers=headers)
    assert response.status_code == 200
    data = response.json()
    assert "items" in data

    if len(data["items"]) > 0:
        alert_id = data["items"][0]["id"]
        # Post feedback
        fb_resp = client.post(f"/api/alerts/{alert_id}/feedback", headers=headers, json={
            "disposition": "True Positive",
            "comments": "Verified layering pattern in offshore accounts."
        })
        assert fb_resp.status_code == 200
        assert fb_resp.json()["disposition"] == "True Positive"

def test_live_detection_analyze_api(client, analyst_token):
    headers = {"Authorization": f"Bearer {analyst_token}"}
    payload = {
        "amount": 95000.0,
        "currency": "USD",
        "sender_account_number": "ACC-TEST-001",
        "receiver_account_number": "ACC-TEST-002",
        "sender_name": "Apex Shell Corp",
        "receiver_name": "Offshore Trust LLC",
        "sender_country": "PAN",
        "receiver_country": "CYM",
        "transaction_type": "Wire Transfer"
    }
    response = client.post("/api/detection/analyze", headers=headers, json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["risk_score"] > 50.0
    assert data["is_suspicious"] is True
    assert len(data["risk_indicators"]) > 0

def test_reports_generation_api(client, analyst_token):
    headers = {"Authorization": f"Bearer {analyst_token}"}
    response = client.post("/api/reports/generate", headers=headers, json={
        "report_type": "DAILY_AML",
        "format": "JSON"
    })
    assert response.status_code == 200
    data = response.json()
    assert data["report_type"] == "DAILY_AML"
    assert "summary_stats" in data
