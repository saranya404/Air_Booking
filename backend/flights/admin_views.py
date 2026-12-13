from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response

from .models import Flight
from .serializers import FlightSerializer, FlightStatusSerializer

class AdminFlightViewSet(viewsets.ModelViewSet):
    queryset = Flight.objects.all()
    serializer_class = FlightSerializer
    permission_classes = [IsAdminUser]

    def destroy(self, request, *args, **kwargs):
        flight = self.get_object()
        if flight.bookings.exists():
            return Response(
                {"detail": "This flight has bookings and cannot be deleted. Mark it as CANCELLED instead."},
                status=status.HTTP_409_CONFLICT,
            )
        return super().destroy(request, *args, **kwargs)

    @action(detail=True, methods=["put"], url_path="status")
    def update_status(self, request, pk=None):
        flight = self.get_object()
        serializer = FlightStatusSerializer(flight, data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(FlightSerializer(flight).data)