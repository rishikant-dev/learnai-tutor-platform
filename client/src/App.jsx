import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { AmbientBackground } from './components/ui/GlassUI';
import { PublicLayout } from './components/layout/PublicLayout';
import { AppShell } from './components/layout/AppShell';

import { LandingPage } from './pages/public/LandingPage';
import { ReviewsPage } from './pages/public/ReviewsPage';
import { ContactPage } from './pages/public/ContactPage';
import { TermsPage } from './pages/public/TermsPage';
import { LoginPage } from './pages/public/LoginPage';
import { SignupPage } from './pages/public/SignupPage';

import { DashboardPage } from './pages/app/DashboardPage';
import { TutorPage } from './pages/app/TutorPage';
import { CoursesPage } from './pages/app/CoursesPage';
import { CourseDetailPage } from './pages/app/CourseDetailPage';
import { BooksPage } from './pages/app/BooksPage';
import { BookReaderPage } from './pages/app/BookReaderPage';
import { QuizzesPage } from './pages/app/QuizzesPage';
import { FlashcardsPage } from './pages/app/FlashcardsPage';
import { ProgressPage } from './pages/app/ProgressPage';
import { ProfilePage } from './pages/app/ProfilePage';
import { AdminPage } from './pages/app/AdminPage';

function ProtectedRoute({ children }) {
  const { isSignedIn, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen bg-[#100d10] flex flex-col items-center justify-center gap-3 text-[#c5b9b8] text-sm font-medium">
        <div className="w-7 h-7 rounded-full border-2 border-white/20 border-t-[#fa4f43] animate-spin" />
        <span className="exuvia-label">VERIFYING CLERK SESSION...</span>
      </div>
    );
  }
  if (!isSignedIn) {
    return <Navigate to="/login" replace />;
  }
  return children;
}

function GuestOnlyRoute({ children }) {
  const { isSignedIn, loading } = useAuth();
  if (loading) return null;
  if (isSignedIn) return <Navigate to="/app/dashboard" replace />;
  return children;
}

function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user || user.role !== 'admin') {
    return <Navigate to="/app/dashboard" replace />;
  }
  return children;
}

function AnimatedRoutes() {
  const location = useLocation();
  return (
    <AnimatePresence mode="wait">
      <Routes location={location} key={location.pathname}>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<LandingPage />} />
          <Route path="/reviews" element={<ReviewsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route
            path="/login/*"
            element={
              <GuestOnlyRoute>
                <LoginPage />
              </GuestOnlyRoute>
            }
          />
          <Route
            path="/signup/*"
            element={
              <GuestOnlyRoute>
                <SignupPage />
              </GuestOnlyRoute>
            }
          />
        </Route>

        <Route
          path="/app"
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="/app/dashboard" replace />} />
          <Route path="dashboard" element={<DashboardPage />} />
          <Route path="tutor" element={<TutorPage />} />
          <Route path="courses" element={<CoursesPage />} />
          <Route path="courses/:id" element={<CourseDetailPage />} />
          <Route path="books" element={<BooksPage />} />
          <Route path="books/:id" element={<BookReaderPage />} />
          <Route path="quizzes" element={<QuizzesPage />} />
          <Route path="flashcards" element={<FlashcardsPage />} />
          <Route path="progress" element={<ProgressPage />} />
          <Route path="profile" element={<ProfilePage />} />
          <Route
            path="admin"
            element={
              <AdminRoute>
                <AdminPage />
              </AdminRoute>
            }
          />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </AnimatePresence>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AmbientBackground />
          <AnimatedRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
