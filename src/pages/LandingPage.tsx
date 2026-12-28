/**
 * AbroadPath AI - Landing Page
 * File: src/pages/LandingPage.tsx
 * Authoritative Reference: ORIGINAL_REQUEST.md (R1, R4) & PROJECT.md
 */

import React, { useState, useEffect, useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCatalog } from '../hooks/useCatalog';
import { loadApplications } from '../services/applicationStore';
import { Application } from '../types';
import ApplicationStatusCard from '../ApplicationStatusCard';
import { ArrowRight, CalendarCheck, Compass, FileText, Lock } from 'lucide-react';

const STEPS = [
  {
    title: 'See where you fit',
    text: 'Add your grades, test scores and budget. Each programme shows what you meet, what is close and what is missing.',
    path: '/matches',
    icon: Compass,
  },
  {
    title: 'Plan your statement',
    text: 'Get the questions, word limits and rules for your programme, then check your own draft. We never write it for you.',
    path: '/letter-helper',
    icon: FileText,
  },
  {
    title: 'Track every application',
    text: 'Keep deadlines, notes and results in one place, with reminders 1, 3 and 7 days after you apply.',
    path: '/tracker',
    icon: CalendarCheck,
  },
];

export const LandingPage: React.FC = () => {
  const { user, profile, signInWithGoogle, signInWithMock, loading, error } = useAuth();
  const { universities } = useCatalog();
  const navigate = useNavigate();
  const dataDeleted = Boolean((useLocation().state as { dataDeleted?: boolean } | null)?.dataDeleted);

  const [authError, setAuthError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [userApplications, setUserApplications] = useState<Application[]>([]);

  // Fetch real tracker applications for logged in / mock user
  useEffect(() => {
    let isMounted = true;
    if (!user) {
      setUserApplications([]);
      return;
    }

    const loadApps = async () => {
      try {
        const apps = await loadApplications(user);
        if (isMounted) {
          setUserApplications(apps);
        }
      } catch (err) {
        console.warn('[LandingPage] Failed to fetch applications:', err);
      }
    };

    loadApps();
    return () => {
      isMounted = false;
    };
  }, [user]);

  // Signed-in students see their latest applications; everyone else sees real catalog entries
  const card = useMemo(() => {
    const recent = [...userApplications]
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .slice(0, 3);
    if (recent.length > 0) {
      return {
        title: 'Your applications',
        items: recent.map((app) => {
          const univ = universities.find((u) => u.id === app.universityId);
          return {
            id: app.id,
            countryId: univ?.countryId,
            university: univ?.name ?? app.universityId,
            programme: univ?.program ?? '',
            status: app.status === 'accepted' ? ('verified' as const) : ('progress' as const),
            label: app.status.charAt(0).toUpperCase() + app.status.slice(1),
          };
        }),
      };
    }
    const examples = ['heidelberg_dcs', 'tcd_cs', 'manchester_acs'].flatMap((id) => {
      const univ = universities.find((u) => u.id === id);
      return univ?.lastChecked ? [univ] : [];
    });
    return {
      title: 'From our verified catalog',
      note: 'Tap a university to open the official page it was checked against.',
      items: examples.map((univ) => ({
        id: univ.id,
        countryId: univ.countryId,
        university: univ.name,
        programme: `IELTS ${univ.requirements.min_ielts ?? 'not confirmed'} · ${
          univ.requirements.application_deadline?.split(' (')[0] ?? 'Deadline not confirmed'
        }`,
        status: 'verified' as const,
        href: univ.sourceUrl,
      })),
    };
  }, [userApplications, universities]);

  // Auto-forward newly signed up users without a profile straight to onboarding
  useEffect(() => {
    if (!loading && user && !profile) {
      navigate('/onboarding');
    }
  }, [user, profile, loading, navigate]);

  const handleSignIn = async () => {
    try {
      setAuthError(null);
      setIsSubmitting(true);
      await signInWithGoogle();
      if (profile) {
        navigate('/matches');
      } else {
        navigate('/onboarding');
      }
    } catch (err: any) {
      if (err?.code !== 'auth/popup-closed-by-user') {
        console.error('Sign in failed:', err);
        const msg = err?.message || '';
        if (err?.code === 'auth/invalid-credential' || msg.includes('client secret') || msg.includes('invalid_client')) {
          setAuthError('Google sign-in is not available right now. You can try the demo while we fix it.');
        } else {
          setAuthError(msg || 'Failed to sign in with Google. Please try again.');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleMockSignIn = async (preset: 'standard' | 'no-exams' | 'low-budget') => {
    try {
      setAuthError(null);
      setIsSubmitting(true);
      await signInWithMock(preset);
      navigate('/matches');
    } catch (err: any) {
      console.error('Mock sign in failed:', err);
      setAuthError(err.message || 'Failed to initialize mock session.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNavigateApp = () => {
    if (!profile) {
      navigate('/onboarding');
    } else {
      navigate('/matches');
    }
  };

  return (
    <div className="space-y-14 sm:space-y-20">
      {dataDeleted && !user && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-900">
          Your profile, applications and reminders have been deleted.
        </p>
      )}
      {/* Hero */}
      <section className="grid items-center gap-10 py-4 sm:py-10 lg:grid-cols-2 lg:gap-16">
        <div className="space-y-6">
          <h1 className="text-[36px] font-bold leading-[1.08] tracking-tight sm:text-5xl lg:text-[56px]">
            Find the right master’s abroad, with facts you can check.
          </h1>
          <p className="max-w-xl text-base text-muted sm:text-lg">
            See which universities fit your scores and budget, plan every deadline, and track your applications. Germany,
            Ireland and the UK are checked against official university pages.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <button onClick={handleNavigateApp} className="btn-primary px-7 py-3.5 text-base">
                <span>{profile ? 'See your matches' : 'Complete your profile'}</span>
                <ArrowRight className="h-5 w-5" />
              </button>
            ) : (
              <>
                <button
                  onClick={() => handleMockSignIn('standard')}
                  disabled={isSubmitting || loading}
                  className="btn-primary px-7 py-3.5 text-base"
                >
                  Try the demo
                </button>
                <button
                  onClick={handleSignIn}
                  disabled={isSubmitting || loading}
                  className="btn-secondary bg-white px-6 py-3.5 text-base shadow-sm"
                >
                    <svg className="w-4 h-4" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.65v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.14z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.34 24 12 24z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 9.99 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.34 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                      />
                    </svg>
                  <span>Continue with Google</span>
                </button>
              </>
            )}
          </div>

          {authError && !error && (
            <p role="alert" className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-800">
              {authError}
            </p>
          )}
        </div>

        <div className="flex justify-center lg:justify-end">
          <ApplicationStatusCard {...card} />
        </div>
      </section>

      {/* How it works */}
      <section className="space-y-6">
        <h2 className="text-2xl font-bold sm:text-3xl">How it works</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {STEPS.map(({ title, text, path, icon: Icon }) => (
            <li key={title}>
              <Link to={path} className="surface flex h-full flex-col gap-3 p-6 text-ink transition-shadow hover:text-ink hover:shadow-float">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-tint-soft text-tint">
                  <Icon className="h-6 w-6" />
                </span>
                <h3 className="text-lg">{title}</h3>
                <p className="text-sm text-muted">{text}</p>
              </Link>
            </li>
          ))}
        </ol>
      </section>

      {/* Privacy */}
      <section className="surface flex flex-col gap-5 p-6 sm:flex-row sm:items-start sm:p-8">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-tint-soft text-tint">
          <Lock className="h-6 w-6" />
        </span>
        <div className="space-y-2">
          <h2 className="text-xl">Your profile stays private</h2>
          <p className="max-w-3xl text-sm text-muted">
            Your name, scores, budget and documents are never sent to an AI model. Only the question you type to Atlas
            is. Your profile is saved to your own account, and you can delete everything from the account menu at any
            time.
          </p>
        </div>
      </section>
    </div>
  );
};

export default LandingPage;
