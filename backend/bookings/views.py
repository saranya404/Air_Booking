import secrets
import string

from django.db import transaction
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.response import Response

from flights.models import Flight

from .models import Booking
from .payment import simulate_payment
from .serializers import BookingCreateSerializer, BookingSerializer


def generate_booking_reference():
    alphabet = string.ascii_uppercase + string.digits
    while True:
        reference = "AB" + "".join(secrets.choice(alphabet) for _ in range(8))
        if not Booking.objects.filter(booking_reference=reference).exists():
            return reference

class BookingListCreateView(generics.ListCreateAPIView):
    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related("flight")

    def get_serializer_class(self):
        if self.request.method == "POST":
            return BookingCreateSerializer
        return BookingSerializer

    def create(self, request, *args, **kwargs):
        serializer = BookingCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        flight_id = serializer.validated_data["flight"].id
        seats = serializer.validated_data["seats"]

        with transaction.atomic():
            # Lock this flight row so two requests can't take the same last seat
            flight = Flight.objects.select_for_update().get(pk=flight_id)#select_for_update lock entire db until trasaction compleate

            if flight.status == Flight.Status.CANCELLED or flight.departure_time <= timezone.now():
                return Response(
                    {"detail": "This flight is not available for booking."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if flight.available_seats < seats:
                return Response(
                    {"detail": f"Only {flight.available_seats} seat(s) left on this flight."},
                    status=status.HTTP_409_CONFLICT,
                )

            total_amount = flight.price * seats
            if not simulate_payment(total_amount):
                return Response(
                    {"detail": "Payment failed. No seats were reserved."},
                    status=status.HTTP_402_PAYMENT_REQUIRED,
                )

            flight.available_seats -= seats
            flight.save(update_fields=["available_seats"])

            booking = Booking.objects.create(
                booking_reference=generate_booking_reference(),
                user=request.user,
                flight=flight,
                seats_booked=seats,
                total_amount=total_amount,
                payment_status=Booking.PaymentStatus.PAID,
                status=Booking.Status.CONFIRMED,
            )

        return Response(BookingSerializer(booking).data, status=status.HTTP_201_CREATED)


class BookingDetailView(generics.RetrieveAPIView):
    serializer_class = BookingSerializer

    def get_queryset(self):
        return Booking.objects.filter(user=self.request.user).select_related("flight")