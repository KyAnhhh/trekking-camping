import { lazy, Suspense } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "../components/common/ProtectedRoute";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ClientLayout from "../layouts/ClientLayout";
import AuthLayout from "../layouts/AuthLayout";
import Home from "../pages/client/Home";
const Login = lazy(() => import("../pages/auth/Login"));
const Profile = lazy(() => import("../pages/client/Profile"));
const Favorites = lazy(() => import("../pages/client/Favorites"));
const TourCompare = lazy(() => import("../pages/client/TourCompare"));
const Departures = lazy(() => import("../pages/client/Departures"));
const Planner = lazy(() => import("../pages/client/Planner"));
const Register = lazy(() => import("../pages/auth/Register"));
const ForgotPassword = lazy(() => import("../pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("../pages/auth/ResetPassword"));
const GuideInvitation = lazy(() => import("../pages/auth/GuideInvitation"));
const ChatPage = lazy(() => import("../pages/client/ChatPage"));
const GearVisionPage = lazy(() => import("../pages/client/GearVisionPage"));
const GearRental = lazy(() => import("../pages/client/GearRental"));
const GearDetail = lazy(() => import("../pages/client/GearDetail"));
const GearOrder = lazy(() => import("../pages/client/GearOrder"));
const MyGearRentals = lazy(() => import("../pages/client/MyGearRentals"));
const CertificateVerifyPage = lazy(() => import("../pages/client/CertificateVerifyPage"));
const Handbook = lazy(() => import("../pages/client/Handbook"));
const About = lazy(() => import("../pages/client/About"));
const Destinations = lazy(() => import("../pages/client/Destinations"));
const Contact = lazy(() => import("../pages/client/Contact"));
const TourList = lazy(() => import("../pages/client/TourList"));
const TourDetail = lazy(() => import("../pages/client/TourDetail"));
const Booking = lazy(() => import("../pages/client/Booking"));
const MyBookings = lazy(() => import("../pages/client/MyBookings"));
const BookingDetail = lazy(() => import("../pages/client/BookingDetail"));
const VnpayReturn = lazy(() => import("../pages/client/VnpayReturn"));
const AdminBookings = lazy(() => import("../pages/admin/AdminBookings"));
const AdminGuideReports = lazy(() => import("../pages/admin/AdminGuideReports"));
const Notifications = lazy(() => import("../pages/client/Notifications"));
const AdminNotifications = lazy(() => import("../pages/admin/AdminNotifications"));
const GuideWorkspace = lazy(() => import("../pages/guide/GuideWorkspace"));
const GuideTrip = lazy(() => import("../pages/guide/GuideTrip"));
const AdminPayments = lazy(() => import("../pages/admin/AdminPayments"));
const AdminReviews = lazy(() => import("../pages/admin/AdminReviews"));
const AdminLayout = lazy(() => import("../layouts/AdminLayout"));
const Dashboard = lazy(() => import("../pages/admin/Dashboard"));
const AdminTours = lazy(() => import("../pages/admin/AdminTours"));
const AdminTourDetail = lazy(() => import("../pages/admin/AdminTourDetail"));
const AdminUsers = lazy(() => import("../pages/admin/AdminUsers"));
const AdminKnowledge = lazy(() => import("../pages/admin/AdminKnowledge"));
const AdminAiModels = lazy(() => import("../pages/admin/AdminAiModels"));
const AdminGears = lazy(() => import("../pages/admin/AdminGears"));
const AdminGearRentals = lazy(() => import("../pages/admin/AdminGearRentals"));
const AdminPromotions = lazy(() => import("../pages/admin/AdminPromotions"));
const Promotions = lazy(() => import("../pages/client/Promotions"));
function NotFound() {
  return (
    <div className="container not-found">
      <p className="eyebrow">404 / LẠC ĐƯỜNG MỘT CHÚT</p>
      <h1>Cung đường này chưa có trên bản đồ.</h1>
      <p className="muted">
        Trang bạn tìm không tồn tại hoặc đã thay đổi đường dẫn.
      </p>
      <Link className="btn" to="/">
        Về trang chủ
      </Link>
    </div>
  );
}
const AdminGuides = lazy(() => import("../pages/admin/AdminGuides"));
const AdminGuideAssignments = lazy(() => import("../pages/admin/AdminGuideAssignments"));
const GuideProfile = lazy(() => import("../pages/client/GuideProfile"));
export default function AppRoutes() {
  return (
    <Suspense fallback={<LoadingSpinner label="Đang mở trang..." />}>
      <Routes>
        <Route element={<ClientLayout />}>
          <Route index element={<Home />} />
          <Route path="compare" element={<TourCompare />} />
          <Route path="departures" element={<Departures />} />
          <Route path="favorites" element={<ProtectedRoute><Favorites /></ProtectedRoute>} />
          <Route path="notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />
          <Route path="guide-workspace" element={<ProtectedRoute allowedRoles={["ROLE_GUIDE", "GUIDE"]}><GuideWorkspace /></ProtectedRoute>} />
          <Route path="guide-workspace/:id" element={<ProtectedRoute allowedRoles={["ROLE_GUIDE", "GUIDE"]}><GuideTrip /></ProtectedRoute>} />
          <Route
            path="profile"
            element={
              <ProtectedRoute>
                <Profile />
              </ProtectedRoute>
            }
          />
          <Route
            path="planner"
            element={
              <ProtectedRoute>
                <Planner />
              </ProtectedRoute>
            }
          />
          <Route path="chat" element={<ChatPage />} />
          <Route path="gear-check" element={<GearVisionPage />} />
          <Route path="gear-vision" element={<Navigate to="/gear-check" replace />} />
          <Route path="gear-rental" element={<GearRental />} />
          <Route path="gear-rental/order" element={<GearOrder />} />
          <Route path="gear-rental/checkout" element={<GearOrder />} />
          <Route path="gear-rental/:id" element={<GearDetail />} />
          <Route path="gears" element={<Navigate to="/gear-rental" replace />} />
          <Route
            path="my-gear-rentals"
            element={<Navigate to="/my-bookings?tab=rentals" replace />}
          />
          <Route path="certificate/verify/:code" element={<CertificateVerifyPage />} />
          <Route path="certificates/verify/:code" element={<CertificateVerifyPage />} />
          <Route path="certificate/verify" element={<CertificateVerifyPage />} />
          <Route path="handbook" element={<Handbook />} />
          <Route path="promotions" element={<Promotions />} />
          <Route path="about" element={<About />} />
          <Route path="destinations" element={<Destinations />} />
          <Route path="contact" element={<Contact />} />
          <Route path="tours" element={<TourList />} />
          <Route path="tours/:slug" element={<TourDetail />} />
          <Route path="guides/:id" element={<GuideProfile />} />
          <Route
            path="tours/:slug/booking"
            element={
              <ProtectedRoute>
                <Booking />
              </ProtectedRoute>
            }
          />
          <Route
            path="my-bookings"
            element={
              <ProtectedRoute>
                <MyBookings />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<NotFound />} />
          <Route
            path="my-bookings/:id"
            element={
              <ProtectedRoute>
                <BookingDetail />
              </ProtectedRoute>
            }
          />
          <Route
            path="payment/vnpay/return"
            element={
              <ProtectedRoute>
                <VnpayReturn />
              </ProtectedRoute>
            }
          />
        </Route>
        <Route element={<AuthLayout />}>
          <Route path="login" element={<Login />} />
          <Route path="register" element={<Register />} />
          <Route path="forgot-password" element={<ForgotPassword />} />
          <Route path="reset-password" element={<ResetPassword />} />
          <Route path="guide-invitation" element={<GuideInvitation />} />
        </Route>
        <Route
          path="admin"
          element={
            <ProtectedRoute allowedRoles={["ROLE_ADMIN", "ADMIN"]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="dashboard" element={<Navigate to="/admin" replace />} />
          <Route path="tours" element={<AdminTours />} />
          <Route path="tours/:slug" element={<AdminTourDetail />} />
          <Route path="gears" element={<AdminGears />} />
          <Route path="gear-rentals" element={<AdminGearRentals />} />
          <Route path="promotions" element={<AdminPromotions />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="guides" element={<AdminGuides />} />
          <Route path="guide-assignments" element={<AdminGuideAssignments />} />
          <Route path="bookings" element={<AdminBookings />} />
          <Route path="guide-reports" element={<AdminGuideReports />} />
          <Route path="payments" element={<AdminPayments />} />
          <Route path="reviews" element={<AdminReviews />} />
          <Route path="bookings/:id" element={<BookingDetail admin />} />
          <Route path="knowledge" element={<AdminKnowledge />} />
          <Route path="ai-models" element={<AdminAiModels />} />
          <Route path="notifications" element={<AdminNotifications />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
