from datetime import date
from typing import Any

from pydantic import BaseModel, Field


class TripPlannerRequest(BaseModel):
    destination: str
    start_location: str | None = None
    start_date: date
    end_date: date
    adults: int = Field(ge=1)
    children: int = Field(default=0, ge=0)
    elderly: int = Field(ge=0, default=0)
    families_count: int = Field(ge=1, default=1)
    budget_minor: int = Field(ge=0)
    currency: str = "INR"
    accommodation_preference: str | None = None
    transportation_preference: str | None = None
    food_preference: str | None = None
    activity_style: str | None = "balanced"
    interests: list[str] = []
    daily_schedule_preference: str | None = None
    special_requirements: str | None = None


class ItineraryActivity(BaseModel):
    title: str
    description: str
    location: str
    latitude: float | None = None
    longitude: float | None = None
    start_time: str | None = None
    end_time: str | None = None
    estimated_cost_minor: int = 0
    category: str = "Sightseeing"
    priority: int = 2
    order_index: int = 0
    is_flexible: bool = False


class ItineraryDay(BaseModel):
    day_number: int
    date: str
    title: str
    notes: str | None = None
    activities: list[ItineraryActivity]
    estimated_daily_cost_minor: int = 0


class TripPlannerResponse(BaseModel):
    title: str
    description: str
    days: list[ItineraryDay]
    estimated_total_cost_minor: int
    budget_breakdown: dict[str, int]
    packing_checklist: list[str]
    travel_reminders: list[str]
    alternative_activities: list[dict[str, Any]]


class CopilotMessage(BaseModel):
    role: str
    content: str


class CopilotRequest(BaseModel):
    trip_id: str
    user_id: str
    message: str
    conversation_history: list[CopilotMessage] = []


class CopilotResponse(BaseModel):
    response: str
    tool_calls: list[dict[str, Any]] = []
    recommendations: list[dict[str, Any]] = []


class SavingsAnalysisRequest(BaseModel):
    trip_id: str
    expenses: list[dict[str, Any]]
    budget_minor: int
    currency: str
    days_elapsed: int
    days_remaining: int


class SavingsRecommendation(BaseModel):
    type: str = "SAVINGS"
    title: str
    description: str
    impact_estimate_minor: int | None = None
    category: str | None = None


class SavingsAnalysisResponse(BaseModel):
    recommendations: list[SavingsRecommendation]
    budget_status: dict[str, Any]


class OptimizationRequest(BaseModel):
    trip_id: str
    current_itinerary: list[dict[str, Any]]
    completed_activities: list[str]
    remaining_days: int
    remaining_budget_minor: int
    preferences: dict[str, Any]
    weather_info: dict[str, Any] | None = None


class OptimizedActivity(BaseModel):
    day_number: int
    date: str
    activities: list[ItineraryActivity]
    notes: str | None = None


class OptimizationResponse(BaseModel):
    optimized_itinerary: list[OptimizedActivity]
    changes_summary: list[str]
    estimated_cost_change_minor: int


class ExperienceOptimizationRequest(BaseModel):
    trip_id: str
    time_available_hours: float
    group_preferences: list[str]
    budget_remaining_minor: int
    current_location: str | None = None
    weather: str | None = None
    energy_level: str = "medium"


class ExperienceRecommendation(BaseModel):
    title: str
    description: str
    estimated_cost_minor: int
    estimated_time_hours: float
    priority_score: float
    reason: str


class ExperienceOptimizationResponse(BaseModel):
    recommendations: list[ExperienceRecommendation]


class ToolCall(BaseModel):
    name: str
    arguments: dict[str, Any]
    result: Any | None = None
