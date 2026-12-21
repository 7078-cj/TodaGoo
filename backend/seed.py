import django
import os
from datetime import time

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "backend.settings")
django.setup()

from django.contrib.auth.models import User
from django.contrib.gis.geos import Polygon
from api.api_models.user_models import Admin
from api.api_models.admin_models import BookingSettings, Toda


def create_admin(username, password, department):
    user, created = User.objects.get_or_create(username=username)

    if created:
        user.set_password(password)
        user.save()
        print(f"User created: {username}")
    else:
        print(f"User already exists: {username}")

    admin_obj, admin_created = Admin.objects.get_or_create(user=user)

    if admin_created:
        admin_obj.department = department
        admin_obj.save()
        print(f"Admin profile created: {department}")
    else:
        print(f"Admin profile already exists: {department}")


def seed_booking_settings():
    # BookingSettings is a single-row table, so only create if none exists
    settings_obj, created = BookingSettings.objects.get_or_create(
        pk=1,
        defaults={
            "night_fare_multiplier": 1.5,
            "night_fare_start_time": time(22, 0),
            "night_fare_multiplier_end_time": time(5, 0),
            "is_night_fare_enabled": False,
        },
    )

    if created:
        print("Booking settings created with default values.")
    else:
        print("Booking settings already exist.")


def seed_sampaloc():
    # Points are (longitude, latitude). The ring must be closed (first point repeated).
    # NOTE: this is an approximate box around Sampaloc, Apalit, not the official
    # boundary. Replace it with the real polygon (or redraw it in the admin map).
    area = Polygon(
        (
            (120.750, 14.950),
            (120.770, 14.950),
            (120.770, 14.975),
            (120.750, 14.975),
            (120.750, 14.950),
        ),
        srid=4326,
    )

    # prefix is unique, so use it as the lookup key
    toda, created = Toda.objects.get_or_create(
        prefix="03",
        defaults={
            "name": "Sampaloc",
            "area": area,
            "base_fare": 25,
            "color": "#16A34A",
        },
    )

    if created:
        print("Toda created: Sampaloc (prefix 03, base fare 25).")
    else:
        print(f"Toda with prefix 03 already exists: {toda.name}")


# Create TODA admin (the only admin department; MDRRMO gets reports through "Relayed to MDRRMO")
create_admin("todaAdmin", "toda12345", "TODA")

# Seed booking settings
seed_booking_settings()

# Seed the Sampaloc boundary
seed_sampaloc()

print("Seeding complete.")