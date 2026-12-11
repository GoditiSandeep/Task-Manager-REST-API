import time
from collections import defaultdict, deque
from functools import wraps
from flask import current_app, jsonify, request


class InMemoryRateLimiter:
    """Sliding-window in-memory rate limiter keyed by client IP and route."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)

    def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = time.monotonic()
        bucket = self._hits[key]
        cutoff = now - window_seconds
        while bucket and bucket[0] < cutoff:
            bucket.popleft()
        if len(bucket) >= limit:
            retry_after = max(1, int(window_seconds - (now - bucket[0])))
            return False, retry_after
        bucket.append(now)
        return True, 0


_limiter = InMemoryRateLimiter()


def rate_limit(limit_config_key: str = "AUTH_RATE_LIMIT_PER_MINUTE", window_seconds: int = 60):
    """Decorator applying a per-IP sliding-window rate limit."""

    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            limit = int(current_app.config.get(limit_config_key, 30))
            ip = request.headers.get("X-Forwarded-For", request.remote_addr or "unknown").split(",")[0].strip()
            key = f"{request.endpoint}:{ip}"
            allowed, retry_after = _limiter.check(key, limit=limit, window_seconds=window_seconds)
            if not allowed:
                return (
                    jsonify(
                        {
                            "error": "Too many requests. Please slow down and try again shortly.",
                            "code": "rate_limit_exceeded",
                            "retry_after_seconds": retry_after,
                        }
                    ),
                    429,
                )
            return fn(*args, **kwargs)

        return wrapper

    return decorator
