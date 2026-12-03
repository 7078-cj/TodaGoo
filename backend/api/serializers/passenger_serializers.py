from rest_framework import serializers
from django.contrib.auth.models import User
from ..api_models.user_models import Passenger
from .user_serializers import UserSerializer
from ..utils.validation import PassengerValidationMixin
from ..utils.uploads import validate_file_size


class PassengerProfileSerializer(PassengerValidationMixin, serializers.ModelSerializer):
    class Meta:
        model = Passenger
        fields = (
            'address',
            'profile_picture',
            'contact_number',
            'emergency_contact_name',
            'emergency_contact_number',
            'status',
            'rating',
        )
        # rating is computed from Rate rows (booking signals); the profile screen only shows it
        read_only_fields = ('status', 'rating')
        # [SEC-H9] size limit on the uploaded image
        extra_kwargs = {'profile_picture': {'validators': [validate_file_size]}}


class PassengerSerializer(serializers.ModelSerializer):
    passenger_profile = PassengerProfileSerializer()
    reports_count = serializers.IntegerField(read_only=True)
    passenger_fault_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = (
            'id',
            'username',
            'first_name',
            'last_name',
            'password',
            'passenger_profile',
            'reports_count',
            'passenger_fault_count',
        )
        extra_kwargs = {'password': {'write_only': True}}
        

    def create(self, validated_data):
        passenger_data = validated_data.pop('passenger_profile')
        
        if not passenger_data:
            raise serializers.ValidationError("passenger_profile is required")

        if passenger_data['emergency_contact_name'] == validated_data['first_name'] or passenger_data['emergency_contact_name'] == validated_data['username']:
            raise serializers.ValidationError("you should not be the emergency contact name")
        

        user_serializer = UserSerializer(data=validated_data)
        user_serializer.is_valid(raise_exception=True)
        user = user_serializer.save()

        passenger_serializer = PassengerProfileSerializer(data=passenger_data)
        passenger_serializer.is_valid(raise_exception=True)
        passenger_serializer.save(user=user)

        return user

    def update(self, instance, validated_data):
        passenger_data = validated_data.pop('passenger_profile', None)

        user_serializer = UserSerializer(instance, data=validated_data, partial=True)
        user_serializer.is_valid(raise_exception=True)
        user = user_serializer.save()

        if passenger_data:
            passenger = instance.passenger_profile
            passenger_serializer = PassengerProfileSerializer(
                passenger, data=passenger_data, partial=True
            )
            passenger_serializer.is_valid(raise_exception=True)
            passenger_serializer.save()

        return user

class PassengerReadSerializer(serializers.ModelSerializer):
    id = serializers.IntegerField(source='user.id', read_only=True)
    username = serializers.CharField(source='user.username', read_only=True)
    first_name = serializers.CharField(source='user.first_name', read_only=True)
    last_name = serializers.CharField(source='user.last_name', read_only=True)

    class Meta:
        model = Passenger
        fields = (
            'id',
            'username',
            'first_name',
            'last_name',
            'address',
            'profile_picture',
            'contact_number',
            'rating'
        )

class PassengerStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Passenger
        fields = ["status"]