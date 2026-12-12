from collections.abc import Mapping


class ApplicationError(Exception):
    def __init__(
        self,
        status_code: int,
        detail: str,
        code: str,
        headers: Mapping[str, str] | None = None,
    ) -> None:
        super().__init__(detail)
        self.status_code = status_code
        self.detail = detail
        self.code = code
        self.headers = headers
