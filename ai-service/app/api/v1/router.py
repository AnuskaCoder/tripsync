from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from typing import List, Dict, Any
import json
import logging

from app.models.schemas import (
    TripPlannerRequest, TripPlannerResponse,
    CopilotRequest, CopilotResponse,
    SavingsAnalysisRequest, SavingsAnalysisResponse,
    OptimizationRequest, OptimizationResponse,
    ExperienceOptimizationRequest, ExperienceOptimizationResponse,
    ItineraryDay,
)
from app.services.llm_client import llm_client, LLMMessage
from app.services.prompt_templates import render_prompt
from app.core.security import require_internal_call
from app.core.config import get_settings

router = APIRouter()
logger = logging.getLogger(__name__)
settings = get_settings()


@router.post("/planner/generate", response_model=TripPlannerResponse)
async def generate_itinerary(
    request: TripPlannerRequest,
    api_key: str = Depends(require_internal_call),
):
    """Generate a complete trip itinerary using AI."""
    total_days = (request.end_date - request.start_date).days + 1

    prompt = render_prompt(
        "planner.j2",
        destination=request.destination,
        start_location=request.start_location or "Home",
        start_date=request.start_date.isoformat(),
        end_date=request.end_date.isoformat(),
        total_days=total_days,
        adults=request.adults,
        children=request.children,
        elderly=request.elderly,
        currency=request.currency,
        budget=request.budget_minor,
        families_count=request.families_count,
        accommodation_preference=request.accommodation_preference or "Any",
        transportation_preference=request.transportation_preference or "Any",
        food_preference=request.food_preference or "Any",
        activity_style=request.activity_style,
        interests=", ".join(request.interests) if request.interests else "Not specified",
        daily_schedule_preference=request.daily_schedule_preference or "Balanced",
        special_requirements=request.special_requirements or "None",
    )

    messages = [
        LLMMessage(role="system", content="You are an expert travel planner AI. Output ONLY valid JSON."),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(
            messages=messages,
            temperature=0.7,
            max_tokens=4000,
        )

        itinerary_data = json.loads(response.content)
        return TripPlannerResponse(**itinerary_data)

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI response as JSON: {e}")
        raise HTTPException(status_code=500, detail="AI returned invalid JSON")
    except Exception as e:
        logger.error(f"Itinerary generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/planner/regenerate-day", response_model=ItineraryDay)
async def regenerate_day(
    trip_id: str,
    day_number: int,
    context: Dict[str, Any],
    api_key: str = Depends(require_internal_call),
):
    """Regenerate a single day of the itinerary."""
    # This would use a specific prompt for day regeneration
    # For now, return a placeholder
    raise HTTPException(status_code=501, detail="Not yet implemented")


@router.post("/copilot/chat", response_model=CopilotResponse)
async def copilot_chat(
    request: CopilotRequest,
    context: Dict[str, Any],
    api_key: str = Depends(require_internal_call),
):
    """Handle conversational AI copilot requests."""
    # Build context from trip data (would fetch from backend in real implementation)
    trip_context = {
        "trip_title": context.get("trip_title", "Trip"),
        "destination": context.get("destination", "Destination"),
        "start_date": context.get("start_date"),
        "end_date": context.get("end_date"),
        "current_date": context.get("current_date"),
        "days_elapsed": context.get("days_elapsed", 0),
        "total_days": context.get("total_days", 0),
        "days_remaining": context.get("days_remaining", 0),
        "currency": context.get("currency", "INR"),
        "budget_minor": context.get("budget_minor", 0),
        "spent_minor": context.get("spent_minor", 0),
        "remaining_minor": context.get("remaining_minor", 0),
        "completed_count": context.get("completed_count", 0),
        "total_activities": context.get("total_activities", 0),
        "upcoming_count": context.get("upcoming_count", 0),
        "recent_expenses": context.get("recent_expenses", []),
        "balances": context.get("balances", []),
        "upcoming_activities": context.get("upcoming_activities", []),
    }

    # Render system prompt with context
    system_prompt = render_prompt("copilot.j2", **trip_context, user_message=request.message)

    messages = [LLMMessage(role="system", content=system_prompt)]
    for msg in request.conversation_history[-10:]:  # Last 10 messages
        messages.append(LLMMessage(role=msg.role, content=msg.content))
    messages.append(LLMMessage(role="user", content=request.message))

    try:
        response = await llm_client.complete(
            messages=messages,
            temperature=0.7,
            max_tokens=2000,
        )

        return CopilotResponse(
            response=response.content,
            tool_calls=[],
            recommendations=[],
        )
    except Exception as e:
        logger.error(f"Copilot chat failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/copilot/savings", response_model=SavingsAnalysisResponse)
async def analyze_savings(
    request: SavingsAnalysisRequest,
    api_key: str = Depends(require_internal_call),
):
    """Analyze expenses and provide savings recommendations."""
    prompt = f"""
    Analyze the following trip expenses and provide smart savings recommendations.

    Trip Budget: {request.currency} {request.budget_minor/100:,.2f}
    Days Elapsed: {request.days_elapsed}
    Days Remaining: {request.days_remaining}
    Expenses: {json.dumps(request.expenses, indent=2)}

    Provide recommendations in JSON format:
    {{
      "recommendations": [
        {{"type": "SAVINGS", "title": "...", "description": "...", "impact_estimate_minor": 0, "category": "Food"}}
      ],
      "budget_status": {{"total_spent": 0, "daily_average": 0, "projected_total": 0, "budget_remaining": 0}}
    }}
    """

    messages = [
        LLMMessage(role="system", content="You are a financial advisor for travel. Output ONLY valid JSON."),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(messages=messages, temperature=0.5, max_tokens=2000)
        return json.loads(response.content)
    except Exception as e:
        logger.error(f"Savings analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/copilot/optimize", response_model=OptimizationResponse)
async def optimize_itinerary(
    request: OptimizationRequest,
    api_key: str = Depends(require_internal_call),
):
    """Optimize remaining itinerary based on progress and constraints."""
    prompt = f"""
    Optimize the remaining trip itinerary.

    Remaining Days: {request.remaining_days}
    Remaining Budget: {request.remaining_budget_minor/100:,.2f}
    Completed Activities: {json.dumps(request.completed_activities)}
    Current Itinerary: {json.dumps(request.current_itinerary)}
    Preferences: {json.dumps(request.preferences)}
    Weather: {json.dumps(request.weather_info) if request.weather_info else 'Not available'}

    Provide optimized itinerary in JSON format with changes summary.
    """

    messages = [
        LLMMessage(role="system", content="You are a travel optimization expert. Output ONLY valid JSON."),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(messages=messages, temperature=0.6, max_tokens=3000)
        return json.loads(response.content)
    except Exception as e:
        logger.error(f"Itinerary optimization failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/copilot/experience", response_model=ExperienceOptimizationResponse)
async def optimize_experience(
    request: ExperienceOptimizationRequest,
    api_key: str = Depends(require_internal_call),
):
    """Optimize for experience quality within constraints."""
    prompt = f"""
    Recommend experience improvements for the current trip situation.

    Time Available: {request.time_available_hours} hours
    Group Preferences: {json.dumps(request.group_preferences)}
    Budget Remaining: {request.budget_remaining_minor/100:,.2f}
    Current Location: {request.current_location or 'Unknown'}
    Weather: {request.weather or 'Unknown'}
    Energy Level: {request.energy_level}

    Provide ranked recommendations with estimated cost, time, and priority score.
    """

    messages = [
        LLMMessage(role="system", content="You are a travel experience optimizer. Output ONLY valid JSON."),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(messages=messages, temperature=0.7, max_tokens=2000)
        return json.loads(response.content)
    except Exception as e:
        logger.error(f"Experience optimization failed: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "tripsync-ai"}