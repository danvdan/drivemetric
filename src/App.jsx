import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { ThemeProvider } from '@/lib/ThemeProvider'
import { queryClientInstance } from '@/lib/query-client'
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import { base44 } from '@/api/base44Client';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import ScrollToTop from './components/ScrollToTop';\nimport { isAndroidPlayDistribution } from './lib/androidDistribution';
// Add page imports here
import { lazy, Suspense } from 'react';
import Layout from './components/Layout';
import AutoLinkMember from './components/AutoLinkMember';
import AccessGate from './components/AccessGate';
import CheckoutSuccess from './pages/CheckoutSuccess';
import CheckoutCancel from './pages/CheckoutCancel';
import JoinDealership from './components/JoinDealership';
const TeamManagement = lazy(() => import('./pages/TeamManagement'));
const AttackPlanBoard = lazy(() => import('./pages/AttackPlanBoard'));
const PlatformDashboard = lazy(() => import('./pages/PlatformDashboard'));

// Eagerly loaded (needed before auth resolves)
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import OAuthConsent from './pages/OAuthConsent';

// Lazily loaded routes (split into separate chunks)
const Dashboard = lazy(() => import('./pages/Dashboard'));
const SubmissionForm = lazy(() => import('./pages/SubmissionForm'));
const CoachDashboard = lazy(() => import('./pages/CoachDashboard'));
const Commissions = lazy(() => import('./pages/Commissions'));
const PayPlanAdmin = lazy(() => import('./pages/PayPlanAdmin'));
const MyStats = lazy(() => import('./pages/MyStats'));
const BusinessProfile = lazy(() => import('./pages/BusinessProfile'));
const Profile = lazy(() => import('./pages/Profile'));
const About = lazy(() => import('./pages/About'));
const Contact = lazy(() => import('./pages/Contact'));
const Landing = lazy(() => import('./pages/Landing'));
const Privacy = lazy(() => import('./pages/Privacy'));
const Terms = lazy(() => import('./pages/Terms'));

function PageLoader() {
  return (
    <div className="flex items-center justify-center min-h-[40vh]">
      <div className="w-7 h-7 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin" />
    </div>
  );
}

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, navigateToLogin, user, setUser } = useAuth();\n  const isPlayStore = isAndroidPlayDistribution();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex flex-col items-center justify-center gap-6 bg-white">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
        <button
          onClick={() => { base44.auth.logout(); window.location.reload(); }}
          className="text-xs text-slate-400 underline hover:text-slate-600"
        >
          Taking too long? Sign out
        </button>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    }
    // auth_required or any other error → show login routes
  }

  // Public product front door + authentication routes.
  if (!user) {
    return (
      <Routes>
        <Route path="/" element={isPlayStore ? <Navigate to="/login" replace /> : <Suspense fallback={<PageLoader />}><Landing /></Suspense>} />
        <Route path="/privacy" element={<Suspense fallback={<PageLoader />}><Privacy /></Suspense>} />
        <Route path="/terms" element={<Suspense fallback={<PageLoader />}><Terms /></Suspense>} />
        <Route path="/oauth/consent" element={<OAuthConsent />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="*" element={<Navigate to={isPlayStore ? "/login" : "/"} replace />} />
      </Routes>
    );
  }

  // Stripe checkout return routes (rendered before onboarding gating)
  if (typeof window !== 'undefined') {
    const p = window.location.pathname;
    if (p === '/checkout/success') return <CheckoutSuccess />;
    if (p === '/checkout/cancel') return <CheckoutCancel />;
  }

  // Legal pages remain accessible even if a newly authenticated user has not
  // finished onboarding yet.
  if (typeof window !== 'undefined') {
    const p = window.location.pathname;
    if (p === '/privacy') return <Suspense fallback={<PageLoader />}><Privacy /></Suspense>;
    if (p === '/terms') return <Suspense fallback={<PageLoader />}><Terms /></Suspense>;
  }

  // Anyone without a dealership → try to auto-link by verified email.
  // If there is no team match, AutoLinkMember sends them to paid onboarding
  // only when billing is enabled.
  if (!user.dealership_id) {
    return <AutoLinkMember user={user} setUser={setUser} />;
  }

  // Render the main app behind one centralized entitlement rule:
  // free pilot dealership OR active/trialing subscription.
  return (
    <AccessGate user={user}>
    <Routes>
      <Route path="/oauth/consent" element={<OAuthConsent />} />
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route path="/register" element={<Navigate to="/" replace />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/admin" element={user?.is_platform_owner ? <Suspense fallback={<PageLoader />}><PlatformDashboard /></Suspense> : <Navigate to="/" replace />} />
      <Route path="/privacy" element={<Suspense fallback={<PageLoader />}><Privacy /></Suspense>} />
      <Route path="/terms" element={<Suspense fallback={<PageLoader />}><Terms /></Suspense>} />
      <Route element={<Layout />}>
        <Route path="/" element={<Suspense fallback={<PageLoader />}>{user?.role === "admin" ? <Dashboard /> : <Navigate to="/my-dashboard" replace />}</Suspense>} />
        <Route path="/submit" element={<Suspense fallback={<PageLoader />}><SubmissionForm /></Suspense>} />
        <Route path="/coach" element={<Suspense fallback={<PageLoader />}>{user?.role === "admin" ? <CoachDashboard /> : <Navigate to="/my-dashboard" replace />}</Suspense>} />
        <Route path="/commissions" element={<Suspense fallback={<PageLoader />}><Commissions /></Suspense>} />
        <Route path="/pay-plan" element={<Suspense fallback={<PageLoader />}>{user?.role === "admin" ? <PayPlanAdmin /> : <Navigate to="/" replace />}</Suspense>} />
        <Route path="/my-dashboard" element={<Suspense fallback={<PageLoader />}><MyStats /></Suspense>} />
        <Route path="/team" element={<Suspense fallback={<PageLoader />}><TeamManagement /></Suspense>} />
        <Route path="/business" element={<Suspense fallback={<PageLoader />}><BusinessProfile /></Suspense>} />
        <Route path="/attack-plans" element={<Suspense fallback={<PageLoader />}>{user?.role === "admin" ? <AttackPlanBoard /> : <Navigate to="/" replace />}</Suspense>} />
        <Route path="/profile" element={<Suspense fallback={<PageLoader />}><Profile /></Suspense>} />
        <Route path="/Dashboard" element={<Navigate to="/" replace />} />
        <Route path="/MyDashboard" element={<Navigate to="/my-dashboard" replace />} />
        <Route path="/CoachDashboard" element={<Navigate to="/coach" replace />} />
        <Route path="/about" element={<Suspense fallback={<PageLoader />}><About /></Suspense>} />
        <Route path="/contact" element={<Suspense fallback={<PageLoader />}><Contact /></Suspense>} />
      </Route>
      <Route path="*" element={<PageNotFound />} />
    </Routes>
    </AccessGate>
  );
};


function App() {

  return (
    <ThemeProvider>
      <AuthProvider>
        <QueryClientProvider client={queryClientInstance}>
          <Router>
            <ScrollToTop />
            <AuthenticatedApp />
          </Router>
          <Toaster />
        </QueryClientProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App