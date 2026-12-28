/**
 * AbroadPath AI - Responsive Navigation Bar with Milestone Notifications
 * File: src/components/common/Navbar.tsx
 * Authoritative Reference: ORIGINAL_REQUEST.md (R1, R4, §Screens #6) & PROJECT.md
 */

import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../hooks/useNotifications';
import { DeleteDataModal } from './DeleteDataModal';
import {
  User as UserIcon,
  LogOut,
  Trash2,
  Bell,
  CheckCheck,
  Clock,
  ArrowRight,
  Search,
  GraduationCap,
  BookOpen,
  FileText,
  Compass,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { user, profile, error, loading, signInWithGoogle, signInWithMock, signOutUser, deleteMyData } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const location = useLocation();
  const navigate = useNavigate();

  const handleGoogleSignIn = async () => {
    try {
      await signInWithGoogle();
      if (!profile) {
        navigate('/onboarding');
      } else {
        navigate('/matches');
      }
    } catch {
      // Handled in AuthContext
    }
  };

  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [notifDropdownOpen, setNotifDropdownOpen] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [dismissedError, setDismissedError] = useState<string | null>(null);

  const navLinks = [
    { name: 'Matches', path: '/matches', icon: Compass },
    { name: 'Guides', path: '/countries', icon: BookOpen },
    { name: 'Tracker', path: '/tracker', icon: Clock },
    { name: 'Planner', path: '/letter-helper', icon: FileText },
  ];

  const isActive = (path: string) => {
    if (path === '/matches') return location.pathname === '/matches';
    if (path === '/countries') return location.pathname.startsWith('/countries');
    if (path === '/tracker') return location.pathname.startsWith('/tracker');
    if (path === '/letter-helper') return location.pathname.startsWith('/letter-helper');
    return location.pathname === path;
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/matches?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      navigate('/matches');
    }
  };

  const handleDeleteData = async () => {
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await deleteMyData();
      setShowDeleteModal(false);
      navigate('/', { state: { dataDeleted: true } });
    } catch (err) {
      console.error('Delete data error:', err);
      setDeleteError('Your data could not be fully deleted, so some of it may still be stored. Check your connection and try again.');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <nav className="frosted sticky top-0 z-40 border-b border-black/5 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:h-16 sm:px-6">
          <Link to="/" className="flex shrink-0 items-center gap-2.5 text-ink hover:text-ink">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-tint text-white">
              <GraduationCap className="h-5 w-5" />
            </span>
            <span className="text-base font-semibold tracking-tight">CareerGoals</span>
          </Link>

          <div className="hidden items-center gap-1 lg:flex">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                    active ? 'bg-tint-soft text-tint' : 'text-muted hover:bg-fill hover:text-ink'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
              <form onSubmit={handleSearchSubmit} role="search" className="relative hidden xl:block">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted" />
                <input
                  type="search"
                  aria-label="Search universities"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search universities"
                  className="w-52 rounded-full bg-fill py-2 pl-9 pr-3 text-xs text-ink"
                />
              </form>

              {user ? (
                <>
                  <div className="relative">
                    <button
                      onClick={() => {
                        setNotifDropdownOpen(!notifDropdownOpen);
                        setUserDropdownOpen(false);
                      }}
                      className="relative flex h-11 w-11 items-center justify-center rounded-full text-ink hover:bg-fill"
                      aria-label={`Reminders${unreadCount > 0 ? `, ${unreadCount} unread` : ''}`}
                      aria-expanded={notifDropdownOpen}
                    >
                      <Bell className="h-5 w-5" />
                      {unreadCount > 0 && (
                        <span className="absolute right-1.5 top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-rose-600 px-1 text-2xs font-semibold text-white">
                          {unreadCount > 9 ? '9+' : unreadCount}
                        </span>
                      )}
                    </button>

                    {/* Interactive Dropdown List */}
                    {notifDropdownOpen && (
                      <div
                        className="origin-top-right absolute right-0 mt-2 w-[min(92vw,24rem)] rounded-2xl shadow-float bg-white ring-1 ring-black ring-opacity-5 divide-y divide-slate-100 z-50 overflow-hidden"
                        onMouseLeave={() => setNotifDropdownOpen(false)}
                      >
                        <div className="px-4 py-3 flex items-center justify-between bg-slate-50">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900">Milestone Reminders</span>
                            {unreadCount > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full text-2xs font-bold bg-[#ecfdf3] text-[#027a48]">
                                {unreadCount} new
                              </span>
                            )}
                          </div>
                          {unreadCount > 0 && (
                            <button
                              onClick={markAllAsRead}
                              className="text-2xs font-semibold text-tint hover:text-tint-dark flex items-center gap-1"
                            >
                              <CheckCheck className="w-3.5 h-3.5" />
                              <span>Mark all read</span>
                            </button>
                          )}
                        </div>

                        <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                          {notifications.length === 0 ? (
                            <div className="p-6 text-center text-xs text-slate-500 space-y-1">
                              <Clock className="w-6 h-6 text-slate-400 mx-auto" />
                              <p className="font-semibold text-slate-700">No active reminders</p>
                              <p>Apply to programs in the Tracker to initiate +1, +3, +7 day check-ins.</p>
                            </div>
                          ) : (
                            notifications.map((n) => (
                              <div
                                key={n.id}
                                onClick={() => markAsRead(n.id)}
                                className={`p-3.5 text-xs transition-colors cursor-pointer ${
                                  !n.read ? 'bg-tint-soft/50 hover:bg-tint-soft' : 'hover:bg-slate-50'
                                }`}
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-1.5">
                                    {!n.read && (
                                      <span className="w-2 h-2 rounded-full bg-tint shrink-0" />
                                    )}
                                    <span className="font-bold text-slate-900">
                                      Day +{n.dayInterval || 1} Follow-Up
                                    </span>
                                  </div>
                                  <span className="text-2xs text-slate-400">
                                    {new Date(n.createdAt).toLocaleDateString()}
                                  </span>
                                </div>
                                <p className="text-slate-600 mt-1 leading-relaxed pl-3.5">{n.message}</p>
                              </div>
                            ))
                          )}
                        </div>

                        <div className="p-2.5 bg-slate-50 text-center border-t border-slate-100">
                          <Link
                            to="/tracker"
                            onClick={() => setNotifDropdownOpen(false)}
                            className="text-xs font-bold text-ink hover:text-tint inline-flex items-center gap-1"
                          >
                            <span>Open Application Tracker</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <button
                      onClick={() => {
                        setUserDropdownOpen(!userDropdownOpen);
                        setNotifDropdownOpen(false);
                      }}
                      className="flex h-11 items-center gap-2 rounded-full px-1.5 text-sm hover:bg-fill"
                      aria-label="Account menu"
                      aria-expanded={userDropdownOpen}
                    >
                      {user.photoURL ? (
                        <img src={user.photoURL} alt="" className="h-8 w-8 shrink-0 rounded-full object-cover" />
                      ) : (
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-tint text-xs font-semibold text-white">
                          {(user.displayName || 'U').charAt(0).toUpperCase()}
                        </span>
                      )}
                      <span className="hidden max-w-[120px] truncate pr-1.5 font-medium text-ink sm:inline">
                        {(user.displayName || 'Student').split(' ')[0]}
                      </span>
                    </button>

                    {/* Profile Dropdown Menu */}
                    {userDropdownOpen && (
                      <div
                        className="origin-top-right absolute right-0 mt-2 w-64 rounded-2xl shadow-float bg-white ring-1 ring-black ring-opacity-5 divide-y divide-slate-100 z-50 overflow-hidden"
                        onMouseLeave={() => setUserDropdownOpen(false)}
                      >
                        <div className="px-4 py-3 bg-slate-50">
                          <p className="text-xs text-slate-500">Signed in as</p>
                          <p className="text-sm font-medium text-slate-900 truncate">
                            {user.email || user.displayName}
                          </p>
                          {user.isMock && (
                            <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-2xs bg-amber-100 text-amber-800 font-semibold">
                              Demo account
                            </span>
                          )}
                        </div>
                        <div className="py-1">
                          <Link
                            to="/onboarding"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center px-4 py-3 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <UserIcon className="w-4 h-4 mr-2 text-slate-400" />
                            Edit profile
                          </Link>
                          <Link
                            to="/tracker"
                            onClick={() => setUserDropdownOpen(false)}
                            className="flex items-center px-4 py-3 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <Clock className="w-4 h-4 mr-2 text-slate-400" />
                            Application tracker
                          </Link>
                        </div>
                        <div className="py-1">
                          <button
                            onClick={() => {
                              setUserDropdownOpen(false);
                              setShowDeleteModal(true);
                            }}
                            className="flex items-center w-full px-4 py-3 text-sm text-rose-600 hover:bg-rose-50 font-medium"
                          >
                            <Trash2 className="w-4 h-4 mr-2 text-rose-500" />
                            Delete my data
                          </button>
                          <button
                            onClick={() => {
                              setUserDropdownOpen(false);
                              signOutUser();
                            }}
                            className="flex items-center w-full px-4 py-3 text-sm text-slate-700 hover:bg-slate-50"
                          >
                            <LogOut className="w-4 h-4 mr-2 text-slate-400" />
                            Sign out
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <button
                    onClick={() => signInWithMock('standard')}
                    className="hidden rounded-full px-4 py-2 text-sm font-medium text-tint hover:bg-fill sm:block"
                  >
                    Try the demo
                  </button>
                  <button
                    onClick={handleGoogleSignIn}
                    disabled={loading}
                    className="inline-flex items-center gap-2 rounded-full border border-line bg-white px-4 py-2 text-sm font-semibold text-ink hover:bg-slate-50 disabled:opacity-60"
                    aria-label="Sign in with Google"
                  >
                  <svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z" />
                  </svg>
                    <span>Sign in</span>
                  </button>
                </>
              )}
          </div>
        </div>
      </nav>

      {/* Phone and tablet tab bar. Kept outside <nav>: its blur would otherwise trap fixed children. */}
      <nav
        aria-label="Main"
        className="frosted fixed inset-x-0 bottom-0 z-40 border-t border-black/5 pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <div className="mx-auto grid h-16 max-w-lg grid-cols-4">
          {navLinks.map(({ name, path, icon: Icon }) => {
            const active = isActive(path);
            return (
              <Link
                key={path}
                to={path}
                aria-current={active ? 'page' : undefined}
                className={`flex flex-col items-center justify-center gap-1 text-2xs font-medium ${
                  active ? 'text-tint' : 'text-muted hover:text-ink'
                }`}
              >
                <Icon className="h-6 w-6" strokeWidth={active ? 2.2 : 1.8} />
                <span>{name}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {error && error !== dismissedError && (
        <div
          role="alert"
          aria-live="assertive"
          className="fixed top-20 left-1/2 z-50 w-[min(92vw,36rem)] -translate-x-1/2 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 shadow-xl space-y-2"
        >
          <div className="flex items-start justify-between gap-2">
            <p className="font-medium text-xs leading-relaxed">{error}</p>
            <button
              onClick={() => setDismissedError(error)}
              className="text-rose-400 hover:text-rose-700 font-bold text-base leading-none p-1"
              aria-label="Dismiss error"
            >
              &times;
            </button>
          </div>
          <div className="pt-1 flex items-center gap-2">
            <button
              onClick={() => {
                setDismissedError(error);
                signInWithMock('standard');
                navigate('/matches');
              }}
              className="px-3 py-1.5 rounded-full bg-tint text-white hover:bg-tint-dark font-semibold text-xs"
            >
              Try the demo instead
            </button>
            <button
              onClick={() => setDismissedError(error)}
              className="px-3 py-1.5 rounded-md text-xs text-rose-700 hover:bg-rose-100 font-medium"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      {/* R4 "Delete My Data" Confirmation Modal */}
      <DeleteDataModal
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setDeleteError(null);
        }}
        onConfirm={handleDeleteData}
        isDeleting={isDeleting}
        error={deleteError}
      />
    </>
  );
};

export default Navbar;
