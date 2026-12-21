from django.db.models.signals import post_save, pre_delete, pre_save

from ..helpers.archive import archive_instance
from ..helpers.current_request import changed_by_admin
from ..serializers.archive_serializers import ARCHIVERS, build_snapshot


def remember_old_state(sender, instance, raw=False, **kwargs):
    instance._archive_old = None
    if raw or not instance.pk or not changed_by_admin():
        return
    old = sender._default_manager.filter(pk=instance.pk).first()
    if old:
        instance._archive_old = build_snapshot(old)


def archive_on_update(sender, instance, created, **kwargs):
    old = getattr(instance, "_archive_old", None)
    if created or old is None:
        return
    if old != build_snapshot(instance):  # skip saves that changed nothing visible
        archive_instance(instance, "update", data=old)


def archive_on_delete(sender, instance, **kwargs):
    if changed_by_admin():
        archive_instance(instance, "delete")


for model in ARCHIVERS:
    name = model.__name__
    pre_save.connect(remember_old_state, sender=model, dispatch_uid=f"archive_pre_save_{name}")
    post_save.connect(archive_on_update, sender=model, dispatch_uid=f"archive_post_save_{name}")
    pre_delete.connect(archive_on_delete, sender=model, dispatch_uid=f"archive_delete_{name}")