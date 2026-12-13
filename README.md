# AirBooking

A full-stack flight booking platform built for the YUAI Soft Solutions take-home assignment.
Users register and wait for admin approval, then search flights, book seats (with a simulated
payment) and follow their trips. Admins approve users, manage flights and monitor bookings
from a dashboard.

**Stack:** Django 5 + Django REST Framework, Simple JWT, Celery + Redis, SQLite, React (Vite),
React Router, Axios, Tailwind CSS.

---

## Features

**Users**
- Registration with validation. New accounts start as `PENDING` and cannot log in until approved.
- JWT login (access + refresh tokens) with automatic token refresh in the frontend.
- Flight search with filters: origin, destination, date and seats needed.
- Flight details, seat selection, simulated card payment and a booking confirmation with a reference number.
- **My Trips**: upcoming and past bookings, with the latest flight status and an on-demand live status panel.

**Admins**
- Dashboard with statistics (users, flights, bookings, revenue).
- User management: filter by status, approve or reject. Approval triggers an activation email (Celery task).
- Flight management: create, edit, delete, and change status (Scheduled, On time, Delayed, Cancelled).
- Bookings table with a filter by flight.

**Engineering notes**
- Seat booking runs in a database transaction with a row lock, so the last seat can never be sold twice.
- Booking prices are calculated on the server. The client only sends the flight and the seat count.
- Users can only read their own bookings. Admin endpoints require `is_staff`.
- Live flight status comes from the AirLabs API through a backend endpoint (API key stays on the server, responses are cached for 60 seconds). If AirLabs has no data or is unavailable, the admin-managed status is shown.

---

## Project structure

```
airbooking/
├── backend/
│   ├── config/        settings, root urls, celery app
│   ├── users/         custom User model, auth, admin user APIs, email task, seed command
│   ├── flights/       Flight model, search, admin flight APIs, live status service
│   ├── bookings/      Booking model, booking APIs, admin bookings and stats
│   ├── manage.py
│   └── requirements.txt
└── frontend/
    ├── src/
    │   ├── api/          axios instance and API functions
    │   ├── context/      AuthContext (JWT and session)
    │   ├── components/   shared UI components
    │   ├── pages/        user pages, pages/admin for the admin dashboard
    │   └── utils/
    └── package.json
```

---

## Prerequisites

- Python 3.10 or newer
- Node.js (current LTS) and npm
- Docker (only used to run Redis for Celery)

---

## Setup

### 1. Clone

```bash
git clone <your-repo-url>
cd airbooking
```

### 2. Backend

```bash
cd backend
python -m venv venv

# Windows (PowerShell)
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

pip install -r requirements.txt
```

