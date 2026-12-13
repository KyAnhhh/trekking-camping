import { useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';

/**
 * Standalone layout for authentication pages (Login, Register, Forgot/Reset Password, Guide Invitation).
 * Omits global Navbar, Footer, CompareTray, and floating ChatWidget.
 */
export default function AuthLayout() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  return (
    <div className="client-site auth-standalone">
      <a className="skip-link" href="#main-content">
        Đến nội dung chính
      </a>
      <main id="main-content" className="auth-standalone-main">
        <Outlet />
      </main>
    </div>
  );
}
