from django.contrib.contenttypes.fields import GenericForeignKey
from django.contrib.contenttypes.models import ContentType
from django.db import models


class Archive(models.Model):

    ARCHIVE_TYPE_CHOICES = [
        ("driver", "Driver"),
        ("passenger", "Passenger"),
        ("booking", "Booking"),
        ("incident_report", "Incident Report"),
        ("boundaries", "Boundaries"),
        ("toda_station", "TODA Station"),
        ("booking_settings", "Booking Settings"),
    ]

    # archive type -> model name in the "api" app
    TYPE_MODELS = {
        "driver": "driver",
        "passenger": "passenger",
        "booking": "booking",
        "incident_report": "incidentreport",
        "boundaries": "toda",
        "toda_station": "todastation",
        "booking_settings": "bookingsettings",
    }
    ACTION_CHOICES = [("update", "Updated"), ("delete", "Deleted")]

    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    type = models.CharField(max_length=20, choices=ARCHIVE_TYPE_CHOICES)

    content_type = models.ForeignKey(
        ContentType, on_delete=models.PROTECT, null=True, editable=False
    )
    foreign_id = models.PositiveIntegerField()
    target = GenericForeignKey("content_type", "foreign_id")
    data = models.JSONField(default=dict, blank=True)


    action = models.CharField(max_length=10, choices=ACTION_CHOICES, default="delete")

    class Meta:
        indexes = [models.Index(fields=["content_type", "foreign_id"])]

    def save(self, *args, **kwargs):
        # keep content_type in step with type
        self.content_type = ContentType.objects.get_by_natural_key(
            "api", self.TYPE_MODELS[self.type]
        )
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name