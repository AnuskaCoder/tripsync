import json
import logging
from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.config import get_settings
from app.core.security import require_internal_call
from app.models.schemas import (
    CopilotRequest,
    CopilotResponse,
    ExperienceOptimizationRequest,
    ExperienceOptimizationResponse,
    ItineraryActivity,
    ItineraryDay,
    OptimizationRequest,
    OptimizationResponse,
    SavingsAnalysisRequest,
    SavingsAnalysisResponse,
    ToolCall,
    TripPlannerRequest,
    TripPlannerResponse,
)
from app.services.llm_client import LLMMessage, llm_client
from app.services.prompt_templates import render_prompt

router = APIRouter()
logger = logging.getLogger(__name__)
settings = get_settings()

PROMPT_DIR = "day_regeneration.j2"


class RegenerateDayRequest(BaseModel):
    day_context: dict[str, Any] = {}
    current_activities: list[ItineraryActivity] = []
    request: str = "Regenerate the remaining activities for this day, keeping completed ones."
    provider: str | None = None
    model: str | None = None


class ToolCallRequest(BaseModel):
    """Simulated backend tool call (internal). Used by tool-calling tests/clients."""
    name: str
    arguments: dict[str, Any] = {}
    result: Any | None = None


def _parse_json(text: str) -> Any:
    cleaned = text.strip()
    if cleaned.startswith("```"):
        cleaned = cleaned.split("```", 2)[1]
        if cleaned.startswith("json"):
            cleaned = cleaned[4:]
        cleaned = cleaned.rsplit("```", 1)[0]
    return json.loads(cleaned.strip())


def _normalize_activities(raw: list[dict[str, Any]]) -> list[ItineraryActivity]:
    out: list[ItineraryActivity] = []
    for i, a in enumerate(raw):
        start = a.get("startTime") or a.get("start_time")
        end = a.get("endTime") or a.get("end_time")
        out.append(ItineraryActivity(
            title=a.get("title") or "Activity",
            description=a.get("description") or "",
            location=a.get("location") or "",
            latitude=a.get("latitude"),
            longitude=a.get("longitude"),
            start_time=str(start) if start is not None else None,
            end_time=str(end) if end is not None else None,
            estimated_cost_minor=int(
                a.get("estimatedCostMinor") or a.get("estimated_cost_minor") or 0
            ),
            category=a.get("category") or "Sightseeing",
            priority=int(a.get("priority") or 2),
            order_index=int(a.get("order_index") or a.get("orderIndex") or i),
            is_flexible=bool(a.get("isFlexible") or a.get("is_flexible")),
        ))
    return out


@router.post("/planner/generate", response_model=TripPlannerResponse)
async def generate_itinerary(
    request: TripPlannerRequest,
    api_key: str = Depends(require_internal_call),
) -> TripPlannerResponse:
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
        budget=f"{request.budget_minor / 100:.2f}",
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
        LLMMessage(
            role="system",
            content="You are an expert travel planner AI. Output ONLY valid JSON.",
        ),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(
            messages=messages,
            temperature=0.7,
            max_tokens=4000,
        )

        itinerary_data = _parse_json(response.content)
        return TripPlannerResponse(**itinerary_data)

    except json.JSONDecodeError as e:
        logger.error(f"Failed to parse AI response as JSON: {e}")
        raise HTTPException(status_code=500, detail="AI returned invalid JSON") from e
    except Exception as e:
        logger.error(f"Itinerary generation failed: {e}")
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.post("/planner/regenerate-day", response_model=ItineraryDay)
async def regenerate_day(
    trip_id: str,
    day_number: int,
    request: RegenerateDayRequest,
    api_key: str = Depends(require_internal_call),
) -> ItineraryDay:
    """Regenerate a single day of the itinerary using the LLM, preserving completed activities."""
    context = {
        "trip_id": trip_id,
        "day_number": day_number,
        **(request.day_context or {}),
    }
    system_prompt = render_prompt(PROMPT_DIR, **context)
    completed_json = json.dumps(
        [a.model_dump() for a in request.current_activities if a.order_index >= 0]
    )
    user_prompt = (
        f"Regenerate activities for day {day_number}.\n"
        f"Keep these completed activities unchanged: {completed_json}\n"
        f"Request: {request.request}"
    )
    messages = [
        LLMMessage(role="system", content=system_prompt),
        LLMMessage(role="user", content=user_prompt),
    ]
    try:
        response = await llm_client.complete(
            messages=messages,
            provider=request.provider,
            model=request.model,
            temperature=0.7,
            max_tokens=3000,
        )
        data = _parse_json(response.content)
        if isinstance(data, dict):
            data = data.get("activities", data.get("days", [{}])[0].get("activities", []))
        activities = _normalize_activities(data if isinstance(data, list) else [])
        day_date = context.get("date")
        if isinstance(day_date, str) and len(day_date) >= 10:
            day_date = day_date[:10]
        else:
            day_date = context.get("date") or ""
        return ItineraryDay(
            day_number=day_number,
            date=day_date,
            title=context.get("title") or f"Day {day_number}",
            notes=context.get("notes"),
            activities=activities,
            estimated_daily_cost_minor=sum(a.estimated_cost_minor for a in activities),
        )
    except Exception as e:
        logger.error(f"Day regeneration failed for trip {trip_id} day {day_number}: {e}")
        raise HTTPException(status_code=500, detail=f"Day regeneration failed: {e}") from e


