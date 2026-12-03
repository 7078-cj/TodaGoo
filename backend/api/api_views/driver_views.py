from django.core.cache import cache
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from django.contrib.auth.models import User

from ..permissions.admin_permission import IsAdminProfile
from ..serializers.driver_serializers import DriverSerializer, DriverStatusSerializer
from ..permissions.driver_permissions import IsDriverOwnerOrAdmin
from rest_framework.permissions import IsAuthenticated, AllowAny
from ..utils.reconstruction import reconstruct_nested
from rest_framework.response import Response
from ..pagination import StandardPagination
from ..utils.ProfileUpdateMixIn import ProfileUpdateMixin
from ..utils.filtering import apply_user_search_filter, apply_rating_filter
from rest_framework.exceptions import ValidationError
from ..utils.otp import (
    _verify_otp,
    _resend_otp,
    ROLE_DRIVER,
)
from ..api_models.user_models import Driver
from rest_framework.decorators import api_view, permission_classes
from rest_framework import status
from datetime import timedelta
from django.db.models import Count, Sum
from django.utils import timezone
from ..api_models.booking_models import Booking
from ..utils.distance import PH_TZ
from django.db.models import Count, Sum, Exists, F, IntegerField, OuterRef, Subquery
from django.db.models.functions import Coalesce
from ..api_models.reports_models import IncidentReport

COUNTED_STATUSES = ["resolved", IncidentReport.RELAYED_TO_MDRRMO]

reports_against_driver = IncidentReport.objects.filter(
    booking__driver__user=OuterRef("pk"),
    reported_by=F("booking__passenger__user"),
    status__in=COUNTED_STATUSES
)


def _count_reports(reports):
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

class DriverListCreateView(ListCreateAPIView):
    queryset = (
        User.objects.filter(driver_profile__isnull=False)
        .select_related(
            "driver_profile",
            "driver_profile__toda_boundary",
            "driver_profile__toda_station"
        )
        .annotate(
            reports_count=_count_reports(reports_against_driver),
            driver_fault_count=_count_reports(
                IncidentReport.objects.filter(
                    booking__driver__user=OuterRef("pk"),
                    verdict="driver_fault",
                    status__in=COUNTED_STATUSES,
                )
            ),
        )
        .order_by("id")
    )
    serializer_class = DriverSerializer
    pagination_class = StandardPagination

    def get_permissions(self):
        if self.request.method == "POST":
            return [AllowAny()]
        return [IsAdminProfile(), IsAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
    
        toda_boundary_id = self.request.query_params.get("toda_boundary")
        if toda_boundary_id:
            qs = qs.filter(driver_profile__toda_boundary_id=toda_boundary_id)

        toda_station_id = self.request.query_params.get("toda_station")
        if toda_station_id:
            qs = qs.filter(driver_profile__toda_station_id=toda_station_id)

        search = self.request.query_params.get("search")
        qs = apply_user_search_filter(qs, search)

        blacklisted = self.request.query_params.get("blacklisted")
        if blacklisted and blacklisted.lower() == "true":
            qs = qs.filter(driver_profile__status="BLACKLISTED")

        fault_count = self.request.query_params.get("fault_count")
        if fault_count:
            lookups = {
                "1": {"driver_fault_count": 1},
                "2": {"driver_fault_count": 2},
                "3": {"driver_fault_count__gte": 3},
            }
            if fault_count not in lookups:
                raise ValidationError({"fault_count": "Must be 1, 2 or 3."})
            qs = qs.filter(**lookups[fault_count])

        return apply_rating_filter(qs, self.request.query_params, "driver_profile__rating")

    def create(self, request, *args, **kwargs):
        data = reconstruct_nested(request.data, prefix="driver_profile.")
        serializer = self.get_serializer(data=data)

        if not serializer.is_valid():
            return Response(serializer.errors, status=400)

        self.perform_create(serializer)

        cache.delete(f"driver_profile:{serializer.instance.id}")

        return Response(serializer.data, status=201)


class DriverRetrieveUpdateDestroyView(ProfileUpdateMixin, RetrieveUpdateDestroyAPIView):
    queryset = (
        User.objects
        .filter(driver_profile__isnull=False)
        .select_related(
            "driver_profile",
            "driver_profile__toda_boundary",
            "driver_profile__toda_station",
        )
    )
    serializer_class = DriverSerializer
    admin_serializer_class = DriverStatusSerializer
    lookup_field = "pk"
    permission_classes = [IsDriverOwnerOrAdmin, IsAuthenticated]
    profile_prefix = "driver_profile."
    cache_prefix = "driver_profile"

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_profile(request):
    """GET -> returns the authenticated driver's own profile."""
    try:
        user = (
            User.objects
            .select_related(
                "driver_profile",
                "driver_profile__toda_boundary",
                "driver_profile__toda_station",
            )
            .get(pk=request.user.pk, driver_profile__isnull=False)
        )
    except User.DoesNotExist:
        return Response(
            {"detail": "Driver profile not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = DriverSerializer(user, context={"request": request})
    return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_driver_otp(request):
    """POST {"otp": "123456"} -> sets Driver.verified = True when it matches."""
    return _verify_otp(request, Driver, ROLE_DRIVER)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def resend_driver_otp(request):
    """POST (no body) -> replaces the driver's OTP and sends it again."""
    return _resend_otp(request, Driver, ROLE_DRIVER)


def _completed_since(driver, start):
    """Total fare and number of the driver's completed rides finished at/after `start`."""
    totals = Booking.objects.filter(
        driver=driver,
        status=Booking.Status.COMPLETED,
        updated_at__gte=start,  # updated_at = when the ride was marked completed
    ).aggregate(total=Sum("price"), trips=Count("id"))
    return {"total": totals["total"] or 0, "trips": totals["trips"]}


@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_earnings(request):
    """GET -> the driver's earnings for today, this week (from Monday) and this month, in PH time."""
    driver = getattr(request.user, "driver_profile", None)
    if driver is None:
        return Response({"detail": "Driver profile not found."}, status=status.HTTP_403_FORBIDDEN)

    now = timezone.now().astimezone(PH_TZ)
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)

    return Response(
        {
            "today": _completed_since(driver, today),
            "week": _completed_since(driver, today - timedelta(days=today.weekday())),
            "month": _completed_since(driver, today.replace(day=1)),
        },
        status=status.HTTP_200_OK,
    )

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def check_or_send_verification_otp(request):
    """GET -> checks if the driver is verified; if not, sends an OTP to their contact number."""
    driver = getattr(request.user, "driver_profile", None)
    if driver is None:
        return Response(
            {"detail": "Driver profile not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if driver.verified:
        return Response({"verified": True}, status=status.HTTP_200_OK)

    # If not verified, send an OTP
    _resend_otp(request, Driver, ROLE_DRIVER)
    return Response({"verified": False, "message": "OTP sent to your contact number."}, status=status.HTTP_200_OK)