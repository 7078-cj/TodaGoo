from rest_framework import serializers


class BookingSummarySerializer(serializers.Serializer):
    """Compact booking row for the admin profile modal."""
    id = serializers.IntegerField()
    status = serializers.CharField()
    type = serializers.CharField()
    price = serializers.IntegerField()
    start_address = serializers.CharField()
    end_address = serializers.CharField()
    passenger = serializers.SerializerMethodField()
    created_at = serializers.DateTimeField()

    def get_passenger(self, obj):
        if not obj.passenger:
            return None

        user = obj.passenger.user
        return user.get_full_name() or user.username


class ReportSummarySerializer(serializers.Serializer):
    """Compact incident report row for the admin profile modal."""

    id = serializers.IntegerField()
    booking_id = serializers.IntegerField()
    incident_types = serializers.CharField()
    severity = serializers.CharField()
    status = serializers.CharField()
    verdict = serializers.CharField()
    created_at = serializers.DateTimeField()
    involved_as = serializers.SerializerMethodField()

    def get_involved_as(self, obj):
        user = self.context.get('user')

        if not user:
            return []

        roles = []
        booking = obj.booking

        driver = getattr(user, 'driver_profile', None)
        if driver and booking.driver_id == driver.id:
            roles.append('driver')

        passenger = getattr(user, 'passenger_profile', None)
        if passenger and booking.passenger_id == passenger.id:
            roles.append('passenger')

        if obj.reported_by_id == user.id:
            roles.append('reporter')

        return roles