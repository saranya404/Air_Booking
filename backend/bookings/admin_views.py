from decimal import Decimal

from django.contrib.auth import get_user_model
from django.db.models import Count, Q, Sum
from django.utils import timezone
from rest_framework import generics
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from flights.models import Flight

from .models import Booking
from .serializers import AdminBookingSerializer

User = get_user_model()


class AdminBookingListView(generics.ListAPIView):
    serializer_class = AdminBookingSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        bookings = Booking.objects.select_related("user", "flight")
        flight_id = self.request.query_params.get("flight")
        if flight_id and flight_id.isdigit():
            bookings = bookings.filter(flight_id=flight_id)
        return bookings
    
    
class AdminStatsView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        users = User.objects.filter(is_staff=False).aggregate(
            total=Count("id"),
            pending=Count("id", filter=Q(approval_status=User.ApprovalStatus.PENDING)),
            approved=Count("id", filter=Q(approval_status=User.ApprovalStatus.APPROVED)),
            rejected=Count("id", filter=Q(approval_status=User.ApprovalStatus.REJECTED)),
        )
        flights = Flight.objects.aggregate(
            total=Count("id"),
            upcoming=Count("id", filter=Q(departure_time__gt=timezone.now())),
            delayed=Count("id", filter=Q(status=Flight.Status.DELAYED)),
            cancelled=Count("id", filter=Q(status=Flight.Status.CANCELLED)),
        )
        bookings = Booking.objects.filter(status=Booking.Status.CONFIRMED).aggregate(
            total=Count("id"),
            seats_sold=Sum("seats_booked"),
            revenue=Sum("total_amount"),
        )
        bookings["seats_sold"] = bookings["seats_sold"] or 0
        bookings["revenue"] = bookings["revenue"] or Decimal("0.00")

        return Response({"users": users, "flights": flights, "bookings": bookings})