from dishka.integrations.fastapi import DishkaRoute, FromDishka
from fastapi import APIRouter
from redis.asyncio import Redis
from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession

from app.shared.schemas import Schema

router = APIRouter(prefix="/health", tags=["health"], route_class=DishkaRoute)


class HealthStatus(Schema):
    status: str
    database: bool
    redis: bool


@router.get("")
async def health_check(session: FromDishka[AsyncSession], redis: FromDishka[Redis]) -> HealthStatus:
    # Either check raises when its service is down, and the 500 is what takes the instance out.
    await session.execute(text("select 1"))
    await redis.ping()  # pyright: ignore[reportUnknownMemberType] -- redis-py types ping loosely
    return HealthStatus(status="ok", database=True, redis=True)
