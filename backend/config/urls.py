from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/auth/", include("users.urls")),
    path("api/admin/", include("users.admin_urls")),
    
    
    path("api/admin/", include("flights.admin_urls")),
    path("api/flights/", include("flights.urls")),
    
    path("api/bookings/", include("bookings.urls")),
    
    path("api/admin/", include("bookings.admin_urls")),
]
