import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Bot,
  GraduationCap,
  BookOpen,
  ClipboardCheck,
  Layers,
  TrendingUp,
  UserCircle,
  ShieldCheck,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useState, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { UserButton } from '@clerk/react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { LearnAiLogo } from '../ui/LearnAiLogo';
import { CommandSearch } from '../command-search';
import { Dock } from '../dock';

const navItems = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/app/tutor', label: 'AI Tutor', icon: Bot },
  { to: '/app/courses', label: 'Courses', icon: GraduationCap },
  { to: '/app/books', label: 'Books Library', icon: BookOpen },
  { to: '/app/quizzes', label: 'Quizzes', icon: ClipboardCheck },
  { to: '/app/flashcards', label: 'Flashcards', icon: Layers },
  { to: '/app/progress', label: 'Progress', icon: TrendingUp },
  { to: '/app/profile', label: 'Profile', icon: UserCircle },
];

export function AppShell() {
  const { user, logout } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const visibleNavItems =
    user?.role === 'admin'
      ? [...navItems, { to: '/app/admin', label: 'Admin Panel', icon: ShieldCheck }]
      : navItems;

  const commandItems = useMemo(
    () =>
      visibleNavItems.map((item, idx) => {
        const Icon = item.icon;
        return {
          id: item.to,
          title: item.label,
          section: item.to === '/app/admin' ? 'Administration' : 'Study Workspace',
          icon: <Icon className="w-4 h-4" />,
          shortcut: idx < 8 ? `⌘${idx + 1}` : undefined,
          action: () => navigate(item.to),
        };
      }),
    [visibleNavItems, navigate]
  );

  const dockItems = useMemo(
    () =>
      visibleNavItems.slice(0, 7).map((item) => {
        const Icon = item.icon;
        return {
          id: item.to,
          label: item.label,
          Icon: (props) => <Icon {...props} />,
          onClick: () => navigate(item.to),
        };
      }),
    [visibleNavItems, navigate]
  );

  const activeDockId = visibleNavItems.find(
    (item) =>
      location.pathname === item.to ||
      (item.to !== '/app/dashboard' && location.pathname.startsWith(`${item.to}/`))
  )?.to;

  const handleLogout = async () => {
    await logout();
    addToast('Signed out securely.', 'info');
    navigate('/');
  };

  return (
    <div className="min-h-screen flex bg-[#100d10] text-[#fff8ed]">
      {/* Desktop Exuvia Liquid-Glass Sidebar */}
      <aside className="hidden lg:flex flex-col w-72 p-4 shrink-0">
        <div className="liquid-glass-strong glass-control rounded-[28px] h-[calc(100vh-2rem)] sticky top-4 p-5 flex flex-col">
          <div className="px-1 pb-5 border-b border-dashed border-white/15">
            <LearnAiLogo showSubtitle />
          </div>

          <nav className="flex-1 py-5 space-y-1.5 overflow-y-auto">
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const isActive =
                location.pathname === item.to ||
                (item.to !== '/app/dashboard' && location.pathname.startsWith(`${item.to}/`));

              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className="relative flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-colors"
                >
                  {isActive && (
                    <motion.div
                      layoutId="activeSidebarPill"
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      className="absolute inset-0 rounded-2xl liquid-pill-ice"
                    />
                  )}
                  <Icon
                    className={`w-4 h-4 shrink-0 relative z-10 transition-colors ${
                      isActive ? 'text-[#fa4f43]' : 'text-[#c5b9b8]'
                    }`}
                  />
                  <span
                    className={`relative z-10 ${
                      isActive ? 'text-[#10181e] font-semibold' : 'text-[#fff8ed]/85 hover:text-[#fff8ed]'
                    }`}
                  >
                    {item.label}
                  </span>
                </NavLink>
              );
            })}
          </nav>

          <div className="pt-4 border-t border-dashed border-white/15 space-y-3">
            <div className="flex items-center gap-3 px-2">
              <UserButton />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-[#fff8ed] truncate">{user?.name}</p>
                <p className="text-xs text-[#c5b9b8] truncate">{user?.email}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider text-[#ff8f85] bg-[#fa4f43]/12 border border-[#fa4f43]/35 hover:bg-[#fa4f43]/22 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              Sign Out
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-[#0c050be0] backdrop-blur-md"
              onClick={() => setSidebarOpen(false)}
            />
            <motion.div
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="relative w-72 max-w-[85vw] liquid-glass-strong h-full p-5 flex flex-col z-10 border-r border-white/15"
            >
              <div className="flex items-center justify-between pb-4 border-b border-dashed border-white/15">
                <LearnAiLogo compact />
                <button onClick={() => setSidebarOpen(false)} className="p-1.5 rounded-xl hover:bg-white/10">
                  <X className="w-5 h-5 text-[#fff8ed]" />
                </button>
              </div>
              <nav className="flex-1 py-4 space-y-1.5 overflow-y-auto">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <NavLink
                      key={item.to}
                      to={item.to}
                      onClick={() => setSidebarOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-medium ${
                          isActive
                            ? 'liquid-pill-ice font-semibold'
                            : 'text-[#fff8ed]/85 hover:bg-white/10'
                        }`
                      }
                    >
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </NavLink>
                  );
                })}
              </nav>
              <button
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 px-3 py-2.5 rounded-full text-xs font-semibold uppercase tracking-wider text-[#ff8f85] bg-[#fa4f43]/12 border border-[#fa4f43]/35"
              >
                <LogOut className="w-4 h-4" /> Sign Out
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 p-3">
          <div className="liquid-glass-strong glass-control rounded-2xl px-4 py-3 flex items-center justify-between">
            <button
              onClick={() => setSidebarOpen(true)}
              className="p-2 rounded-xl hover:bg-white/10 text-[#fff8ed]"
              aria-label="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <LearnAiLogo compact />
            <UserButton />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto space-y-6">
          <div className="hidden lg:flex items-center justify-between gap-4">
            <div className="w-72">
              <CommandSearch items={commandItems} placeholder="Jump anywhere..." />
            </div>
            <Dock items={dockItems} activeId={activeDockId} />
          </div>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
