import { useState } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Brain, DollarSign, User, ChevronLeft, Users, Target, Building2, Home, MoreHorizontal, Car, Store } from "lucide-react";
import { useAuth } from "@/lib/AuthContext";
import PageTransition from "@/components/PageTransition";
import { useTabHistory } from "@/hooks/useTabHistory";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";

const TAGLINE = "Know the numbers. Make the move.";

// Manager main tabs (mobile bottom nav)
const adminMain = [
  { path: "/", label: "Floor", icon: LayoutDashboard },
  { path: "/submit", label: "Checkout", icon: ClipboardList },
  { path: "/attack-plans", label: "Plans", icon: Target },
  { path: "/team", label: "Team", icon: Users },
];
// Manager overflow (More sheet)
const adminMore = [
  { path: "/coach", label: "Coaching", icon: Brain },
  { path: "/business", label: "Business", icon: Store },
  { path: "/commissions", label: "Money", icon: DollarSign },
  { path: "/profile", label: "Profile", icon: User },
];

const userNav = [
  { path: "/my-dashboard", label: "Home", icon: Home },
  { path: "/submit", label: "Checkout", icon: ClipboardList },
  { path: "/commissions", label: "Money", icon: DollarSign },
  { path: "/profile", label: "Profile", icon: User },
];

// Sub-routes that get a back button header instead of being in the bottom nav
const SUB_ROUTES = ["/submit", "/profile", "/pay-plan"];

export default function Layout() {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAdmin = user?.role === "admin";
  const isPilot = typeof window !== "undefined" && sessionStorage.getItem("drivemetric_access_mode") === "pilot";
  const [moreOpen, setMoreOpen] = useState(false);

  const mainNav = isAdmin ? adminMain : userNav;
  const moreNav = isAdmin ? (user?.is_platform_owner ? [{ path: "/admin", label: "Platform", icon: Building2 }, ...adminMore] : adminMore) : [];
  // Desktop shows everything in one row
  const desktopNav = isAdmin ? [...adminMain, ...moreNav] : userNav;

  const tabRoots = mainNav.map((n) => n.path);
  const { activeTab, handleTabPress } = useTabHistory(tabRoots);

  const isSubRoute = SUB_ROUTES.includes(pathname);
  const subRouteLabel = [...mainNav, ...moreNav].find((n) => n.path === pathname)?.label || "Back";

  const go = (path) => { setMoreOpen(false); handleTabPress(path); };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex flex-col" style={{ paddingTop: "env(safe-area-inset-top)" }}>
      {/* Desktop top nav */}
      <nav className="hidden sm:block bg-white dark:bg-slate-800 border-b dark:border-slate-700 sticky top-0 z-20 shadow-sm select-none">
        <div className="max-w-3xl mx-auto px-4 flex items-center gap-1 h-14">
          <div className="flex flex-col mr-4 leading-none">
            <div className="flex items-center gap-2">
              <span className="font-black text-base dark:text-white tracking-tight">DriveMetric</span>
              {isPilot && <span className="text-[9px] font-black tracking-wider rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200 px-2 py-0.5">PILOT</span>}
            </div>
            <span className="text-[9px] text-slate-400 font-semibold uppercase tracking-wider hidden lg:block">{TAGLINE}</span>
          </div>
          {desktopNav.filter((n) => n.path !== "/profile").map(({ path, label, icon: Icon }) => (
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
          <div className="flex flex-col leading-none px-2">
            <div className="flex items-center gap-2">
              <span className="font-black text-base dark:text-white tracking-tight">DriveMetric</span>
              {isPilot && <span className="text-[8px] font-black tracking-wider rounded-full bg-cyan-50 text-cyan-700 border border-cyan-200 px-1.5 py-0.5">PILOT</span>}
            </div>
            <span className="text-[8px] text-slate-400 font-semibold uppercase tracking-wider">{TAGLINE}</span>
          </div>
        )}
      </header>

      {/* Main content */}
      <main className="max-w-3xl mx-auto w-full px-4 py-6 flex-1" style={{ paddingBottom: "calc(env(safe-area-inset-bottom) + 5rem)" }}>
        <PageTransition key={pathname}>
          <Outlet />
        </PageTransition>
      </main>

      {/* Footer links */}
      <footer className="hidden sm:block border-t bg-white dark:bg-slate-800 py-3">
        <div className="max-w-3xl mx-auto px-4 flex items-center gap-4 text-xs text-slate-400">
          <div className="leading-none">
            <span className="font-black text-slate-600 dark:text-slate-300">DriveMetric</span>
            <span className="ml-2 text-slate-400">· {TAGLINE}</span>
          </div>
          <Link to="/about" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">About</Link>
          <Link to="/contact" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Support</Link>
          <Link to="/privacy" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Privacy</Link>
          <Link to="/terms" className="hover:text-slate-700 dark:hover:text-slate-200 transition-colors">Terms</Link>
        </div>
      </footer>

      {/* Mobile bottom tab bar */}
      <nav
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 bg-white dark:bg-slate-800 border-t dark:border-slate-700 select-none"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex">
          {mainNav.map(({ path, label, icon: Icon }) => {
            const active = activeTab === path;
            return (
              <button
                key={path}
                onClick={() => handleTabPress(path)}
                className="flex-1 flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-xs font-semibold transition-colors"
                style={active ? { color: "hsl(var(--accent))" } : { color: "hsl(var(--muted-foreground))" }}
              >
                <Icon className={`w-5 h-5 ${active ? "stroke-[2.5]" : ""}`} />
                <span className="text-[10px]">{label}</span>
              </button>
            );
          })}
          {isAdmin && (
            <button
              onClick={() => setMoreOpen(true)}
              className="flex-1 flex flex-col items-center justify-center min-h-[44px] gap-0.5 text-xs font-semibold text-slate-400 dark:text-slate-500"
            >
              <MoreHorizontal className="w-5 h-5" />
              <span className="text-[10px]">More</span>
            </button>
          )}
        </div>
      </nav>

      {/* Manager "More" sheet */}
      <Sheet open={moreOpen} onOpenChange={setMoreOpen}>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader>
            <SheetTitle className="text-center">More</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-8 space-y-1">
            {moreNav.map(({ path, label, icon: Icon }) => (
              <button
                key={path}
                onClick={() => go(path)}
                className="w-full flex items-center gap-3 px-4 py-3.5 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-left"
              >
                <Icon className="w-5 h-5 text-slate-500" />
                {label}
              </button>
            ))}
          </div>
        </SheetContent>
      </Sheet>
    </div>
  );
}