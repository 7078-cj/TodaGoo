from ..api_models.archives_models import Archive
from ..helpers.current_request import current_user
from ..serializers.archive_serializers import ARCHIVERS, build_snapshot


def build_description(instance, action, name, data):
    """e.g. 'Juan Dela Cruz was updated by admin1. Changed: status.'"""
    user = current_user()
    actor = user.username if user and user.is_authenticated else "system"
    verb = "deleted" if action == "delete" else "updated"
    description = f"{name} was {verb} by {actor}."

    if action == "update":
        # `data` is the old state; compare it with the saved state
        new = build_snapshot(instance)
        changed = [
            key.replace("_", " ")
            for key in data
            if key != "updated_at" and data[key] != new.get(key)
        ]
        if changed:
            description += f" Changed: {', '.join(changed)}."

    return description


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