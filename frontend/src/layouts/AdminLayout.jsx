import { useCallback, useContext, useEffect, useState } from "react";
import { NavLink, Link, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Mountain,
  Users,
  BookOpen,
  CalendarDays,
  CreditCard,
  MessageSquare,
  ArrowUpRight,
  LogOut,
  Menu,
  X,
  Bell,
  Backpack,
  ShieldCheck,
  Tag,
} from "lucide-react";
import { AuthContext } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";
import { LanguageContext, translations, useLanguage } from "../context/LanguageContext";
import { matchesRealtimeEvent, subscribeRealtime } from "../context/BookingSocketContext";
import { operationsService } from "../api/operationsService";
import { gearService } from "../api/gearService";
import { notificationService } from "../api/notificationService";
import { Brand } from "../components/common/Navbar";
import NotificationBell from "../components/common/NotificationBell";

function translateVi(path) {
  if (!path) return "";
  const keys = path.split(".");
  let current = translations.vi;
  for (const key of keys) {
    if (current && typeof current === "object" && key in current) {
      current = current[key];
    } else {
      return path;
    }
  }
  return typeof current === "string" ? current : path;
}

const ADMIN_LANGUAGE_VALUE = {
  language: "vi",
  setLanguage: () => {},
  toggleLanguage: () => {},
  t: translateVi,
};
const links = [
  { to: "/admin/guide-reports", label: "Báo cáo chuyến đi", icon: BookOpen },
  { to: "/admin", label: "Tổng quan", icon: LayoutDashboard, end: true },
  { to: "/admin/tours", label: "Tour & lịch khởi hành", icon: Mountain },
  { to: "/admin/gears", label: "Kho trang bị", icon: Backpack },
  { to: "/admin/gear-rentals", label: "Đơn thuê đồ", icon: ShieldCheck },
  { to: "/admin/promotions", label: "Mã giảm giá", icon: Tag },
  { to: "/admin/bookings", label: "Đơn đặt tour", icon: CalendarDays },
  { to: "/admin/payments", label: "Giao dịch & đối soát", icon: CreditCard },
  { to: "/admin/reviews", label: "Đánh giá", icon: MessageSquare },
  { to: "/admin/users", label: "Người dùng", icon: Users },
  { to: "/admin/guides", label: "Hướng dẫn viên", icon: Users },
  { to: "/admin/guide-assignments", label: "Phân công dẫn đoàn", icon: CalendarDays },
  { to: "/admin/knowledge", label: "Kho tri thức", icon: BookOpen },
  { to: "/admin/ai-models", label: "Quản trị AI", icon: MessageSquare },
  { to: "/admin/notifications", label: "Thông báo", icon: Bell },
];
export default function AdminLayout() {
  const { user, logout, loggingOut, logoutError } = useContext(AuthContext);
  const { theme } = useTheme();
  const { language } = useLanguage();
  const [open, setOpen] = useState(false);
  const [badges, setBadges] = useState({});
  const { pathname } = useLocation();

  const loadBadges = useCallback(async () => {
    try {
      const [overviewRes, gearOrdersRes, notifRes] = await Promise.allSettled([
        operationsService.overview(),
        gearService.adminGetOrders(),
        notificationService.count(),
      ]);

      const next = {};
      if (overviewRes.status === "fulfilled") {
        const ov = overviewRes.value?.data?.data || {};
        next["/admin/bookings"] = Number(ov.awaitingReview || 0);
        next["/admin/payments"] = Number(ov.pendingPayments || 0) + Number(ov.refundRequired || 0);
        next["/admin/reviews"] = Number(ov.hiddenReviews || 0);
      }
      if (gearOrdersRes.status === "fulfilled") {
        const orders = gearOrdersRes.value?.data?.data || [];
        next["/admin/gear-rentals"] = orders.filter(
          (o) =>
            o.status === "CONFIRMED" ||
            o.status === "DELIVERED" ||
            (o.status === "SETTLED" && Number(o.finalRefundAmount || 0) > 0 && !o.depositRefunded)
        ).length;
      }
      if (notifRes.status === "fulfilled") {
        next["/admin/notifications"] = Number(notifRes.value?.data?.data?.count ?? notifRes.value?.data?.data ?? 0);
      }
      setBadges(next);
    } catch {
      // ignore badge fetch errors
    }
  }, []);

  useEffect(() => {
    loadBadges();
  }, [loadBadges, pathname]);

  useEffect(() => {
    let timer = null;
    const unsub = subscribeRealtime((ev) => {
      if (
        matchesRealtimeEvent(ev?.type, [
          "BOOKING_",
          "NEW_BOOKING",
          "PAYMENT_",
          "GEAR_",
          "REVIEW_",
          "NEW_REVIEW",
          "NOTIFICATION_",
          "ADMIN_DATA_UPDATED",
        ])
      ) {
        if (timer) clearTimeout(timer);
        timer = setTimeout(() => {
          loadBadges();
        }, 300);
      }
    });
    return () => {
      if (timer) clearTimeout(timer);
      unsub();
    };
  }, [loadBadges]);
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", "light");
    document.documentElement.setAttribute("lang", "vi");
    return () => {
      document.documentElement.setAttribute("data-theme", theme);
      document.documentElement.setAttribute("lang", language);
    };
  }, [theme, language]);
  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
  }, [pathname]);
  useEffect(() => {
    const close = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", close);
    return () => document.removeEventListener("keydown", close);
  }, []);
  return (
    <LanguageContext.Provider value={ADMIN_LANGUAGE_VALUE}>
      <div className="admin-shell">
      <a className="skip-link" href="#admin-content">
        Đến nội dung quản trị
      </a>
      <header className="admin-mobile-bar">
        <Brand admin />
        <button
          className="icon-btn"
          aria-label={open ? "Đóng menu quản trị" : "Mở menu quản trị"}
          aria-expanded={open}
          aria-controls="admin-navigation"
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
      </header>
      <aside
        id="admin-navigation"
        className={"admin-sidebar" + (open ? " is-open" : "")}
      >
        <Brand admin />
        <p className="sidebar-label">KHÔNG GIAN LÀM VIỆC</p>
        <nav aria-label="Quản trị">
          {links.map(({ to, label, icon: Icon, end }) => {
            const badgeCount = Number(badges[to] || 0);
            return (
              <NavLink to={to} key={to} end={end}>
                <Icon size={19} />
                <span>{label}</span>
                {badgeCount > 0 && (
                  <span className="admin-nav-badge" aria-label={`${badgeCount} mục cần xử lý`}>
                    {badgeCount > 99 ? "99+" : badgeCount}
                  </span>
                )}
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          <Link to="/">
            <ArrowUpRight size={18} />
            Xem website
          </Link>
          <button onClick={logout} disabled={loggingOut}>
            <LogOut size={18} />
            Đăng xuất
          </button>
          {logoutError && <p role="alert">{logoutError}</p>}
          <p>
            Quản trị viên<strong>{user.fullName || user.username}</strong>
          </p>
        </div>
      </aside>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <span className="admin-breadcrumb">
            Quản trị /{" "}
            {links.find(
              (item) => item.to !== "/admin" && pathname.startsWith(item.to),
            )?.label || "Tổng quan"}
          </span>
          <div className="admin-topbar-actions">
            <NotificationBell />
            <span className="status-badge">Quyền quản trị</span>
          </div>
        </header>
        <main id="admin-content" className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
    </LanguageContext.Provider>
  );
}
