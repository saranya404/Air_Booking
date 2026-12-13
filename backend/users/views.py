
# from rest_framework.views import APIView
# from rest_framework.response import Response
# from rest_framework import status
# from rest_framework.permissions import AllowAny

# from .serializers import LoginSerializer, RegisterSerializer
# from rest_framework_simplejwt.views import TokenObtainPairView

# from django.shortcuts import get_object_or_404
# from rest_framework.permissions import IsAdminUser
# from rest_framework.response import Response
# from rest_framework.views import APIView

# from .models import User
# from .serializers import LoginSerializer, RegisterSerializer, UserSerializer


# class RegisterView(APIView):
#     permission_classes = [AllowAny]

#     def post(self, request):
#         serializer = RegisterSerializer(data=request.data)

#         if serializer.is_valid():
#             serializer.save()

#             return Response({
#                 "message": "Registration successful. Your account is pending admin approval."
#             }, status=status.HTTP_201_CREATED)

#         return Response(
#             serializer.errors,
#             status=status.HTTP_400_BAD_REQUEST
#         )


from rest_framework import generics
from rest_framework.permissions import AllowAny

from .serializers import RegisterSerializer


from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny

from .serializers import LoginSerializer, RegisterSerializer
from rest_framework_simplejwt.views import TokenObtainPairView

from django.shortcuts import get_object_or_404
from rest_framework.permissions import IsAdminUser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import User
from .serializers import LoginSerializer, RegisterSerializer, UserSerializer
from kombu.exceptions import OperationalError
from .tasks import send_account_activated_email


class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        response = super().create(request, *args, **kwargs)
        response.data["message"] = "Registration successful. Your account is pending admin approval."
        return response

class LoginView(TokenObtainPairView):
    serializer_class = LoginSerializer
    
    
class PendingUserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]
    queryset = User.objects.filter(
        approval_status=User.ApprovalStatus.PENDING
    ).order_by("date_joined")
    
    
#approve user
class ApproveUserView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        user = get_object_or_404(User, pk=pk)

        if user.approval_status == User.ApprovalStatus.APPROVED:
            return Response({"detail": "User is already approved."}, status=400)

        user.approval_status = User.ApprovalStatus.APPROVED
        user.save(update_fields=["approval_status"])

        email_queued = True
        try:
            send_account_activated_email.delay(user.id)
        except OperationalError:
            email_queued = False  # Redis is down; the user is still approved

        message = "User approved successfully."
        if not email_queued:
            message += " The activation email could not be queued."

        return Response({
            "message": message,
            "email_queued": email_queued,
            "user": UserSerializer(user).data,
        })
        
#reject user
class RejectUserView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request, pk):
        user = get_object_or_404(User, pk=pk)

        if user.is_staff:
            return Response({"detail": "Admin accounts cannot be rejected."}, status=400)
        if user.approval_status == User.ApprovalStatus.REJECTED:
            return Response({"detail": "User is already rejected."}, status=400)

        user.approval_status = User.ApprovalStatus.REJECTED
        user.save(update_fields=["approval_status"])

        return Response({
            "message": "User rejected.",
            "user": UserSerializer(user).data,
        })

from rest_framework.exceptions import ValidationError

class AdminUserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsAdminUser]

    def get_queryset(self):
        users = User.objects.filter(is_staff=False).order_by("-date_joined")
        status = self.request.query_params.get("status", "").upper()
        if status:
            if status not in User.ApprovalStatus.values:
                raise ValidationError({"status": "Must be PENDING, APPROVED or REJECTED."})
            users = users.filter(approval_status=status)
        return users