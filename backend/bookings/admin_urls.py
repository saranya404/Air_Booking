from django.urls import path
from .admin_views import AdminBookingListView, AdminStatsView

urlpatterns = [
    path("bookings/", AdminBookingListView.as_view(), name="admin-bookings"),
    path("stats/", AdminStatsView.as_view(), name="admin-stats"),
]