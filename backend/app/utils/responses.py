from flask import jsonify


def success_response(data=None, message: str | None = None, status: int = 200, meta: dict | None = None):
    payload = {}
    if message is not None:
        payload["message"] = message
    if data is not None:
        payload["data"] = data
    if meta is not None:
        payload["meta"] = meta
    return jsonify(payload), status


def error_response(message: str, status: int = 400, code: str = "bad_request", details=None):
    payload = {
        "error": message,
        "code": code,
    }
    if details is not None:
        payload["details"] = details
    return jsonify(payload), status
