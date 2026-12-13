from django.utils import timezone
from rest_framework import generics

from .models import Flight
from .serializers import FlightSearchParamsSerializer, FlightSerializer


class FlightSearchView(generics.ListAPIView):
    serializer_class = FlightSerializer  # permission: IsAuthenticated (global default)

    def get_queryset(self):
        params = FlightSearchParamsSerializer(data=self.request.query_params)
        params.is_valid(raise_exception=True)
        filters = params.validated_data

        flights = Flight.objects.filter(departure_time__gt=timezone.now()).exclude(
            status=Flight.Status.CANCELLED
        )
        flights = flights.filter(available_seats__gte=filters["seats"])

        if "origin" in filters:
            flights = flights.filter(origin__iexact=filters["origin"])
        if "destination" in filters:
            flights = flights.filter(destination__iexact=filters["destination"])
        if "date" in filters:
            flights = flights.filter(departure_time__date=filters["date"])
        return flights


class FlightDetailView(generics.RetrieveAPIView):
    queryset = Flight.objects.all()
    serializer_class = FlightSerializer
    
    
    
from django.shortcuts import get_object_or_404
from rest_framework.response import Response
from rest_framework.views import APIView

from .services import get_live_status


class FlightLiveStatusView(APIView):  # permission: IsAuthenticated (global default)
    def get(self, request, pk):
        flight = get_object_or_404(Flight, pk=pk)
        return Response({
            "flight_id": flight.id,
            "flight_number": flight.flight_number,
            "status": flight.status,  # managed by admins
            "live": get_live_status(flight.flight_number),
        })