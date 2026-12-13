from django.urls import path
from .views import ApproveUserView, PendingUserListView, RejectUserView, AdminUserListView

urlpatterns = [
    path("users/pending/", PendingUserListView.as_view(), name="admin-pending-users"),
    path("users/<int:pk>/approve/", ApproveUserView.as_view(), name="admin-approve-user"),
    path("users/<int:pk>/reject/", RejectUserView.as_view(), name="admin-reject-user"),
    
    path("users/", AdminUserListView.as_view(), name="admin-users"),
]