@router.post("/tools/call", response_model=ToolCall)
async def call_tool(
    request: ToolCallRequest,
    api_key: str = Depends(require_internal_call),
) -> ToolCall:
    """Execute a whitelisted backend tool and return its result.

    Tools available to the AI:
      - get_trip_summary: returns trip-level budget/spend/participants from backend context.
      - get_itinerary_progress: returns activity completion counts from backend context.
    Financial figures MUST be supplied by the backend (arguments), never invented by the model.
    """
    name = request.name.lower()
    args = request.arguments or {}
    if name == "get_trip_summary":
        result = {
            "budget_minor": args.get("budget_minor", 0),
            "spent_minor": args.get("spent_minor", 0),
            "remaining_minor": args.get("budget_minor", 0) - args.get("spent_minor", 0),
            "participant_count": args.get("participant_count", 0),
            "expense_count": args.get("expense_count", 0),
        }
    elif name == "get_itinerary_progress":
        counts = args.get("counts") or {}
        result = {
            "total_activities": args.get("total_activities", 0),
            "counts": counts,
        }
    else:
        raise HTTPException(status_code=404, detail=f"Unknown tool: {name}")
    return ToolCall(name=name, arguments=args, result=result)


@router.post("/copilot/chat", response_model=CopilotResponse)
async def copilot_chat(
    request: CopilotRequest,
    context: dict[str, Any],
    api_key: str = Depends(require_internal_call),
) -> CopilotResponse:
    """Handle conversational AI copilot requests with tool-calling support."""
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

    system_prompt = render_prompt("copilot.j2", **trip_context, user_message=request.message)

    messages: list[LLMMessage] = [LLMMessage(role="system", content=system_prompt)]
    for msg in request.conversation_history[-10:]:
        messages.append(LLMMessage(role=msg.role, content=msg.content))
    messages.append(LLMMessage(role="user", content=request.message))

    tools = [
        {
            "type": "function",
            "function": {
                "name": "get_trip_summary",
                "description": (
                    "Return authoritative trip budget, spend, participant and expense counts. "
                    "The backend must supply the numbers; never invent financial figures."
                ),
                "parameters": {
                    "type": "object",
                    "properties": {
                        "budget_minor": {"type": "integer"},
                        "spent_minor": {"type": "integer"},
                        "participant_count": {"type": "integer"},
                        "expense_count": {"type": "integer"},
                    },
                    "required": [
                        "budget_minor",
                        "spent_minor",
                        "participant_count",
                        "expense_count",
                    ],
                    "additionalProperties": False,
                },
            },
        },
        {
            "type": "function",
            "function": {
                "name": "get_itinerary_progress",
                "description": "Return itinerary activity counts by status.",
                "parameters": {
                    "type": "object",
                    "properties": {
                        "total_activities": {"type": "integer"},
                        "counts": {"type": "object"},
                    },
                    "required": ["total_activities", "counts"],
                    "additionalProperties": False,
                },
            },
        },
    ]

    tool_calls: list[dict[str, Any]] = []
    try:
        response = await llm_client.complete(
            messages=messages,
            temperature=0.7,
            max_tokens=2000,
            tools=tools,
        )
        # If the provider exposes tool calls, handle them; otherwise return prose.
        for tc in getattr(response, "tool_calls", None) or []:
            name = str(tc.get("name")) if isinstance(tc, dict) else str(getattr(tc, "name", ""))
            arguments = (
                tc.get("arguments")
                if isinstance(tc, dict)
                else getattr(tc, "arguments", None)
            )
            if isinstance(arguments, str):
                try:
                    arguments = json.loads(arguments)
                except Exception:
                    arguments = {}
            try:
                tool = await call_tool(ToolCallRequest(name=name, arguments=arguments or {}),
                                       api_key=api_key)
            except Exception as e:
                tool = ToolCall(name=name, arguments=arguments or {}, result={"error": str(e)})
            tool_calls.append(
                {"name": tool.name, "arguments": tool.arguments, "result": tool.result}
            )
        return CopilotResponse(
            response=response.content,
            tool_calls=tool_calls,
            recommendations=[],
        )
    except Exception as e:
        logger.error(f"Copilot chat failed: {e}")
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.post("/copilot/savings", response_model=SavingsAnalysisResponse)
async def analyze_savings(
    request: SavingsAnalysisRequest,
    api_key: str = Depends(require_internal_call),
) -> SavingsAnalysisResponse:
    """Analyze expenses and provide savings recommendations."""
    total_spent = sum(int(e.get("amount_minor", 0) or 0) for e in request.expenses)
    daily_average = round(total_spent / max(request.days_elapsed, 1))
    projected_total = daily_average * (request.days_elapsed + request.days_remaining)
    budget_remaining = request.budget_minor - total_spent

    prompt = f"""
    Analyze the following trip expenses and provide smart savings recommendations.

    Trip Budget: {request.currency} {request.budget_minor/100:,.2f}
    Days Elapsed: {request.days_elapsed}
    Days Remaining: {request.days_remaining}
    Expenses: {json.dumps(request.expenses, indent=2)}

    Provide recommendations in JSON format:
    {{
      "recommendations": [
        {{
          "type": "SAVINGS",
          "title": "...",
          "description": "...",
          "impact_estimate_minor": 0,
          "category": "Food"
        }}
      ],
      "budget_status": {{
        "total_spent": 0,
        "daily_average": 0,
        "projected_total": 0,
        "budget_remaining": 0
      }}
    }}
    """

    messages = [
        LLMMessage(
            role="system",
            content="You are a financial advisor for travel. Output ONLY valid JSON.",
        ),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(messages=messages, temperature=0.5, max_tokens=2000)
        data = _parse_json(response.content)
        data.setdefault("budget_status", {
            "total_spent": total_spent,
            "daily_average": daily_average,
            "projected_total": projected_total,
            "budget_remaining": budget_remaining,
        })
        return SavingsAnalysisResponse(**data)
    except Exception as e:
        logger.error(f"Savings analysis failed: {e}")
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.post("/copilot/optimize", response_model=OptimizationResponse)
async def optimize_itinerary(
    request: OptimizationRequest,
    api_key: str = Depends(require_internal_call),
) -> OptimizationResponse:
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
        LLMMessage(
            role="system",
            content="You are a travel optimization expert. Output ONLY valid JSON.",
        ),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(messages=messages, temperature=0.6, max_tokens=3000)
        return OptimizationResponse(**_parse_json(response.content))
    except Exception as e:
        logger.error(f"Itinerary optimization failed: {e}")
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.post("/copilot/experience", response_model=ExperienceOptimizationResponse)
async def optimize_experience(
    request: ExperienceOptimizationRequest,
    api_key: str = Depends(require_internal_call),
) -> ExperienceOptimizationResponse:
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
        LLMMessage(
            role="system",
            content="You are a travel experience optimizer. Output ONLY valid JSON.",
        ),
        LLMMessage(role="user", content=prompt),
    ]

    try:
        response = await llm_client.complete(messages=messages, temperature=0.7, max_tokens=2000)
        return ExperienceOptimizationResponse(**_parse_json(response.content))
    except Exception as e:
        logger.error(f"Experience optimization failed: {e}")
        raise HTTPException(status_code=500, detail=str(e)) from e


@router.get("/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "healthy", "service": "tripsync-ai"}
