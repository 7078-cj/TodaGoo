from ..api_models.archives_models import Archive
from ..serializers.archive_serializers import ARCHIVERS, build_snapshot


def archive_instance(instance, action, data=None):
    """Add one history entry. `data` defaults to the instance's current state."""
    archive_type, _, get_name = ARCHIVERS[type(instance)]

    return Archive.objects.create(
        type=archive_type,
        foreign_id=instance.pk,
        action=action,
        name=get_name(instance)[:255],
        data=build_snapshot(instance) if data is None else data,
    )