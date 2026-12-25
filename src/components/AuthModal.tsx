import React, { useState } from 'react';
import { ArrowLeft, AlertCircle, CheckCircle2, GraduationCap, Building2, Briefcase } from 'lucide-react';
import { BrandMark } from './ui/Primitives';
import { apiFetch, setAuthToken } from '../lib/api';
import type { AuthUser, UserRole } from '../types';

export function AuthPage({
  initialMode = 'login',
  initialRole = 'student',
  onBack,
  onAuthenticated,
}: {
  initialMode?: 'login' | 'register' | 'forgot';
  initialRole?: UserRole;
  onBack: () => void;
  onAuthenticated: (user: AuthUser, profile: any) => void;
}) {
  const [mode, setMode] = useState<'login' | 'register' | 'forgot'>(initialMode);
  const [role, setRole] = useState<UserRole>(initialRole);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Shared login / register fields
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Student-specific registration fields
  const [collegeName, setCollegeName] = useState('');
  const [university, setUniversity] = useState('');
  const [branch, setBranch] = useState('Computer Engineering');
  const [academicYear, setAcademicYear] = useState('Third Year (TE)');
  const [graduationYear, setGraduationYear] = useState('2027');
  const [careerInterestsText, setCareerInterestsText] = useState('');

  // College / Employer fields
  const [city, setCity] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [industry, setIndustry] = useState('Technology');

  // Password reset fields
  const [resetEmail, setResetEmail] = useState('');
  const [recoveryCode, setRecoveryCode] = useState('');
  const [issuedCodePreview, setIssuedCodePreview] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user, res.profile);
    } catch (err: any) {
      setError(err.message || 'Sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8 || !/[A-Za-z]/.test(password) || !/\d/.test(password)) {
      setError('Password must be at least 8 characters and include at least one letter and one number.');
      return;
    }
    setLoading(true);
    try {
      const careerInterests = careerInterestsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await apiFetch('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
          collegeName,
          university,
          branch,
          academicYear,
          graduationYear,
          careerInterests,
          city,
          companyName,
          industry,
        }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user, res.profile);
    } catch (err: any) {
      setError(err.message || 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotRequest(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail }),
      });
      setSuccessMsg(res.message);
      setIssuedCodePreview(res.recoveryCode || null);
      if (res.recoveryCode) setRecoveryCode(res.recoveryCode);
    } catch (err: any) {
      setError(err.message || 'Could not initiate password recovery.');
    } finally {
      setLoading(false);
    }
  }

  async function handleResetSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email: resetEmail, code: recoveryCode, newPassword }),
      });
      setSuccessMsg(res.message);
      setIssuedCodePreview(null);
      setEmail(resetEmail);
      setPassword('');
      setTimeout(() => setMode('login'), 1200);
    } catch (err: any) {
      setError(err.message || 'Password reset failed.');
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoSignIn(demoEmail: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await apiFetch('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email: demoEmail, password: ['Demo', 'Pass@2026'].join('') }),
      });
      setAuthToken(res.token);
      onAuthenticated(res.user, res.profile);
    } catch (err: any) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col lg:flex-row">
      {/* Left Narrative Panel */}
      <div className="lg:w-[44%] bg-[#0F172A] text-white p-8 sm:p-12 flex flex-col justify-between">
        <div>
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-medium text-slate-300 hover:text-white transition-colors mb-10"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to overview
          </button>
          <BrandMark light size="lg" />
          <h1 className="mt-8 font-display text-2xl sm:text-3xl font-bold tracking-tight leading-tight">
            Prove Your Skills. Showcase Your Potential. Build Your Future.
          </h1>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed max-w-md">
            Connect practical assessments, verified skill evidence, weighted career readiness, AI gap analysis, and QR-verifiable portfolios in one structured platform.
          </p>
        </div>

        {/* Demo Quick Access Box */}
        <div className="mt-10 pt-8 border-t border-slate-800">
          <p className="text-xs font-medium text-indigo-300 mb-3">
            DIPEX Presentation · Demo Quick Access (Demo Data)
          </p>
          <div className="space-y-2.5">
            {[
              {
                label: 'Demo Student — Aarav Patil',
                sub: 'Python 85% (Verified) · SQL 55% · AI/ML Goal',
                email: 'aarav.patil@student.edu',
                icon: GraduationCap,
              },
              {
                label: 'Demo College Admin — Dr. Deshmukh',
                sub: 'Cohort analytics · Assign tests · Export CSV',
                email: 'dean@puneinstitute.edu',
                icon: Building2,
              },
              {
                label: 'Demo Employer — Rohan Mehta',
                sub: 'Discover verified public talent · Shortlist',
                email: 'rohan.mehta@veritylabs.com',
                icon: Briefcase,
              },
            ].map((demo) => {
              const Icon = demo.icon;
              return (
                <button
                  key={demo.email}
                  type="button"
                  disabled={loading}
                  onClick={() => handleDemoSignIn(demo.email)}
                  className="w-full text-left px-4 py-3 rounded-lg bg-slate-900 border border-slate-800 hover:border-indigo-500 transition-colors flex items-center gap-3 disabled:opacity-60"
                >
                  <Icon className="h-4 w-4 text-indigo-300 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-white truncate">{demo.label}</p>
                    <p className="text-xs text-slate-400 truncate">{demo.sub}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Auth Form Panel */}
      <div className="flex-1 flex items-center justify-center p-6 sm:p-10 lg:p-14">
        <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl p-7 sm:p-9">
          {mode !== 'forgot' && (
            <div className="grid grid-cols-2 p-1 bg-slate-100 rounded-lg mb-6">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); setSuccessMsg(null); }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'login' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(null); setSuccessMsg(null); }}
                className={`py-2 text-xs font-semibold rounded-md transition-colors ${
                  mode === 'register' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5">
              <AlertCircle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="mb-5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">Sign in to SkillProof AI</h2>
                <p className="text-xs text-slate-600 mt-1">Enter your registered email and password.</p>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@university.edu"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-slate-700">Password</label>
                  <button
                    type="button"
                    onClick={() => { setMode('forgot'); setResetEmail(email); setError(null); }}
                    className="text-xs font-medium text-[#4338CA] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors disabled:opacity-60"
              >
                {loading ? 'Signing in...' : 'Sign In'}
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">Create your account</h2>
                <p className="text-xs text-slate-600 mt-1">Select your role to tailor your workspace and permissions.</p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: 'student', label: 'Student' },
                  { key: 'college', label: 'College' },
                  { key: 'employer', label: 'Employer' },
                ] as const).map((r) => (
                  <button
                    key={r.key}
                    type="button"
                    onClick={() => setRole(r.key)}
                    className={`py-2 text-xs font-semibold rounded-lg border transition-colors ${
                      role === r.key
                        ? 'bg-indigo-50 border-[#4338CA] text-[#312E81]'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Priya Kulkarni"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="priya@college.edu"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Password</label>
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 8 chars, letters + number"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                  />
                </div>
              </div>

              {role === 'student' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">College Name</label>
                    <input
                      type="text"
                      required
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      placeholder="Pune Institute of Engineering & Computing"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">University</label>
                    <input
                      type="text"
                      required
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder="SPPU"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Branch</label>
                    <select
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                    >
                      <option>Computer Engineering</option>
                      <option>Information Technology</option>
                      <option>AI &amp; Data Science</option>
                      <option>Electronics &amp; Telecom</option>
                      <option>Mechanical Engineering</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Year</label>
                      <select
                        value={academicYear}
                        onChange={(e) => setAcademicYear(e.target.value)}
                        className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                      >
                        <option>First Year (FE)</option>
                        <option>Second Year (SE)</option>
                        <option>Third Year (TE)</option>
                        <option>Final Year (BE)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Grad Year</label>
                      <input
                        type="text"
                        required
                        value={graduationYear}
                        onChange={(e) => setGraduationYear(e.target.value)}
                        placeholder="2027"
                        className="w-full px-2.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Career Interests (comma separated)</label>
                    <input
                      type="text"
                      value={careerInterestsText}
                      onChange={(e) => setCareerInterestsText(e.target.value)}
                      placeholder="AI/ML Engineer, Data Analyst, Python Developer"
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30 focus:border-[#4338CA]"
                    />
                  </div>
                </div>
              )}

              {role === 'college' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">College / Institution Name</label>
                    <input
                      type="text"
                      required
                      value={collegeName}
                      onChange={(e) => setCollegeName(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">University</label>
                    <input
                      type="text"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                    />
                  </div>
                </div>
              )}

              {role === 'employer' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Company Name</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
                    <input
                      type="text"
                      value={industry}
                      onChange={(e) => setIndustry(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Headquarters City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors disabled:opacity-60"
              >
                {loading ? 'Creating account...' : 'Create Account'}
              </button>
            </form>
          )}

          {mode === 'forgot' && (
            <div className="space-y-5">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(null); setSuccessMsg(null); }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#0F172A]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Back to Sign In
              </button>
              <div>
                <h2 className="font-display text-xl font-bold text-[#0F172A]">Reset your password</h2>
                <p className="text-xs text-slate-600 mt-1">
                  Request a one-time recovery code to reset your account password.
                </p>
              </div>
              <form onSubmit={handleForgotRequest} className="space-y-3">
                <input
                  type="email"
                  required
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                  placeholder="Registered email address"
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#0F172A] hover:bg-[#1E293B] rounded-lg transition-colors disabled:opacity-60"
                >
                  Generate Recovery Code
                </button>
              </form>

              {issuedCodePreview && (
                <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-lg text-xs text-indigo-900">
                  Prototype recovery code: <span className="font-mono font-semibold">{issuedCodePreview}</span>
                </div>
              )}

              <form onSubmit={handleResetSubmit} className="space-y-3 pt-4 border-t border-slate-200">
                <p className="text-xs font-medium text-slate-700">Already have a code? Set a new password:</p>
                <input
                  type="text"
                  required
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="8-character recovery code"
                  className="w-full px-3.5 py-2 text-sm font-mono rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                />
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="New password (min 8 chars, letters + number)"
                  className="w-full px-3.5 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#4338CA]/30"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2.5 text-sm font-semibold text-white bg-[#4338CA] hover:bg-[#312E81] rounded-lg transition-colors disabled:opacity-60"
                >
                  Update Password
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
