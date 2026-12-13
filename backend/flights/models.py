from django.db import models


class Flight(models.Model):
    class Status(models.TextChoices):
        SCHEDULED = "SCHEDULED", "Scheduled"
        ON_TIME = "ON_TIME", "On time"
        DELAYED = "DELAYED", "Delayed"
        CANCELLED = "CANCELLED", "Cancelled"

    flight_number = models.CharField(max_length=10)
    airline = models.CharField(max_length=100)
    origin = models.CharField(max_length=3)        # IATA code, e.g. COK
    destination = models.CharField(max_length=3)   # e.g. BLR
    departure_time = models.DateTimeField()
    arrival_time = models.DateTimeField()
    price = models.DecimalField(max_digits=10, decimal_places=2)
    total_seats = models.PositiveIntegerField()
    available_seats = models.PositiveIntegerField()
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.SCHEDULED)

    class Meta:
        ordering = ["departure_time"]

    def __str__(self):
        return f"{self.flight_number}: {self.origin} -> {self.destination}"