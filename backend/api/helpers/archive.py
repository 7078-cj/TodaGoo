import json

from ..api_models.archives_models import Archive
from ..helpers.current_request import current_user
from ..serializers.archive_serializers import ARCHIVERS, build_snapshot

# fields that change on every save and aren't worth listing
SKIP_KEYS = {"updated_at"}


def _fmt(value, limit=80):
    """Short, readable text for one value in the description."""
    if value is None or value == "":
        return "—"
    if isinstance(value, bool):
        return "Yes" if value else "No"
    if isinstance(value, (dict, list)):
        text = json.dumps(value, ensure_ascii=False, default=str)
    else:
        text = str(value)
    return text if len(text) <= limit else text[: limit - 1] + "…"


def build_description(instance, action, name, data):
    """
    e.g.
    Incident #8 was updated by todaAdmin.
    status: ongoing → resolved
    resolved at: — → 2026-12-04T22:09:00Z
    """
    user = current_user()
    actor = user.username if user and user.is_authenticated else "system"
    verb = "deleted" if action == "delete" else "updated"
    lines = [f"{name} was {verb} by {actor}."]

    if action == "update":
        # `data` is the old state; compare it with the saved state
        new = build_snapshot(instance)
        for key, old_value in data.items():
            if key in SKIP_KEYS:
                continue
            new_value = new.get(key)
            if old_value != new_value:
                label = key.replace("_", " ")
                lines.append(f"{label}: {_fmt(old_value)} → {_fmt(new_value)}")

    return "\n".join(lines)


def archive_instance(instance, action, data=None, description=None):
    """Add one history entry. `data` defaults to the instance's current state."""
    archive_type, _, get_name = ARCHIVERS[type(instance)]
    name = get_name(instance)[:255]
    data = build_snapshot(instance) if data is None else data

    return Archive.objects.create(
        type=archive_type,
        foreign_id=instance.pk,
        action=action,
        name=name,
        data=data,
        description=description or build_description(instance, action, name, data),
    )