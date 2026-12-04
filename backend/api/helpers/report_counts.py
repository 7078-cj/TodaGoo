
from django.db.models import OuterRef

from ..api_models.reports_models import IncidentReport
from django.db.models import Count, F, IntegerField, OuterRef, Subquery
from django.db.models.functions import Coalesce

COUNTED_STATUSES = ["resolved", IncidentReport.RELAYED_TO_MDRRMO]

reports_against_passenger = IncidentReport.objects.filter(
    booking__passenger__user=OuterRef("pk"),
    reported_by=F("booking__driver__user"),
    status__in=COUNTED_STATUSES
)


def report_counts_of_passenger(reports):
    return Coalesce(
        Subquery(
            reports.order_by()  # drop Meta ordering so the grouping works
            .values("booking__passenger")
            .annotate(total=Count("id"))
            .values("total"),
            output_field=IntegerField(),
        ),
        0,
    )

reports_against_driver = IncidentReport.objects.filter(
    booking__driver__user=OuterRef("pk"),
    reported_by=F("booking__passenger__user"),
    status__in=COUNTED_STATUSES
)


def report_counts_of_driver(reports):
    return Coalesce(
        Subquery(
            reports.order_by()  # drop Meta ordering so the grouping works
            .values("booking__driver")
            .annotate(total=Count("id"))
            .values("total"),
            output_field=IntegerField(),
        ),
        0,
    )