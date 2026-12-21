from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from django.core.cache import cache
from django.db import transaction
from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver

from ..api_models.reports_models import IncidentReport
from ..helpers.report_counts import COUNTED_STATUSES
from ..serializers.reports_serializers import IncidentReportSerializer

BLACKLIST_THRESHOLD = 3


def blacklist_driver_or_passenger(report):
    """
    Blacklist the at-fault driver or passenger once they reach BLACKLIST_THRESHOLD
    at-fault reports that are resolved or escalated to MDRRMO.
    """
    if report.status not in COUNTED_STATUSES:
        return

    if report.verdict == "driver_fault":
        role = "driver"
    elif report.verdict == "passenger_fault":
        role = "passenger"
    else:
        return

    profile = getattr(report.booking, role)
    if profile is None or profile.status == "BLACKLISTED":
        return

    fault_count = IncidentReport.objects.filter(
        **{f"booking__{role}": profile},
        verdict=report.verdict,
        status__in=COUNTED_STATUSES,
    ).count()

    if fault_count >= BLACKLIST_THRESHOLD:
        profile.status = "BLACKLISTED"
        profile.save(update_fields=["status"])
        cache.delete(f"{role}_profile:{profile.user_id}")


@receiver(pre_save, sender=IncidentReport)
def remember_previous_outcome(sender, instance, **kwargs):
    # status and verdict as they were before this save (None for a new report)
    instance._previous_outcome = (
        IncidentReport.objects.filter(pk=instance.pk)
        .values_list("status", "verdict")
        .first()
    )


@receiver(post_save, sender=IncidentReport)
def broadcast_incident_report(sender, instance, created, **kwargs):
    outcome_changed = instance._previous_outcome != (instance.status, instance.verdict)

    def _send():
        if outcome_changed:
            blacklist_driver_or_passenger(instance)

        channel_layer = get_channel_layer()
        if channel_layer is None:
            return

        payload = {
            "type": "incident_report_update",
            "action": "created" if created else "updated",
            "report": IncidentReportSerializer(instance).data,
        }
        async_to_sync(channel_layer.group_send)("admin_TODA", payload)

    transaction.on_commit(_send)