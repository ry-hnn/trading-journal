from typing import List, Optional

from sqlalchemy.orm import Session

from app.models.trade import Trade
from app.schemas.trade import TradeCreate, TradeUpdate


def create(db: Session, data: TradeCreate, user_id: int) -> Trade:
    trade = Trade(**data.model_dump(), user_id=user_id)
    db.add(trade)
    db.commit()
    db.refresh(trade)
    return trade


def get(db: Session, trade_id: int, user_id: int) -> Optional[Trade]:
    return db.query(Trade).filter(Trade.id == trade_id, Trade.user_id == user_id).first()


def list_by_user(db: Session, user_id: int, skip: int = 0, limit: int = 100) -> List[Trade]:
    return (
        db.query(Trade)
        .filter(Trade.user_id == user_id)
        .order_by(Trade.entry_date.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def update(db: Session, trade: Trade, data: TradeUpdate) -> Trade:
    for field, value in data.model_dump(exclude_unset=True).items():
        setattr(trade, field, value)
    db.commit()
    db.refresh(trade)
    return trade


def delete(db: Session, trade: Trade) -> None:
    db.delete(trade)
    db.commit()
