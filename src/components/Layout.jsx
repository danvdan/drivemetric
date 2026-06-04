import { Outlet, Link, useLocation } from "react-router-dom";
import { ClipboardList, LayoutDashboard, Brain, DollarSign } from "lucide-react";

const navItems = [
  { path: "/submit", label: "Daily Checkout", icon: ClipboardList },
  { path: "/", label: "Dashboard", icon: LayoutDashboard },
  { path: "/coach", label: "AI Coach", icon: Brain },
  { path: "/commissions", label: "Commissions", icon: DollarSign },
];

export default function Layout() {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b sticky top-0 z-10 shadow-sm">
        <div className="max-w-3xl mx-auto px-4 flex items-center gap-1 h-14">
          <span className="font-black text-base mr-4 hidden sm:block">DailyCheckout</span>
          {navItems.map(({ path, label, icon: Icon }) => (
            <Link
              key={path}
              to={path}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition-all ${
                pathname === path
                  ? "bg-black text-white"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </Link>
          ))}
        </div>
      </nav>
      <main className="max-w-3xl mx-auto px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}