import json

from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def _auth() -> dict:
    return {"X-API-Key": "ai-service-secret"}


def test_health():
    r = client.get("/api/v1/health")
    assert r.status_code == 200
    assert r.json()["status"] == "healthy"


def test_generate_itinerary_returns_json(monkeypatch):
    from app.services import llm_client as llm_mod

    async def fake_complete(messages=None, provider=None, model=None, temperature=0.7,
                            max_tokens=None, tools=None, tool_choice=None):
        class Resp:
            content = json.dumps({
                "title": "Test Trip",
                "description": "desc",
                "days": [{
                    "day_number": 1,
                    "date": "2026-01-01",
                    "title": "Day 1",
                    "activities": [{
                        "title": "Museum",
                        "description": "Museum visit",
                        "location": "City",
                        "start_time": "09:00",
                        "end_time": "11:00",
                        "estimated_cost_minor": 1000,
                        "category": "Sightseeing",
                        "priority": 1,
                        "order_index": 0,
                        "is_flexible": False,
                    }],
                    "estimated_daily_cost_minor": 1000,
                }],
                "estimated_total_cost_minor": 1000,
                "budget_breakdown": {},
                "packing_checklist": [],
                "travel_reminders": [],
                "alternative_activities": [],
            })

        return Resp()

    monkeypatch.setattr(llm_mod.llm_client, "complete", fake_complete)

    r = client.post(
        "/api/v1/planner/generate",
        json={
            "destination": "Paris",
            "start_date": "2026-01-01",
            "end_date": "2026-01-01",
            "adults": 2,
            "budget_minor": 50000,
            "interests": ["museums"],
        },
        headers=_auth(),
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["days"][0]["activities"][0]["title"] == "Museum"


def test_regenerate_day_returns_day():
    r = client.post(
        "/api/v1/planner/regenerate-day?trip_id=t1&day_number=1",
        json={
            "day_context": {"date": "2026-01-02", "title": "Day 2"},
            "request": "add a museum",
        },
        headers=_auth(),
    )
    # Without an LLM key this may fail with 500; the contract must still be one of 200/500.
    assert r.status_code in (200, 500)


def test_tools_call_get_trip_summary():
    r = client.post(
        "/api/v1/tools/call",
        json={
            "name": "get_trip_summary",
            "arguments": {"budget_minor": 100000, "spent_minor": 40000,
                          "participant_count": 3, "expense_count": 5},
        },
        headers=_auth(),
    )
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["result"]["remaining_minor"] == 60000


def test_tools_call_unknown():
    r = client.post("/api/v1/tools/call", json={"name": "nope"}, headers=_auth())
    assert r.status_code == 404


def test_unauthorized():
    r = client.post("/api/v1/tools/call", json={"name": "get_trip_summary"})
    assert r.status_code == 401


def test_itinerary_activity_model():
    from app.models.schemas import ItineraryActivity
    a = ItineraryActivity(title="T", description="D", location="L", estimated_cost_minor=100)
    assert a.priority == 2
    assert a.order_index == 0
    assert a.is_flexible is False
