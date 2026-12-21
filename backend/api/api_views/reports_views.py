from rest_framework import permissions
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateAPIView
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.response import Response
from ..api_models.booking_models import Booking
from rest_framework.exceptions import PermissionDenied, NotFound, ValidationError
from ..pagination import StandardPagination
from ..utils.reconstruction import reconstruct_nested, collect_indexed_lists
from rest_framework import status
from ..idempotency import IdempotentAPIView

from ..api_models.reports_models import IncidentReport
from ..serializers.reports_serializers import (
    IncidentReportSerializer,
    IncidentReportCreateSerializer,
    IncidentReportStatusUpdateSerializer,
)

from ..utils.filtering import apply_date_range_filter
from django.utils.dateparse import parse_date
from rest_framework.generics import ListAPIView
from ..utils.summary_serializer import ReportSummarySerializer
from django.shortcuts import get_object_or_404
from ..utils.security import User
from django.db.models import Q


from datetime import timedelta
from django.utils import timezone

INCIDENT_REPORT_WINDOW = timedelta(days=3)


from ..utils.roles import is_toda_admin

is_toda_admin_user = is_toda_admin


def get_booking_or_404(booking_id, user):
    try:
        booking = Booking.objects.select_related(
            "driver__user", "passenger__user"
        ).get(id=booking_id)
    except Booking.DoesNotExist:
        raise NotFound({"detail": "Booking not found."})

    is_toda_admin = is_toda_admin_user(user)
    is_assigned_driver = bool(booking.driver and booking.driver.user == user)
    is_passenger = bool(booking.passenger and booking.passenger.user == user)

    if not (is_toda_admin or is_assigned_driver or is_passenger):
        raise PermissionDenied(
            {"detail": "You do not have permission to report an incident for this booking."}
        )

    if not is_toda_admin:
        if timezone.now() - booking.created_at > INCIDENT_REPORT_WINDOW:
            raise ValidationError(
                {"detail": "Incidents can only be reported within 3 days of the booking."}
            )

    return booking


class IncidentReportListCreateView(IdempotentAPIView, ListCreateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]
    pagination_class = StandardPagination

    def get_queryset(self):
        qs = (
            IncidentReport.objects.select_related(
                "booking",
                "booking__driver",
                "booking__driver__toda_boundary",
                "booking__driver__toda_station",
                "reported_by",
            )
            .prefetch_related("evidence")
        )
        user = self.request.user

        # TODA admins see every report; everyone else only the ones they filed
        if not is_toda_admin_user(user):
            qs = qs.filter(reported_by=user)

        qs = self.apply_filters(qs, admin_qualified=is_toda_admin_user(user))
        return qs

    def apply_filters(self, qs, admin_qualified):
        params = self.request.query_params

        search = params.get("search", "").strip()
        if search:
            report_id = search.removeprefix("#")
            # length limit keeps the number within the database's integer range
            if not report_id.isdecimal() or len(report_id) > 18:
                raise ValidationError({"search": "Enter a valid report ID."})
            qs = qs.filter(id=int(report_id))

        toda_boundary_id = params.get("toda_boundary")
        if toda_boundary_id:
            if not admin_qualified:
                raise ValidationError({"toda_boundary": "Only TODA admins may filter by boundary."})
            qs = qs.filter(booking__driver__toda_boundary_id=toda_boundary_id)

        toda_station_id = params.get("toda_station")
        if toda_station_id:
            if not admin_qualified:
                raise ValidationError({"toda_station": "Only TODA admins may filter by station."})
            qs = qs.filter(booking__driver__toda_station_id=toda_station_id)

        status_param = params.get("status")
        if status_param:
            valid_statuses = dict(IncidentReport.STATUS_CHOICES)
            if status_param not in valid_statuses:
                raise ValidationError({"status": f"Must be one of {list(valid_statuses)}."})
            qs = qs.filter(status=status_param)

        incident_type = params.get("incident_types")
        if incident_type:
            valid_types = dict(IncidentReport.INCIDENT_TYPES)
            if incident_type not in valid_types:
                raise ValidationError({"incident_types": f"Must be one of {list(valid_types)}."})
            qs = qs.filter(incident_types=incident_type)

        severity = params.get("severity")
        if severity:
            valid_severities = dict(IncidentReport.SEVERITY_CHOICES)
            if severity not in valid_severities:
                raise ValidationError({"severity": f"Must be one of {list(valid_severities)}."})
            qs = qs.filter(severity=severity)

        verdict = params.get("verdict")
        if verdict:
            valid_verdicts = dict(IncidentReport.VERDICT_CHOICES)
            if verdict not in valid_verdicts:
                raise ValidationError({"verdict": f"Must be one of {list(valid_verdicts)}."})
            qs = qs.filter(verdict=verdict)

        # Single-day filter (YYYY-MM-DD), matched against created_at in the
        # project's TIME_ZONE. Range filtering still goes through
        # apply_date_range_filter below.
        date_param = params.get("date")
        if date_param:
            parsed = parse_date(date_param)
            if parsed is None:
                raise ValidationError({"date": "Use the format YYYY-MM-DD."})
            qs = qs.filter(created_at__date=parsed)

        return apply_date_range_filter(qs, params)

    def get_serializer_class(self):
        if self.request.method == "POST":
            return IncidentReportCreateSerializer
        return IncidentReportSerializer

    def create(self, request, *args, **kwargs):
        # multipart lists arrive as evidence_files[0], tags[0], ... (see collect_indexed_lists)
        data = collect_indexed_lists(reconstruct_nested(request.data, "location."))

        serializer = self.get_serializer(data=data)
        serializer.is_valid(raise_exception=True)

        self.perform_create(serializer)
        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    def perform_create(self, serializer):
        booking_id = self.request.data.get("booking_id")

        booking = get_booking_or_404(booking_id, self.request.user)
        serializer.save(booking=booking)


