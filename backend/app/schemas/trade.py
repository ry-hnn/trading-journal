from datetime import datetime
from typing import Optional
from pydantic import BaseModel, field_validator

from app.models.trade import TradeSide


class TradeCreate(BaseModel):
    symbol: str
    side: TradeSide
    quantity: float
    entry_price: float
    exit_price: Optional[float] = None
    entry_date: datetime
    exit_date: Optional[datetime] = None
    notes: Optional[str] = None

    @field_validator("symbol")
    @classmethod
    def symbol_upper(cls, v: str) -> str:
        return v.strip().upper()


class TradeUpdate(BaseModel):
    exit_price: Optional[float] = None
    exit_date: Optional[datetime] = None
    notes: Optional[str] = None


class TradeRead(BaseModel):
    model_config = {"from_attributes": True}

    id: int
    user_id: int
    symbol: str
    side: TradeSide
    quantity: float
    entry_price: float
    exit_price: Optional[float]
    entry_date: datetime
    exit_date: Optional[datetime]
    notes: Optional[str]
    created_at: datetime
    updated_at: datetime
