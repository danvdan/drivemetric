import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Brain, DollarSign, User, ChevronLeft, Users, Target, Building2 } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import PageTransition from "@/components/PageTransition";
import { useTabHistory } from "@/hooks/useTabHistory";

const adminNav = [
  { path: "/submit", label: "Checkout", icon: ClipboardList },
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/coach", label: "AI Coach", icon: Brain },
  { path: "/commissions", label: "Commissions", icon: DollarSign },
  { path: "/team", label: "Team", icon: Users },
  { path: "/attack-plans", label: "Plans", icon: Target },
  { path: "/profile", label: "Profile", icon: User },
];

const userNav = [
  { path: "/submit", label: "Checkout", icon: ClipboardList },
  { path: "/my-dashboard", label: "My Stats", icon: LayoutDashboard },
  { path: "/commissions", label: "Commissions", icon: DollarSign },
  { path: "/profile", label: "Profile", icon: User },
];

// Sub-routes that get a back button header instead of being in the bottom nav
const SUB_ROUTES = ["/submit", "/profile", "/coach", "/pay-plan"];

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const navItems = isAdmin
    ? (user?.is_platform_owner ? [{ path: "/admin", label: "Platform", icon: Building2 }, ...adminNav] : adminNav)
    : userNav;

  const tabRoots = navItems.map((n) => n.path);
  const { activeTab, handleTabPress } = useTabHistory(tabRoots);

  const isSubRoute = SUB_ROUTES.includes(pathname);
  const subRouteLabel = navItems.find((n) => n.path === pathname)?.label || "Back";

  return (
    <div
      className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col"
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      {/* Desktop top nav */}
      <nav className="hidden sm:block bg-white dark:bg-slate-800 border-b dark:border-slate-700 sticky top-0 z-20 shadow-sm select-none">
        <div className="max-w-3xl mx-auto px-4 flex items-center gap-1 h-14">
          <span className="font-black text-base mr-4 dark:text-white">DailyCheckout</span>
          {navItems.filter((n) => n.path !== "/profile").map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all select-none ${
                pathname === path
                  ? "bg-black text-white dark:bg-white dark:text-black"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
            </Link>
          ))}
          <Link
            to="/profile"
            className={`ml-auto flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all select-none ${
              pathname === "/profile"
                ? "bg-black text-white dark:bg-white dark:text-black"
                : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
            }`}
          >
            <User className="w-4 h-4" />
            <span>{(user?.salesperson_name || user?.full_name)?.split(" ")[0] || "Me"}</span>
          </Link>
        </div>
      </nav>

      {/* Mobile top header */}
      <header
        className="sm:hidden bg-white dark:bg-slate-800 border-b dark:border-slate-700 sticky top-0 z-20 shadow-sm flex items-center h-12 px-2 select-none"
        style={{ paddingTop: "env(safe-area-inset-top)" }}
      >
        {isSubRoute ? (
          <>
            {/* 44px touch target for back button */}
            <button
              onClick={() => navigate(-1)}
              className="flex items-center gap-1 text-slate-600 dark:text-slate-300 font-semibold text-sm min-h-[44px] min-w-[44px] px-2"
            >
              <ChevronLeft className="w-5 h-5" />
              Back
            </button>
            <span className="absolute left-1/2 -translate-x-1/2 font-black text-sm dark:text-white">{subRouteLabel}</span>
          </>
        ) : (
          <span className="font-black text-base dark:text-white px-2">DailyCheckout</span>
        )}
      </header>

      {/* Main content */}
      <main
        className="max-w-3xl mx-auto w-full px-4 py-6 flex-1"
        style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 5rem)" }}
      >
        <PageTransition key={pathname}>
          <Outlet />
        </PageTransition>
      </main>

      {/* Footer links */}
      <footer className="hidden sm:block border-t bg-white dark:bg-slate-800 py-3">
        <div className="max-w-3xl mx-auto px-4 flex items-center gap-4 text-xs text-slate-400">
          <span className="font-black text-slate-600 dark:text-slate-300">DailyCheckout</span>
          <Link to="/about" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">About</Link>
          <Link to="/contact" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Contact</Link>
        </div>
      </footer>

      {/* Mobile bottom tab bar */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t dark:border-slate-700 select-none"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex">
          {navItems.map(({ path, label, icon: Icon }) => {
            const active = activeTab === path;
            return (
              <button
                key={path}
                onClick={() => handleTabPress(path)}
                // Meets 44px minimum touch target per WCAG / Apple HIG
                className={`flex-1 flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-xs font-semibold transition-colors ${
                  active
                    ? "text-black dark:text-white"
                    : "text-slate-400 dark:text-slate-500"
                }`}
              >
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span className="text-[10px]">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}