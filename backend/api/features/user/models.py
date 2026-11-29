from django.db import models
from django.contrib.auth.models import User
from django.utils import timezone
from datetime import timedelta
from ...api_models.admin_models import Toda,TodaStation
from django.db.models import F
from django.db.models.functions import Lower

class Admin(models.Model):
    # TODA admins only; reports that need MDRRMO are marked "Relayed to MDRRMO" by a TODA admin
    department_choices = [
        ('TODA', 'Toda'),
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE)
    department = models.CharField(max_length=100, choices=department_choices, default='TODA')


    def __str__(self):
        return self.user.username
    
class Driver(models.Model):
    STATUS_CHOICES = [
        ('ACTIVE', 'Active'),
        ('BLACKLISTED', 'Blacklisted'),
        ('PENDING', 'Pending approval'),  # [SEC-H6] new sign-ups wait for a TODA admin
    ]

    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="driver_profile")
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='ACTIVE')
    address= models.CharField(max_length=255)
    contact_number = models.CharField(max_length=11, unique=True)
    toda_boundary = models.ForeignKey(Toda, on_delete=models.PROTECT, related_name='toda_drivers', null=True, blank=True)
    toda_station = models.ForeignKey(TodaStation, on_delete=models.PROTECT, related_name='toda_station_drivers', null=True, blank=True)
    profile_picture = models.ImageField(upload_to='driver_profiles/', null=True, blank=True)
    toda_number = models.CharField(max_length=20)
    vehicle_plate = models.CharField(max_length=20, unique=True)
    vehicle_front_picture = models.ImageField(upload_to='vehicle_fronts/', null=True, blank=True)
    vehicle_back_picture = models.ImageField(upload_to='vehicle_backs/', null=True, blank=True)
    verified=models.BooleanField(default=False)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)

    def __str__(self):
        return self.user.username

    class Meta:
        ordering = [
            F("toda_station__name").asc(nulls_last=True),
            Lower("user__first_name"),
            Lower("user__last_name"),
            "id",
        ]

class Passenger(models.Model):
    STATUS_CHOICES = [
            ('ACTIVE', 'Active'),
            ('BLACKLISTED', 'Blacklisted'),
        ]
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name="passenger_profile")
    status = models.CharField(max_length=50, choices=STATUS_CHOICES, default='ACTIVE')
    address = models.CharField(max_length=255)
    profile_picture = models.ImageField(upload_to='passenger_profiles/', null=True, blank=True)
    contact_number = models.CharField(max_length=11, unique=True)
    emergency_contact_name = models.CharField(max_length=100)
    emergency_contact_number = models.CharField(max_length=11)
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    verified=models.BooleanField(default=False)

    def __str__(self):
        return self.user.username

    class Meta:
        ordering = [Lower("user__first_name"), Lower("user__last_name"), "id"]

class Notification(models.Model):
    # The mobile app picks the redirect for a tapped notification by this type
    class Type(models.TextChoices):
        GENERAL = "general", "General"
        BOOKING_ACCEPTED = "booking_accepted", "Booking accepted"
        DRIVER_NEARBY = "driver_nearby", "Driver nearby"
        NEW_MESSAGE = "new_message", "New message"
        # to the driver when the passenger cancels an accepted ride before pickup
        BOOKING_CANCELLED = "booking_cancelled", "Booking cancelled"
        # to the reporter when their report is relayed to MDRRMO, resolved or dismissed
        REPORT_UPDATE = "report_update", "Report update"

    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    type = models.CharField(max_length=30, choices=Type.choices, default=Type.GENERAL)
    # string reference: booking.models imports this module
    booking = models.ForeignKey('api.Booking', on_delete=models.SET_NULL, null=True, blank=True, related_name='notifications')
    # report notifications open this report in Profile -> Reports
    report = models.ForeignKey('api.IncidentReport', on_delete=models.SET_NULL, null=True, blank=True, related_name='notifications')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    read = models.BooleanField(default=False)

    def __str__(self):
        return f"Notification for {self.user.username} - Read: {self.read}"