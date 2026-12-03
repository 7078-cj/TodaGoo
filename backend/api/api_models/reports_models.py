from django.db import models
from django.contrib.auth.models import User
from .booking_models import Booking
from django.contrib.gis.db import models as geomodels

# Optional tags the reporter can add in the app ("Tags" on the report form)
REPORT_TAGS = [
    ("unsafe", "Unsafe"),
    ("disrespectful", "Disrespectful"),
    ("threatening", "Threatening"),
]


class IncidentReport(models.Model):
    INCIDENT_TYPES = [
        ("accident", "Accident"),
        ("overcharging", "Overcharging"),
        ("reckless_driving", "Reckless Driving"),
        ("harassment", "Harassment"),
        ("lost_item", "Lost Item"),
        ("others", "Others"),
    ]

    INJURED_CHOICES = [
        ("passenger", "Me (Passenger)"),
        ("driver", "Driver"),
        ("others", "Others"),
        ("none", "None"),
    ]

    SEVERITY_CHOICES = [
        ("minor", "Minor"),
        ("moderate", "Moderate"),
        ("severe", "Severe"),
    ]

        # relayed_to_mdrrmo: escalated to MDRRMO; not counted as closed (no resolved_at)
    RELAYED_TO_MDRRMO = "relayed_to_mdrrmo"
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("ongoing", "Ongoing"),
        ("under_review", "Under Review"),
        ("resolved", "Resolved"),
        (RELAYED_TO_MDRRMO, "Escalated to MDRRMO"),
        ("dismissed", "Dismissed"),
    ]

    VERDICT_CHOICES = [
        ("driver_fault", "Driver at fault"),
        ("passenger_fault", "Passenger at fault"),
        ("no_fault", "No one at fault"),
        ("undetermined", "Undetermined"),
    ]

    booking = models.ForeignKey(Booking, on_delete=models.PROTECT, related_name="incident_reports")
    reported_by = models.ForeignKey(User, on_delete=models.SET_NULL, null=True)
    location = geomodels.PointField(geography=True)
    incident_types = models.CharField(max_length=20, choices=INCIDENT_TYPES, default="none")
    injured_party = models.CharField(max_length=20, choices=INJURED_CHOICES, default="none")
    details = models.TextField(blank=True)
    # list of REPORT_TAGS keys, e.g. ["unsafe", "threatening"]
    tags = models.JSONField(default=list, blank=True)

    # how serious the incident is; existing reports default to "minor"
    severity = models.CharField(
        max_length=10,
        choices=SEVERITY_CHOICES,
        default="minor",
        db_index=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="pending",
    )
    # set by the admin when closing the report; shown to the reporter in the app
    resolution = models.TextField(blank=True, default="")
    # when the report was resolved / dismissed (cleared if it's reopened); set by the status update
    resolved_at = models.DateTimeField(null=True, blank=True)
    verdict = models.CharField(
        max_length=20,
        choices=VERDICT_CHOICES,
        default="undetermined",
    )

    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Incident #{self.id} — booking {self.booking_id}"


def incident_evidence_path(instance, filename):
    # [SEC-H9] store under a random name instead of the uploader's filename
    from ..utils.uploads import random_filename
    return f"incident_evidence/{instance.report_id}/{random_filename(filename)}"


class IncidentEvidence(models.Model):
    report = models.ForeignKey(IncidentReport, on_delete=models.CASCADE, related_name="evidence")
    file = models.ImageField(upload_to=incident_evidence_path)
    uploaded_at = models.DateTimeField(auto_now_add=True)