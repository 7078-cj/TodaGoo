import json

from rest_framework import serializers
from rest_framework.renderers import JSONRenderer

from ..api_models.admin_models import Toda, TodaStation
from ..api_models.archives_models import Archive  # adjust to your filename
from ..api_models.booking_models import Booking
from ..api_models.reports_models import IncidentReport
from ..api_models.user_models import Driver, Passenger
from .admin_serializers import TodaReadSerializer, TodaStationSerializer  # adjust filename
from .booking_serializers import BookingSerializer
from .driver_serializers import DriverReadSerializer
from .passenger_serializers import PassengerReadSerializer
from .reports_serializers import IncidentReportSerializer


class DriverArchiveSerializer(DriverReadSerializer):
    toda_boundary = serializers.CharField(source="toda_boundary.name", read_only=True, default=None)
    toda_station = serializers.CharField(source="toda_station.name", read_only=True, default=None)

    class Meta(DriverReadSerializer.Meta):
        fields = DriverReadSerializer.Meta.fields + (
            "address", "status", "toda_boundary", "toda_station",
        )


class PassengerArchiveSerializer(PassengerReadSerializer):
    class Meta(PassengerReadSerializer.Meta):
        fields = PassengerReadSerializer.Meta.fields + ("status",)


# model -> (archive type, serializer, display name)
ARCHIVERS = {
    Driver: ("driver", DriverArchiveSerializer,
                lambda o: o.user.get_full_name() or o.user.username),
    Passenger: ("passenger", PassengerArchiveSerializer,
                lambda o: o.user.get_full_name() or o.user.username),
    Booking: ("booking", BookingSerializer, lambda o: f"Booking #{o.pk}"),
    IncidentReport: ("incident_report", IncidentReportSerializer, lambda o: f"Incident #{o.pk}"),
    Toda: ("boundaries", TodaReadSerializer, lambda o: o.name),
    TodaStation: ("toda_station", TodaStationSerializer, lambda o: o.name),
}


def build_snapshot(instance):
    serializer_class = ARCHIVERS[type(instance)][1]
    # render then load, so the result is plain JSON
    return json.loads(JSONRenderer().render(serializer_class(instance).data))


class ArchiveSerializer(serializers.ModelSerializer):
    data = serializers.SerializerMethodField()

    class Meta:
        model = Archive
        fields = ["id", "name", "description", "type", "foreign_id", "data", "created_at", "updated_at"]
        read_only_fields = fields

    def get_data(self, obj):
        if obj.data:
            return obj.data
        # rows without a snapshot: read the live record, if it still exists
        return build_snapshot(obj.target) if obj.target else None