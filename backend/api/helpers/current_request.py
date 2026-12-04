from contextvars import ContextVar

from ..utils.roles import is_toda_admin

_request = ContextVar("current_request", default=None)


class CurrentRequestMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        token = _request.set(request)
        try:
            return self.get_response(request)
        finally:
            _request.reset(token)


def changed_by_admin():
    # read the user late: DRF authenticates inside the view
    user = getattr(_request.get(), "user", None)
    return bool(user and user.is_authenticated and is_toda_admin(user))

def current_user():
    return getattr(_request.get(), "user", None)