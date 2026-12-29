import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import api from './api/axios';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/Home';
import Services from './pages/Services';
import Login from './pages/Login';

const BookService = lazy(() => import('./pages/BookService'));
const BookingConfirmation = lazy(() => import('./pages/BookingConfirmation'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const CustomerDashboard = lazy(() => import('./pages/CustomerDashboard'));
const WorkerDashboard = lazy(() => import('./pages/WorkerDashboard'));
const AdminDashboard = lazy(() => import('./pages/AdminDashboard'));
const ContactUs = lazy(() => import('./pages/ContactUs'));

function App() {
  // Pre-wake backend on initial page load so login/API calls don't stall on cold start
  useEffect(() => {
    api.get('/health').catch(() => {});
  }, []);

  return (
    <AuthProvider>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={null}>
            <Routes>
              {/* Public Pages */}
              <Route path="/" element={<Home />} />
              <Route path="/services" element={<Services />} />
              <Route path="/contact-us" element={<ContactUs />} />
              <Route path="/login" element={<Login />} />
              <Route path="/forgot-password" element={<ForgotPassword />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/signup" element={<Register />} />
              <Route path="/register" element={<Register />} />

              {/* Dedicated Booking & Confirmation Pages (Customer or Admin) */}
              <Route
                path="/book/:serviceId"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'admin']}>
                    <BookService />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/booking/confirmed"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'admin']}>
                    <BookingConfirmation />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/booking/:id"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'admin']}>
                    <BookingConfirmation />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <ProtectedRoute allowedRoles={['customer', 'admin']}>
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />

              {/* Protected Role Dashboards */}
              <Route
                path="/customer/dashboard"
                element={
                  <ProtectedRoute allowedRole="customer">
                    <CustomerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/worker/dashboard"
                element={
                  <ProtectedRoute allowedRole="worker">
                    <WorkerDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="/admin/dashboard"
                element={
                  <ProtectedRoute allowedRole="admin">
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />
            </Routes>
          </Suspense>
        </Layout>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
