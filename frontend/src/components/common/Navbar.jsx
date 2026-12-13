import { useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { Mountain, Menu, X, UserRound, ChevronDown, ShoppingBag } from "lucide-react";
import { AuthContext } from "../../context/AuthContext";
import { useLanguage } from "../../context/LanguageContext";
import { GEAR_CART_EVENT, getGearCartCount } from "../../utils/gearCart";
import AccountMenu from "./AccountMenu";
import HeaderNavigation from "./HeaderNavigation";

export function Brand({ admin = false }) {
  const { t } = useLanguage();
  return (
    <Link
      className="brand"
      to={admin ? "/admin" : "/"}
      aria-label="Trek & Camp - Trang chủ"
    >
      <span className="brand-icon">
        <Mountain size={25} strokeWidth={1.6} />
      </span>
      <span>
        TREK<span className="brand-and">&</span>CAMP
        <small>{admin ? t("nav.brand_admin") : t("nav.brand_slogan")}</small>
      </span>
    </Link>
  );
}

export default function Navbar() {
  const { user, logout, loggingOut, logoutError } = useContext(AuthContext);
  const { language, t } = useLanguage();
  const [open, setOpen] = useState(null);
  const [scrolled, setScrolled] = useState(false);
  const [gearCartCount, setGearCartCount] = useState(() => getGearCartCount());
  const marker = useRef(null);
  const header = useRef(null);
  const accountTrigger = useRef(null);
  const navigationTrigger = useRef(null);
  const loginLink = useRef(null);
  const location = useLocation();
  const identity = user ? `${user.username || user.email}:${user.role}` : null;

  useEffect(() => setOpen(null), [location.key, identity]);
  useEffect(() => {
    const syncCartCount = () => setGearCartCount(getGearCartCount());
    syncCartCount();
    window.addEventListener(GEAR_CART_EVENT, syncCartCount);
    window.addEventListener("storage", syncCartCount);
    return () => {
      window.removeEventListener(GEAR_CART_EVENT, syncCartCount);
      window.removeEventListener("storage", syncCartCount);
    };
  }, []);
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(([entry]) => setScrolled(!entry.isIntersecting));
    observer.observe(marker.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!open) return;
    const trigger = open === "account" ? accountTrigger : navigationTrigger;
    const panel = header.current?.querySelector(
      open === "account" ? "#account-navigation" : "#main-navigation",
    );
    panel?.querySelector("a, button")?.focus();
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setOpen(null);
      trigger.current?.focus();
    };
    const onOutside = (event) => {
      if (!header.current?.contains(event.target)) setOpen(null);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onOutside);
    document.addEventListener("focusin", onOutside);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onOutside);
      document.removeEventListener("focusin", onOutside);
    };
  }, [open]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 1340px)");
    const close = () => setOpen(null);
    media.addEventListener("change", close);
    return () => media.removeEventListener("change", close);
  }, []);

  useEffect(() => {
    if (!open || !window.matchMedia("(max-width: 1340px)").matches) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [open]);

  const close = () => setOpen(null);
  const toggle = (name) => setOpen((current) => (current === name ? null : name));
  const handleLogout = async () => {
    await logout();
    requestAnimationFrame(() => loginLink.current?.focus());
  };

  return (
    <>
      <span ref={marker} className="header-scroll-marker" aria-hidden="true" />
      {open && <div className="header-backdrop" aria-hidden="true" onClick={close} />}
      <header className={`site-header${open ? " has-open-menu" : ""}${scrolled ? " is-scrolled" : ""}`} ref={header}>
        <div className="container header-shell">
          <div onClick={close}><Brand /></div>
          <HeaderNavigation open={open === "navigation"} onNavigate={close} />
          
          <div className="header-actions">
            <div className="header-util-actions">
              <Link
                to="/gear-rental/order"
                className="theme-toggle-btn header-gear-cart-btn"
                onClick={close}
                aria-label={language === "en" ? "Gear rental order" : "Đơn thuê đồ"}
                title={language === "en" ? "Gear rental order" : "Đơn thuê đồ"}
              >
                <ShoppingBag size={18} aria-hidden="true" />
                {gearCartCount > 0 && (
                  <span className="header-gear-cart-badge">
                    {gearCartCount > 99 ? "99+" : gearCartCount}
                  </span>
                )}
              </Link>
            </div>

            {user ? (
              <div className="header-account">
                <button
                  ref={accountTrigger}
                  type="button"
                  className="header-account-trigger"
                  aria-label={open === "account" ? t("nav.close_menu") : t("nav.open_menu")}
                  aria-controls="account-navigation"
                  aria-expanded={open === "account"}
                  onClick={() => toggle("account")}
                  onKeyDown={(event) => {
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setOpen("account");
                    }
                  }}
                >
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName || user.username || "Avatar"}
                      className="header-avatar-img"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <UserRound size={21} aria-hidden="true" />
                  )}
                  <ChevronDown size={14} aria-hidden="true" />
                </button>
                {open === "account" && (
                  <AccountMenu
                    user={user}
                    onNavigate={close}
                    onLogout={handleLogout}
                    loggingOut={loggingOut}
                    logoutError={logoutError}
                  />
                )}
              </div>
            ) : (
              <Link
                ref={loginLink}
                className="header-login"
                to="/login"
                onClick={close}
                state={location.pathname === "/login" ? location.state : { from: location.pathname + location.search }}
                aria-label={t("nav.login")}
              >
                <UserRound size={21} aria-hidden="true" />
                <span>{t("nav.login")}</span>
              </Link>
            )}

            <button
              ref={navigationTrigger}
              type="button"
              className="header-menu-trigger"
              aria-label={open === "navigation" ? t("nav.close_menu") : t("nav.open_menu")}
              aria-controls="main-navigation"
              aria-expanded={open === "navigation"}
              onClick={() => toggle("navigation")}
            >
              {open === "navigation" ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
