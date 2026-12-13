from rest_framework import serializers

from flights.models import Flight
from flights.serializers import FlightSerializer

from .models import Booking


class BookingCreateSerializer(serializers.Serializer):
    flight = serializers.PrimaryKeyRelatedField(queryset=Flight.objects.all())
    seats = serializers.IntegerField(min_value=1, max_value=9)


class BookingSerializer(serializers.ModelSerializer):
    flight = FlightSerializer(read_only=True)

    class Meta:
        model = Booking
        fields = [
            "id", "booking_reference", "flight", "seats_booked",
            "total_amount", "payment_status", "status", "created_at",
        ]
        
class AdminBookingSerializer(BookingSerializer):
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_name = serializers.SerializerMethodField()

    class Meta(BookingSerializer.Meta):
        fields = BookingSerializer.Meta.fields + ["user_email", "user_name"]

    def get_user_name(self, obj):
        return obj.user.get_full_name()