from celery import shared_task
from django.conf import settings
from django.core.mail import send_mail

from .models import User


@shared_task
def send_account_activated_email(user_id):
    user = User.objects.filter(pk=user_id).first()
    if user is None:
        return  # user deleted before the task ran

    send_mail(
        subject="Your AirBooking account is activated",
        message=(
            f"Hi {user.first_name},\n\n"
            "Good news! Your AirBooking account has been approved by our team.\n"
            f"You can now log in here: {settings.FRONTEND_URL}/login\n\n"
            "Happy travels,\nThe AirBooking Team"
        ),
        from_email=None,  # uses DEFAULT_FROM_EMAIL
        recipient_list=[user.email],
    )