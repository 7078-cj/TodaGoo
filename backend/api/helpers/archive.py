from ..api_models.archives_models import Archive
from ..serializers.archive_serializers import ARCHIVERS, build_snapshot


def archive_instance(instance, description=""):
    """Create or refresh the archive entry for a supported model instance."""
    archive_type, _, get_name = ARCHIVERS[type(instance)]

    archive, _ = Archive.objects.update_or_create(
        type=archive_type,
        foreign_id=instance.pk,
        defaults={
            "name": get_name(instance)[:255],
            "description": description,
            "data": build_snapshot(instance),
        },
    )
    return archive