from django.utils import timezone
from rest_framework import serializers

from .models import Flight


class FlightSerializer(serializers.ModelSerializer):
    class Meta:
        model = Flight
        fields = [
            "id", "flight_number", "airline", "origin", "destination",
            "departure_time", "arrival_time", "price",
            "total_seats", "available_seats", "status",
        ]
        read_only_fields = ["available_seats"]
        extra_kwargs = {
            "price": {"min_value": 1},
            "total_seats": {"min_value": 1},
        }

    def validate_origin(self, value):
        return value.upper()

    def validate_destination(self, value):
        return value.upper()

    def validate(self, attrs):
        instance = self.instance
        origin = attrs.get("origin", getattr(instance, "origin", None))
        destination = attrs.get("destination", getattr(instance, "destination", None))
        departure = attrs.get("departure_time", getattr(instance, "departure_time", None))
        arrival = attrs.get("arrival_time", getattr(instance, "arrival_time", None))

        if origin == destination:
            raise serializers.ValidationError("Origin and destination must be different.")
        if arrival <= departure:
            raise serializers.ValidationError("Arrival time must be after departure time.")
        return attrs

    def create(self, validated_data):
        validated_data["available_seats"] = validated_data["total_seats"]
        return super().create(validated_data)

    def update(self, instance, validated_data):
        new_total = validated_data.get("total_seats")
        if new_total is not None:
            booked = instance.total_seats - instance.available_seats
            if new_total < booked:
                raise serializers.ValidationError(
                    {"total_seats": f"Cannot be less than seats already booked ({booked})."}
                )
            validated_data["available_seats"] = new_total - booked
        return super().update(instance, validated_data)


class FlightStatusSerializer(serializers.ModelSerializer):
    class Meta:
        model = Flight
        fields = ["status"]


class FlightSearchParamsSerializer(serializers.Serializer):
    origin = serializers.CharField(required=False, max_length=3)
    destination = serializers.CharField(required=False, max_length=3)
    date = serializers.DateField(required=False)
    seats = serializers.IntegerField(required=False, min_value=1, default=1)