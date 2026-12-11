from datetime import datetime, timezone
from zoneinfo import ZoneInfo

IST = ZoneInfo("Asia/Kolkata")


def utcnow() -> datetime:
    """Return timezone-aware UTC datetime."""
    return datetime.now(timezone.utc)


def to_aware_utc(dt: datetime | None) -> datetime | None:
    """Normalize naive or aware datetime to UTC aware datetime."""
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def to_ist(dt: datetime | None) -> datetime | None:
    """Convert a datetime to Indian Standard Time (Asia/Kolkata)."""
    aware = to_aware_utc(dt)
    if aware is None:
        return None
    return aware.astimezone(IST)


def format_ist_iso(dt: datetime | None) -> str | None:
    """Return ISO-8601 string in IST (+05:30) for consistent frontend display."""
    ist_dt = to_ist(dt)
    return ist_dt.isoformat() if ist_dt else None


def now_ist() -> datetime:
    """Return current datetime in IST."""
    return datetime.now(IST)
