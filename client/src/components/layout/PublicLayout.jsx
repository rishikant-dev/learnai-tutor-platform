import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { Menu, X, Heart, ArrowUpRight } from 'lucide-react';
import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { LearnAiLogo } from '../ui/LearnAiLogo';

export function PublicLayout() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const navLinks = [
    { to: '/', label: 'HOME' },
    { to: '/reviews', label: 'REVIEWS' },
    { to: '/contact', label: 'CONTACT' },
    { to: '/terms', label: 'TERMS' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#100d10] text-[#fff8ed]">
      {/* Exuvia Floating Liquid-Glass Top Navigation */}
      <header
        className={`z-40 px-4 sm:px-10 py-4 ${
          isLanding
            ? 'fixed top-0 left-0 right-0'
            : 'sticky top-0 bg-[#100d10]/75 backdrop-blur-xl border-b border-white/10'
        }`}
      >
        <nav className="max-w-[1260px] mx-auto flex items-center justify-between gap-4">
          <Link to="/" className="liquid-pill glass-control rounded-full px-4 py-2">
            <LearnAiLogo compact />
          </Link>

          {/* Center Frosted Capsule Nav Pill (Signature Exuvia Top Nav) */}
          <div className="hidden md:flex items-center gap-1 liquid-pill glass-control rounded-full p-1.5">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `px-4 py-1.5 rounded-full text-[12px] font-medium tracking-[0.06em] uppercase transition-all ${
                    isActive
                      ? 'liquid-pill-ice font-semibold'
                      : 'text-[#fff8ed]/85 hover:text-[#fff8ed] hover:bg-white/10'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden md:flex items-center gap-2.5">
            {user ? (
              <Link
                to="/app/dashboard"
                className="circle-btn-teal glass-control pl-5 pr-2 py-1.5 rounded-full text-[12px] font-medium tracking-[0.06em] uppercase inline-flex items-center gap-3"
              >
                <span>Dashboard</span>
                <span className="w-7 h-7 rounded-full liquid-pill-ice flex items-center justify-center">
                  <ArrowUpRight className="w-3.5 h-3.5 text-[#10181e]" />
                </span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="liquid-pill glass-control px-5 py-2.5 rounded-full text-[12px] font-medium tracking-[0.06em] uppercase"
                >
                  Sign In
                </Link>
                <Link
                  to="/signup"
                  className="liquid-btn-primary glass-control px-5 py-2.5 rounded-full text-[12px] tracking-[0.06em] uppercase inline-flex items-center gap-1.5"
                >
                  <span>Start Free</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden liquid-pill glass-control p-2.5 rounded-full text-[#fff8ed]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </nav>

        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="md:hidden max-w-[1260px] mx-auto mt-3 rounded-3xl liquid-glass-strong glass-control p-5 space-y-2"
            >
              {navLinks.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `block px-4 py-2.5 rounded-xl text-xs font-medium tracking-[0.1em] uppercase ${
                      isActive ? 'liquid-pill-ice' : 'text-[#fff8ed] hover:bg-white/10'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <div className="pt-3 border-t border-white/15 flex gap-2">
                {user ? (
                  <Link
                    to="/app/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="w-full text-center liquid-btn-primary py-2.5 rounded-full text-xs uppercase tracking-wider"
                  >
                    Dashboard
                  </Link>
                ) : (
                  <>
                    <Link
                      to="/login"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 text-center liquid-pill py-2.5 rounded-full text-xs font-medium uppercase tracking-wider"
                    >
                      Sign In
                    </Link>
                    <Link
                      to="/signup"
                      onClick={() => setMobileOpen(false)}
                      className="flex-1 text-center liquid-btn-primary py-2.5 rounded-full text-xs uppercase tracking-wider"
                    >
                      Start Free
                    </Link>
                  </>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      <main className={isLanding ? 'flex-1' : 'flex-1 py-12 px-5 sm:px-10'}>
        <Outlet />
      </main>

      {/* Exuvia Obsidian Editorial Footer */}
      <footer className="bg-[#0c0d0e] text-[#fff8ed] pt-16 pb-8 px-5 sm:px-10 border-t border-white/12">
        <div className="max-w-[1220px] mx-auto space-y-12">
          <div className="grid md:grid-cols-12 gap-8 items-start">
            <div className="md:col-span-4 space-y-3">
              <LearnAiLogo showSubtitle />
              <p className="text-xs text-[#c5b9b8] max-w-xs leading-relaxed">
                Page-cited AI tutoring, university-verified courses, and active-recall optical study instruments.
              </p>
            </div>

            <div className="md:col-span-4 md:border-l md:border-dashed md:border-white/15 md:pl-8 grid grid-cols-2 gap-y-3 gap-x-6 exuvia-label text-[#c5b9b8]">
              <Link to="/" className="hover:text-[#fff8ed] transition-colors">Home</Link>
              <Link to="/reviews" className="hover:text-[#fff8ed] transition-colors">Reviews</Link>
              <Link to="/contact" className="hover:text-[#fff8ed] transition-colors">Contact</Link>
              <Link to="/terms" className="hover:text-[#fff8ed] transition-colors">Terms</Link>
            </div>

            <div className="md:col-span-4 md:border-l md:border-dashed md:border-white/15 md:pl-8 grid grid-cols-2 gap-y-3 gap-x-6 exuvia-label text-[#c5b9b8]">
              <Link to="/login" className="hover:text-[#fff8ed] transition-colors">Sign In</Link>
              <Link to="/signup" className="hover:text-[#fff8ed] transition-colors">Start Free</Link>
              <span className="col-span-2 normal-case tracking-normal text-xs text-[#c5b9b8]/80">
                support@learnai.local
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-white/12">
            <p className="text-xs text-[#c5b9b8]">
              © {new Date().getFullYear()} Learn AI. Built with Clerk, OpenAI &amp; PostgreSQL.
            </p>
            <div className="flex items-center gap-2.5">
              {['AI', 'DOCS', 'UNI', 'QUIZ'].map((tag) => (
                <Link
                  key={tag}
                  to="/signup"
                  className="w-9 h-9 rounded-full liquid-pill flex items-center justify-center text-[10px] font-bold hover:border-[#fa4f43]"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-white/10 text-center text-xs text-[#c5b9b8] flex items-center justify-center gap-1.5">
            <Heart className="w-3.5 h-3.5 text-[#fa4f43] fill-[#fa4f43]" />
            <span className="underline decoration-white/25">
              Crafted for deep, verifiable learning
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}