class IncidentReportRetrieveUpdateView(IdempotentAPIView, RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    queryset = (
        IncidentReport.objects.select_related("booking", "reported_by")
        .prefetch_related("evidence")
    )

    # resolution: the admin's note shown to the reporter in the app's report details
    ALLOWED_UPDATE_FIELDS = {"status", "resolution", "severity", "verdict"}

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return IncidentReportStatusUpdateSerializer
        return IncidentReportSerializer

    def get_queryset(self):
        qs = super().get_queryset()
        user = self.request.user

        if not is_toda_admin_user(user):
            qs = qs.filter(reported_by=user)

        return qs

    def _can_update(self, user, instance):
        """Only TODA admins change a report's status (incl. relaying it to MDRRMO)."""
        return is_toda_admin_user(user)

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()

        if not self._can_update(request.user, instance):
            return Response(
                {"detail": "You do not have permission to update this report."},
                status=status.HTTP_403_FORBIDDEN,
            )

        data = request.data
        unauthorized_fields = set(data.keys()) - self.ALLOWED_UPDATE_FIELDS

        if unauthorized_fields:
            return Response(
                {
                    "detail": "Admins can only update the report's status.",
                    "unauthorized_fields": list(unauthorized_fields),
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = self.get_serializer(
            instance,
            data=data,
            partial=partial,
        )
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        return Response(serializer.data)

    def perform_update(self, serializer):
        user = self.request.user
        instance = serializer.instance
        if not self._can_update(user, instance):
            raise PermissionDenied({"detail": "You do not have permission to update this report."})
        serializer.save()

from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.functional import cached_property


class UserReportsView(ListAPIView):
    serializer_class = ReportSummarySerializer
    permission_classes = [permissions.IsAuthenticated]
    pagination_class = StandardPagination

    @cached_property
    def target_user(self):
        pk = self.kwargs['pk']
        request_user = self.request.user

        # Authorization
        if request_user.pk != int(pk) and not is_toda_admin(request_user):
            raise PermissionDenied(
                "You do not have permission to view this user's reports."
            )

        return get_object_or_404(
            User.objects.select_related('driver_profile', 'passenger_profile'),
            pk=pk,
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context['user'] = self.target_user
        return context

    def get_queryset(self):
        user = self.target_user
        driver = getattr(user, 'driver_profile', None)
        passenger = getattr(user, 'passenger_profile', None)

        if not driver and not passenger:
            raise ValidationError(
                {"detail": "User does not have a driver or passenger profile."}
            )

        filters = Q(reported_by=user)

        if driver:
            filters |= Q(booking__driver=driver)

        if passenger:
            filters |= Q(booking__passenger=passenger)

        return (
            IncidentReport.objects
            .filter(filters)
            .select_related('booking')
            .only(
                'id', 'booking', 'reported_by', 'incident_types',
                'severity', 'status', 'verdict', 'created_at',
                'booking__driver', 'booking__passenger',
            )
            .order_by('-created_at', '-id')
        )