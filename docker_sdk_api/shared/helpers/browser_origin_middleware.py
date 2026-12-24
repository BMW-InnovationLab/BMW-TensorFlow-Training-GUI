from starlette.datastructures import Headers
from starlette.responses import PlainTextResponse

GUI_ORIGINS = ["http://localhost:4200", "http://127.0.0.1:4200"]
# pages and downloads that may be opened through a link, none of them changes anything
LINKED_PATHS = ("/docs", "/models_services/")


class BrowserOriginMiddleware:
    """
    Refuse requests that a browser sends on behalf of another website.

    This service has no login and CORS only hides the response from a foreign website, the request itself would
    still be executed. Clients other than browsers send neither of these headers and are not affected.
    """

    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] == "http" and not self._is_allowed(scope["method"], scope["path"], Headers(scope=scope)):
            response = PlainTextResponse("Cross-site request refused", status_code=403)
            await response(scope, receive, send)
            return
        await self.app(scope, receive, send)

    @staticmethod
    def _is_allowed(method: str, path: str, headers: Headers) -> bool:
        origin = headers.get("origin")
        if origin is not None:
            return origin in GUI_ORIGINS or origin == "http://" + headers.get("host", "")
        if headers.get("sec-fetch-site", "none") in ("same-origin", "none"):
            return True
        return method == "GET" and path.startswith(LINKED_PATHS) and headers.get("sec-fetch-mode") == "navigate" \
            and headers.get("sec-fetch-dest") == "document"