Create `backend/.env` by copying `backend/.env.example` and adjusting the values (see
[Environment variables](#environment-variables)).

```bash
python manage.py migrate
python manage.py seed_demo      # creates demo users and sample flights (safe to run twice)
python manage.py runserver
```

The API is now available at `http://127.0.0.1:8000/api/`.

### 3. Redis and Celery (activation emails)

Celery needs a broker. Run Redis in Docker:

```bash
docker run -d --name airbooking-redis -p 6379:6379 --restart unless-stopped redis:7-alpine
```

In a second terminal (virtual environment active, inside `backend/`), start the worker:

```bash
# Windows (the default pool does not work on Windows)
celery -A config worker --loglevel=info --pool=solo

# macOS / Linux
celery -A config worker --loglevel=info
```

In development, activation emails are sent using the email backend configured in `backend/config/settings.py`.

If Gmail SMTP is configured, the activation email is sent to the user's email address. Check the recipient's Inbox and Spam folders.

If the console email backend is configured instead, the email content is printed in the Celery worker terminal.

If Redis is not running, approvals still succeed. The API response then contains
`"email_queued": false` and the admin dashboard shows a warning.

### 4. Frontend

```basha
cd frontend
npm install
```

Copy `frontend/.env.example` to `frontend/.env` if your backend runs somewhere other than
`http://127.0.0.1:8000`.

```bash
npm run dev
```

Open `http://localhost:5173`.

---

## Environment variables

**`backend/.env`**

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `SECRET_KEY` | yes | `a-long-random-string` | Django secret key |
| `DEBUG` | no (default `False`) | `True` | Use `True` for local development |
| `CELERY_BROKER_URL` | no | `redis://localhost:6379/0` | Celery broker (Redis) |
| `FRONTEND_URL` | no | `http://localhost:5173` | Used for the login link in the activation email |
| `EMAIL_HOST_USER` | no | `your-gmail@gmail.com` | Gmail address used for SMTP email delivery |
| `EMAIL_HOST_PASSWORD` | no | `your-gmail-app-password` | Gmail App Password used for SMTP authentication |
| `AIRLABS_API_KEY` | no | `your-key` | Enables live flight tracking. Without it, the live panel says tracking is not configured |


**`frontend/.env`**

| Variable | Required | Example | Purpose |
|---|---|---|---|
| `VITE_API_URL` | no | `http://127.0.0.1:8000/api` | Backend API base URL |

---

## Test credentials

Created by `python manage.py seed_demo` (for local testing only):

| Role | Email | Password | Notes |
|---|---|---|---|
| Admin | `admin@airbooking.test` | `Admin@12345` | Opens the admin dashboard |
| User | `user@airbooking.test` | `User@12345` | Approved, can search and book |
| Pending user | `pending@airbooking.test` | `Pending@12345` | Cannot log in until an admin approves them |

The seed command also creates sample flights for the next 7 days (fictional schedules and prices).

### Suggested walkthrough

1. Log in as the **pending** user: login is refused with a "pending approval" message.
2. Log in as the **admin**, open **Users**, filter by Pending and approve that user.
   Check the Celery worker terminal for the activation email.
3. Log in as the now-approved user, search flights, book seats, complete the demo payment.
4. Open **My Trips** and the booking details page.
5. As admin, change the flight's status to Delayed and watch it appear in My Trips
   (it refreshes about once a minute), then review **Bookings** and **Overview**.

---

## API documentation

Base URL: `http://127.0.0.1:8000/api`. Protected endpoints need the header
`Authorization: Bearer <access token>`. Errors use standard HTTP status codes with a JSON body:
`{"detail": "..."}` or field errors such as `{"email": ["..."]}`.

### Authentication

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/auth/register/` | Public | Create an account with status `PENDING` |
| POST | `/auth/login/` | Public | Get tokens. Only `APPROVED` users succeed |
| POST | `/auth/token/refresh/` | Public | Exchange a refresh token for a new access token |

**Register** request:

```json
{
  "username": "saranya", "email": "saranya@example.com",
  "first_name": "Saranya", "last_name": "K", "phone": "9876543210",
  "password": "StrongPass@123", "confirm_password": "StrongPass@123"
}
```

Responses: `201` with the created user and a message, `400` for validation errors
(duplicate email or username, weak password, mismatched passwords).

**Login** request: `{"email": "...", "password": "..."}`

```json
{
  "access": "<jwt>", "refresh": "<jwt>",
  "user": {"id": 2, "email": "...", "first_name": "...", "last_name": "...", "is_admin": false}
}
```

Responses: `200`, `401` (wrong credentials), `403` (account pending or rejected).

**Refresh** request: `{"refresh": "<refresh token>"}`. Response: `{"access": "<new token>"}`.
`401` if the refresh token is invalid or expired.

### Flights (authenticated users)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/flights/search/` | Upcoming, non-cancelled flights with enough seats |
| GET | `/flights/{id}/` | Flight details |
| GET | `/flights/{id}/live-status/` | Admin-managed status plus live tracking data when available |

Search query parameters (all optional): `origin` and `destination` (3-letter airport codes,
case-insensitive), `date` (`YYYY-MM-DD`), `seats` (minimum seats needed, default 1).
An empty result is `200` with `[]`. A bad `date` or `seats` value returns `400`.

Flight object:

```json
{
  "id": 1, "flight_number": "AI501", "airline": "Air India",
  "origin": "COK", "destination": "BLR",
  "departure_time": "2026-12-20T04:00:00Z", "arrival_time": "2026-12-20T05:20:00Z",
  "price": "4500.00", "total_seats": 120, "available_seats": 118, "status": "SCHEDULED"
}
```

Live status response:

```json
{
  "flight_id": 1, "flight_number": "AI501", "status": "DELAYED",
  "live": {"available": true, "source": "AirLabs", "status": "en-route", "...": "..."}
}
```

When live data is not available: `"live": {"available": false, "message": "..."}`.

### Bookings (authenticated users, own bookings only)

| Method | Endpoint | Description |
|---|---|---|
| POST | `/bookings/` | Create a booking: reserves seats and simulates payment |
| GET | `/bookings/` | List the current user's bookings (newest first) |
| GET | `/bookings/{id}/` | Booking details |

**Create booking** request: `{"flight": 1, "seats": 2}` (seats from 1 to 9).
The total is calculated on the server. Response `201` is the booking:

```json
{
  "id": 1, "booking_reference": "AB7K2M9QXD", "flight": {"...": "flight object"},
  "seats_booked": 2, "total_amount": "9000.00",
  "payment_status": "PAID", "status": "CONFIRMED", "created_at": "2026-12-12T11:05:00Z"
}
```

Errors: `400` (invalid input, flight cancelled or departed), `402` (payment failed, nothing saved),
`409` (not enough seats left), `404` (booking not found or belongs to someone else).

### Admin (staff users only: `403` for everyone else)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/admin/users/` | All non-admin users. Optional `?status=PENDING\|APPROVED\|REJECTED` |
| GET | `/admin/users/pending/` | Pending users, oldest first |
| POST | `/admin/users/{id}/approve/` | Approve a user and queue the activation email |
| POST | `/admin/users/{id}/reject/` | Reject a user |
| GET, POST | `/admin/flights/` | List or create flights |
| GET, PUT, PATCH, DELETE | `/admin/flights/{id}/` | Retrieve, update or delete a flight |
| PUT | `/admin/flights/{id}/status/` | Update flight status: `{"status": "DELAYED"}` |
| GET | `/admin/bookings/` | All bookings with passenger details. Optional `?flight=<id>` |
| GET | `/admin/stats/` | User, flight and booking statistics |

Notes:
- `available_seats` is read-only. It starts equal to `total_seats` and changes only through bookings or when `total_seats` is edited (it is recalculated, and `total_seats` cannot go below the seats already booked).
- Approving returns `{"message": "...", "email_queued": true, "user": {...}}`. `400` if the user is already approved. `404` for an unknown id.
- Rejecting an admin account is refused with `400`.
- Deleting a flight that has bookings returns `409`. Mark it as `CANCELLED` instead.
- Flight status values: `SCHEDULED`, `ON_TIME`, `DELAYED`, `CANCELLED`.

---

## Live flight status

The live panel uses [AirLabs](https://airlabs.co). Create a free API key and set `AIRLABS_API_KEY`
in `backend/.env`. The lookup uses the flight's IATA number (for example `AI501`), so enter flight
numbers in that format. AirLabs only returns data for flights it can currently track, so most
demo flights will show the admin-managed status with a "no live data" note. This is expected.

---

## Design decisions and limitations

- **Database:** SQLite for easy setup. Switching to PostgreSQL only needs a `DATABASES` change. The seat locking code works on any database.
- **Token storage:** JWTs are kept in `localStorage` for simplicity. An httpOnly cookie is safer against XSS but needs CSRF handling.
- **Refresh tokens:** the refresh endpoint does not re-check the approval status, so a user rejected after logging in can keep refreshing until the refresh token expires (1 day).
- **Payment:** simulated. The payment form validates the format only and never sends card details anywhere.
- **"Real-time" status:** the frontend polls roughly once a minute (paused while the tab is hidden). WebSockets or Server-Sent Events would be the production approach.
- **Pagination:** list endpoints are not paginated. That is acceptable for the data size here, but a real deployment would paginate.
- **Emails:** Account activation emails are sent asynchronously using Celery and Redis. Gmail SMTP can be configured through Django's MAILERS setting using EMAIL_HOST_USER and EMAIL_HOST_PASSWORD in backend/.env. Never commit email credentials to Git. `.env`.

---

## Additions beyond the assignment's endpoint table

- `POST /api/admin/users/{id}/reject/`, `GET /api/admin/users/` (the flows mention reject and user management)
- Full admin flight CRUD on `/api/admin/flights/`
- `GET /api/admin/bookings/` and `GET /api/admin/stats/`
- `GET /api/flights/{id}/live-status/` (AirLabs integration)
- `python manage.py seed_demo` for demo data


## Screenshots

### 1. User Registration
![User Registration](screenshots/Screenshot 2026-12-13 161525.png)

### 2. User Login
![User Login](screenshots/Screenshot 2026-12-13 161531.png)

### 3. User Dashboard
![User Dashboard](screenshots/Screenshot 2026-12-13 161953.png)

### 4. Flight Search
![Flight Search](screenshots/Screenshot 2026-12-13 161953.png)

### 5. Flight Details
![Flight Details](screenshots/Screenshot 2026-12-13 162107.png)

### 6. Booking Confirmation
![Booking Confirmation](screenshots/Screenshot 2026-12-13 162114.png)

### 7. My Trips
![My Trips](screenshots/Screenshot 2026-12-13 162144.png)

### 8. Admin Dashboard
![Admin Dashboard](screenshots/Screenshot 2026-12-13 161733.png)

### 9. User Approval Management
![User Approval Management](screenshots/Screenshot 2026-12-13 161836.png)

### 10. Flight Management
![Flight Management](screenshots/Screenshot 2026-12-13 161905.png)

### 11. Add Flight

![Add a flight](Screenshot 2026-12-13 161858.png)