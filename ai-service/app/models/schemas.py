from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import date, time
from enum import Enum


class TripPlannerRequest(BaseModel):
    destination: str
    start_location: Optional[str] = None
    start_date: date
    end_date: date
    adults: int = Field(ge=1)
    children: int = Field(ge=0)
    elderly: int = Field(ge=0, default=0)
    families_count: int = Field(ge=1, default=1)
    budget_minor: int = Field(ge=0)
    currency: str = "INR"
    accommodation_preference: Optional[str] = None
    transportation_preference: Optional[str] = None
    food_preference: Optional[str] = None
    activity_style: Optional[str] = "balanced"
    interests: List[str] = []
    daily_schedule_preference: Optional[str] = None
    special_requirements: Optional[str] = None


class ItineraryActivity(BaseModel):
    title: str
    description: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    start_time: Optional[str] = None
    end_time: Optional[str] = None
    estimated_cost_minor: int = 0
    category: str = "Sightseeing"
    priority: int = 2
    order_index: int = 0
    is_flexible: bool = False


class ItineraryDay(BaseModel):
    day_number: int
    date: str
    title: str
    notes: Optional[str] = None
    activities: List[ItineraryActivity]
    estimated_daily_cost_minor: int = 0


class TripPlannerResponse(BaseModel):
    title: str
    description: str
    days: List[ItineraryDay]
    estimated_total_cost_minor: int
    budget_breakdown: Dict[str, int]
    packing_checklist: List[str]
    travel_reminders: List[str]
    alternative_activities: List[Dict[str, Any]]


class CopilotMessage(BaseModel):
    role: str
    content: str


class CopilotRequest(BaseModel):
    trip_id: str
    user_id: str
    message: str
    conversation_history: List[CopilotMessage] = []


class CopilotResponse(BaseModel):
    response: str
    tool_calls: List[Dict[str, Any]] = []
    recommendations: List[Dict[str, Any]] = []


class SavingsAnalysisRequest(BaseModel):
    trip_id: str
    expenses: List[Dict[str, Any]]
    budget_minor: int
    currency: str
    days_elapsed: int
    days_remaining: int


class SavingsRecommendation(BaseModel):
    type: str = "SAVINGS"
    title: str
    description: str
    impact_estimate_minor: Optional[int] = None
    category: Optional[str] = None


class SavingsAnalysisResponse(BaseModel):
    recommendations: List[SavingsRecommendation]
    budget_status: Dict[str, Any]


class OptimizationRequest(BaseModel):
    trip_id: str
    current_itinerary: List[Dict[str, Any]]
    completed_activities: List[str]
    remaining_days: int
    remaining_budget_minor: int
    preferences: Dict[str, Any]
    weather_info: Optional[Dict[str, Any]] = None


class OptimizedActivity(BaseModel):
    day_number: int
    date: str
    activities: List[ItineraryActivity]
    notes: Optional[str] = None


class OptimizationResponse(BaseModel):
    optimized_itinerary: List[OptimizedActivity]
    changes_summary: List[str]
    estimated_cost_change_minor: int


class ExperienceOptimizationRequest(BaseModel):
    trip_id: str
    time_available_hours: float
    group_preferences: List[str]
    budget_remaining_minor: int
    current_location: Optional[str] = None
    weather: Optional[str] = None
    energy_level: str = "medium"


class ExperienceRecommendation(BaseModel):
    title: str
    description: str
    estimated_cost_minor: int
    estimated_time_hours: float
    priority_score: float
    reason: str


class ExperienceOptimizationResponse(BaseModel):
    recommendations: List[ExperienceRecommendation]


class ToolCall(BaseModel):
    name: str
    arguments: Dict[str, Any]
    result: Optional[Any] = None