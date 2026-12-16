from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
import re


class UserValidationMixin:
    """
    Reusable validation for serializers that include
    'username', 'first_name', 'last_name', 'email', and/or 'password'
    fields on the User model.
    """

    NAME_MIN_LENGTH = 2
    NAME_MAX_LENGTH = 50

    def validate_username(self, value):
        qs = User.objects.filter(username__iexact=value)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def _validate_name_length(self, value, label):
        value = value.strip()
        if len(value) < self.NAME_MIN_LENGTH:
            raise serializers.ValidationError(
                f"{label} must be at least {self.NAME_MIN_LENGTH} characters long."
            )
        if len(value) > self.NAME_MAX_LENGTH:
            raise serializers.ValidationError(
                f"{label} must not exceed {self.NAME_MAX_LENGTH} characters."
            )
        return value

    def validate_first_name(self, value):
        return self._validate_name_length(value, "First name")

    def validate_last_name(self, value):
        return self._validate_name_length(value, "Last name")

class PassengerValidationMixin:

    def validate(self, attrs):
        contact_number = attrs.get("contact_number")
        emergency_contact_number = attrs.get("emergency_contact_number")

        if emergency_contact_number:
            if len(emergency_contact_number) != 11:
                raise serializers.ValidationError({
                    "emergency_contact_number": "Emergency contact number must be exactly 11 digits."
                })

            if contact_number and emergency_contact_number == contact_number:
                raise serializers.ValidationError({
                    "emergency_contact_number": "Emergency contact number must not be the same as the contact number."
                })

        return attrs

    def validate_address(self, value):
        if not value or len(value.strip()) < 5:
            raise serializers.ValidationError("Address must be at least 5 characters long.")
        return value

    def validate_contact_number(self, value):
        if len(value) != 11:
            raise serializers.ValidationError("Contact number must be exactly 11 digits.")
        return value
    


class DriverValidationMixin:

    def validate_address(self, value):
        if not value or len(value.strip()) < 5:
            raise serializers.ValidationError(
                "Address must be at least 5 characters long."
            )
        return value

    def validate_contact_number(self, value):
        value = str(value)

        if not value.isdigit():
            raise serializers.ValidationError(
                "Contact number must contain only digits."
            )

        if len(value) != 11:
            raise serializers.ValidationError(
                "Contact number must be exactly 11 digits."
            )

        return value

    def validate_toda_number(self, value):
        """
        Format: 01-DDD to 11-DDD
        Examples:
        01-123
        10-400
        11-999
        """

        pattern = r'^(0[1-9]|1[01])-\d{3}$'

        if not re.fullmatch(pattern, value):
            raise serializers.ValidationError(
                "Format must be 01-XXX to 11-XXX (e.g., 01-123 or 10-400)"
            )

        return value

    def validate_vehicle_plate(self, value):
        """
        Basic PH plate validation (flexible).
        Accepts formats like:
        ABC1234, ABC-1234, XYZ 5678
        """
        pattern = r'^[A-Z]{2,3}[-\s]?\d{3,4}$'

        if not re.match(pattern, value.upper()):
            raise serializers.ValidationError(
                "Invalid vehicle plate format (e.g., ABC1234 or ABC-1234)."
            )

        return value.upper()




# Philippine mobile numbers are stored the way sign-up saves them: 11 digits, "09XXXXXXXXX"
# (Passenger / Driver contact_number). Accepts what people type: "0912 345 6789",
# "+63 912-345-6789", "639123456789", "9123456789".
def normalize_ph_mobile(value):
    """The number as "09XXXXXXXXX", or None when it isn't a Philippine mobile number."""
    digits = re.sub(r"\D", "", str(value or ""))
    if digits.startswith("63") and len(digits) == 12:
        digits = "0" + digits[2:]
    elif digits.startswith("9") and len(digits) == 10:
        digits = "0" + digits
    return digits if re.fullmatch(r"09\d{9}", digits) else None

class TodaValidationMixin:

    def validate_toda_number(self, value):
        """
        Format: 01-DDD to 11-DDD
        Examples: 01-123, 10-400, 11-999
        """
        pattern = r'^(0[1-9]|1[01])-\d{3}$'

        if not re.fullmatch(pattern, value):
            raise serializers.ValidationError(
                "Format must be 01-XXX to 11-XXX (e.g., 01-123 or 10-400)"
            )

        return value

    def validate_vehicle_plate(self, value):
        """
        Basic PH plate validation (flexible).
        Accepts: ABC1234, ABC-1234, XYZ 5678
        """
        pattern = r'^[A-Z]{2,3}[-\s]?\d{3,4}$'

        if not re.fullmatch(pattern, value.upper()):
            raise serializers.ValidationError(
                "Invalid vehicle plate format (e.g., ABC1234 or ABC-1234)."
            )

        return value.upper()

