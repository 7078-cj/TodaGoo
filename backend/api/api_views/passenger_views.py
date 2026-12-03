from django.core.cache import cache
from rest_framework.decorators import api_view, permission_classes
from rest_framework.generics import ListCreateAPIView, RetrieveUpdateDestroyAPIView
from django.contrib.auth.models import User

from ..api_models.reports_models import IncidentReport
from ..serializers.passenger_serializers import PassengerSerializer, PassengerStatusSerializer
from rest_framework.permissions import IsAuthenticated, AllowAny
from ..utils.reconstruction import reconstruct_nested
from rest_framework.response import Response
from ..permissions.passenger_permissions import IsPassengerOwnerOrAdmin
from ..pagination import StandardPagination
from ..utils.ProfileUpdateMixIn import ProfileUpdateMixin
from ..utils.filtering import apply_user_search_filter, apply_rating_filter
from rest_framework.exceptions import ValidationError
from ..permissions.admin_permission import IsAdminProfile
from ..utils.otp import (
    _verify_otp,
    _resend_otp,
    ROLE_PASSENGER,
)
from ..api_models.user_models import Passenger
from rest_framework import status
from django.db.models import Count, Exists, F, IntegerField, OuterRef, Subquery
from django.db.models.functions import Coalesce

COUNTED_STATUSES = ["resolved", IncidentReport.RELAYED_TO_MDRRMO]

reports_against = IncidentReport.objects.filter(
    booking__passenger__user=OuterRef("pk"),
    reported_by=F("booking__driver__user"),
    status__in=COUNTED_STATUSES
)


def count_of(reports):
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

class PassengerListCreateView(ListCreateAPIView):
    queryset = (
        User.objects.filter(passenger_profile__isnull=False)
        .filter(Exists(reports_against.filter(verdict="passenger_fault")))
        .select_related("passenger_profile")
        .annotate(
            reports_count=count_of(reports_against),
            passenger_fault_count=count_of(
                IncidentReport.objects.filter(
                    booking__passenger__user=OuterRef("pk"),
                    verdict="passenger_fault",
                    status__in=COUNTED_STATUSES,
                )
            )
        )
        .order_by("id")
    )
    serializer_class = PassengerSerializer
    pagination_class = StandardPagination

    def get_permissions(self):
        if self.request.method == "POST":
            return [AllowAny()]
        return [IsAdminProfile(), IsAuthenticated()]

    def get_queryset(self):
        qs = super().get_queryset()
        params = self.request.query_params

        qs = apply_user_search_filter(qs, params.get("search"))

        if params.get("blacklisted", "").lower() == "true":
            qs = qs.filter(passenger_profile__status="BLACKLISTED")

        fault_count = params.get("fault_count")
        if fault_count:
            lookups = {
                "1": {"passenger_fault_count": 1},
                "2": {"passenger_fault_count": 2},
                "3": {"passenger_fault_count__gte": 3},
            }
            if fault_count not in lookups:
                raise ValidationError({"fault_count": "Must be 1, 2 or 3."})
            qs = qs.filter(**lookups[fault_count])

        return apply_rating_filter(qs, params, "passenger_profile__rating")

    def create(self, request, *args, **kwargs):
        data = reconstruct_nested(request.data, prefix="passenger_profile.")

        serializer = self.get_serializer(data=data)

        if not serializer.is_valid():
            return Response(serializer.errors, status=400)

        self.perform_create(serializer)

        cache.delete(f"passenger_profile:{serializer.instance.id}")

        return Response(serializer.data, status=201)


class PassengerRetrieveUpdateDestroyView(ProfileUpdateMixin, RetrieveUpdateDestroyAPIView):
    queryset = User.objects.filter(passenger_profile__isnull=False).select_related('passenger_profile')
    serializer_class = PassengerSerializer
    admin_serializer_class = PassengerStatusSerializer
    lookup_field = 'pk'
    permission_classes =  [IsPassengerOwnerOrAdmin, IsAuthenticated]
    profile_prefix = "passenger_profile."
    cache_prefix = "passenger_profile"

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def get_profile(request):
    """GET -> returns the authenticated passenger's own profile."""
    try:
        user = (
            User.objects
            .select_related("passenger_profile")
            .get(pk=request.user.pk, passenger_profile__isnull=False)
        )
    except User.DoesNotExist:
        return Response(
            {"detail": "Passenger profile not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    serializer = PassengerSerializer(user, context={"request": request})
    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(["GET"])
@permission_classes([IsAuthenticated])
def check_or_send_verification_otp(request):
    """GET -> checks if the passenger is verified; if not, sends an OTP to their contact number."""
    passenger = getattr(request.user, "passenger_profile", None)
    if passenger is None:
        return Response(
            {"detail": "Passenger profile not found."},
            status=status.HTTP_404_NOT_FOUND,
        )

    if passenger.verified:
        return Response({"verified": True}, status=status.HTTP_200_OK)

    # If not verified, send an OTP
    _resend_otp(request, Passenger, ROLE_PASSENGER)
    return Response({"verified": False, "message": "OTP sent to your contact number."}, status=status.HTTP_200_OK)

@api_view(["POST"])
@permission_classes([IsAuthenticated])
def verify_passenger_otp(request):
    """POST {"otp": "123456"} -> sets Passenger.verified = True when it matches."""
    return _verify_otp(request, Passenger, ROLE_PASSENGER)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def resend_passenger_otp(request):
    """POST (no body) -> replaces the passenger's OTP and sends it again."""
    return _resend_otp(request, Passenger, ROLE_PASSENGER)
