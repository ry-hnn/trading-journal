from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    pass


# Import models here so Alembic can discover them when it imports this module.
from app.models.user import User  # noqa: F401, E402
from app.models.trade import Trade  # noqa: F401, E402
