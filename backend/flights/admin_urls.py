from rest_framework.routers import SimpleRouter

from .admin_views import AdminFlightViewSet

router = SimpleRouter()
router.register("flights", AdminFlightViewSet, basename="admin-flight")

urlpatterns = router.urls