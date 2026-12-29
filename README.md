# HomeMaintenance — Home Maintenance & Service Booking Platform

**HomeMaintenance** is a full-stack home services marketplace built with **React (Vite)** and **Laravel 12 (REST API + MySQL + Sanctum)** featuring **Stripe Checkout & Refunds**, **Escrow Payments**, an **80% / 20% Worker–Platform Split**, **PDF Booking Receipts**, **Worker Withdrawals**, and **SMTP Email Notifications**.

---

## Screenshots

### Home Page, Service Categories & Contact Us
![Home Hero](./images/home-hero.jpg)
![Service Categories, About Us & Footer](./images/services-categories.jpg)
![Contact Us](./images/contact-us.jpg)

### Multi-Step Signup (Customer & Verified Worker)
![Create Account](./images/signup.jpg)

### Stripe Escrow Checkout & Booking Confirmation PDF
![Stripe Checkout](./images/stripe-checkout.png)
![Booking Confirmation & Receipt](./images/booking-confirmation.jpg)

### Customer, Worker & Admin Dashboards
![Customer Dashboard](./images/customer-dashboard.jpg)
![Worker Dashboard](./images/worker-dashboard.jpg)
![Admin Dashboard](./images/admin-dashboard.jpg)
![Admin Contact Us Messages](./images/admin-contact-messages.jpg)
![Admin Services & Pricing](./images/admin-services.jpg)

---

## Key Features

### Customers
- Browse live services & transparent prices managed by Admin.
- Pick an **Admin-verified worker** with live **star ratings & customer reviews**, date/time slot (with double-booking protection), and full visit address.
- Pay upfront safely into **HomeMaintenance Escrow** via **Stripe Checkout**.
- View **Booking Confirmation & Download PDF Receipt** (`jsPDF`).
- Cancel before worker acceptance (**10% platform fee deducted, 90% auto-refunded via Stripe**).
- Confirm completed work and submit **1–5 star ratings & reviews**.
- **Forgot Password & Reset Password** via SMTP email.

### Workers
- Separate `workers` table with multi-step registration (profile photo, ID front & back, work certificate).
- Edit **Profile Photo, Phone Number, Address, and Bio** from the Worker Dashboard.
- Accept or reject paid booking requests (**Reject triggers 100% auto-refund to customer**).
- Mark running jobs as done; receive **80% automatic wallet credit** once confirmed.
- Request **UPI / Bank Withdrawals** and track UTR payout history.

### Admin Control Panel
- Platform overview with charts, **Total Transactions Volume**, **HomeMaintenance Total Profit** (20% commission + 10% cancellation fees), **Transactions Ledger**, and **Customer Reviews**.
- Review worker documents (Photo, ID Front/Back, Certificate) and **Accept / Reject** workers.
- Full CRUD for **Users**, **Workers**, **Services & Pricing**, **Bookings & Refunds**, **Worker Withdrawals (Mark Paid with UTR / Reject)**, and **Contact Us** messages.

---

## Tech Stack

- **Frontend:** React 19, Vite, React Router, Axios, `react-icons`, `jsPDF`
- **Backend:** PHP 8.2+, Laravel 12, Laravel Sanctum, `stripe/stripe-php`, MySQL
- **Payments & Email:** Stripe Checkout & Refunds API (Test Mode), SMTP (Mailtrap / Gmail)

---

## Local Setup

### 1. Backend (Laravel API)
```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
```

Configure `backend/.env` with your MySQL database, Stripe Test keys, and SMTP credentials:
```env
DB_CONNECTION=mysql
DB_HOST=127.0.0.1
DB_PORT=3306
DB_DATABASE=homecare_db
DB_USERNAME=root
DB_PASSWORD=

FRONTEND_URL=http://localhost:5173

STRIPE_KEY=pk_test_...
STRIPE_SECRET=sk_test_...

MAIL_MAILER=smtp
MAIL_SCHEME=null
MAIL_HOST=sandbox.smtp.mailtrap.io
MAIL_PORT=2525
MAIL_USERNAME=your_mailtrap_username
MAIL_PASSWORD=your_mailtrap_password
MAIL_FROM_ADDRESS="noreply@homemaintenance.test"
MAIL_FROM_NAME="HomeMaintenance"
```

Run migrations, seed the 12 default services, link storage, and start the server:
```bash
php artisan migrate
php artisan db:seed --class=ServiceSeeder
php artisan storage:link
php artisan serve
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
