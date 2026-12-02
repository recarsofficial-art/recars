'use client';

import { useState, useEffect } from 'react';
import { X, Shield, Phone, Mail, User, MapPin, CheckCircle2, ArrowRight, Sparkles, Lock } from 'lucide-react';
import { useAuth } from '@/lib/authContext';
import { CITIES } from '@/lib/data';
import { Capacitor } from '@capacitor/core';

import Logo from './Logo';

export function AppleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 170 170" fill="currentColor">
      <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.16-1.9-14.42-6.08-3.7-3.04-7.59-7.71-11.66-14.01-6.19-9.5-11-20.47-14.43-32.92-3.43-12.45-5.15-24.16-5.15-35.13 0-14.06 3.5-25.75 10.5-35.08 7-9.33 15.65-14.08 25.96-14.25 4.69 0 10.15 1.34 16.39 4.02 6.24 2.68 10.37 4.08 12.39 4.2 1.68 0 5.86-1.42 12.54-4.27 6.68-2.85 12.18-4.17 16.51-3.95 9.27.45 17.15 3.97 23.64 10.56 6.49 6.59 10.66 14.33 12.51 23.23-8.27 4.97-12.31 11.95-12.12 20.93.19 7.6 3.16 13.98 8.91 19.14 5.75 5.16 12.44 8.21 20.07 9.15-2.01 6.25-4.43 12.43-7.26 18.53zM119.22 31.84c0-7.26 2.65-13.84 7.95-19.74 5.3-5.9 11.75-9.43 19.35-10.6 0 .89.04 1.73.04 2.52 0 7.04-2.73 13.62-8.19 19.74-5.46 6.12-12.02 9.69-19.68 10.71-.34-1.23-.51-2.45-.51-3.66z" />
    </svg>
  );
}

export function GoogleIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

function sanitizeErrorMessage(msg?: string | null): string {
  if (!msg) return 'Login is temporarily unavailable. Please try again shortly.';
  const lower = msg.toLowerCase();
  if (
    lower.includes('emaxconn') ||
    lower.includes('pool_size') ||
    lower.includes('postgres') ||
    lower.includes('relation') ||
    lower.includes('database') ||
    lower.includes('connection') ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('timeout') ||
    lower.includes('500') ||
    lower.includes('503') ||
    lower.includes('internal server')
  ) {
    return 'Login is temporarily unavailable. Please try again shortly.';
  }
  return msg;
}

export default function AuthModal() {
  const { isAuthModalOpen, closeAuthModal, authMode, sendOtp, login, signup, loginWithGoogle, loginWithApple } = useAuth();
  const [tab, setTab] = useState<'login' | 'signup'>(authMode);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  
  // Login form state
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginOtp, setLoginOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);

  // Signup form state
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Warangal');
  const [signupOtp, setSignupOtp] = useState('');
  const [signupOtpSent, setSignupOtpSent] = useState(false);
  const [signupLoading, setSignupLoading] = useState(false);
  const [signupError, setSignupError] = useState<string | null>(null);

  // Sync mode whenever modal opens or authMode changes
  useEffect(() => {
    setTab(authMode);
  }, [authMode]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isCapacitorIOS = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
      const isAppleEnv = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
      setIsIOS(isCapacitorIOS || isAppleEnv);
    }
  }, []);

  if (!isAuthModalOpen) return null;

  const isBusy = loginLoading || signupLoading || googleLoading || appleLoading || otpSending;

  const handleSendLoginOtp = async () => {
    if (isBusy) return;
    if (!loginIdentifier.trim()) {
      setLoginError('Please enter your email address or mobile number.');
      return;
    }
    setOtpSending(true);
    setLoginError(null);
    setOtpInfo(null);
    const res = await sendOtp(loginIdentifier.trim(), 'login');
    setOtpSending(false);
    if (res.success) {
      setOtpSent(true);
      setOtpInfo(res.message || 'Verification code sent.');
    } else {
      setLoginError(res.message || 'Could not send verification code.');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    if (!loginIdentifier.trim()) {
      setLoginError('Please enter your mobile number or email address.');
      return;
    }
    if (!loginOtp.trim()) {
      await handleSendLoginOtp();
      return;
    }
    setLoginLoading(true);
    setLoginError(null);
    const res = await login(loginIdentifier.trim(), loginOtp.trim());
    setLoginLoading(false);
    if (!res.success) {
      setLoginError(sanitizeErrorMessage(res.message));
    }
  };

  const handleSendSignupOtp = async () => {
    if (isBusy) return;
    const target = email.trim() || phone.trim();
    if (!target) {
      setSignupError('Please enter an email address or mobile number first.');
      return;
    }
    setOtpSending(true);
    setSignupError(null);
    setOtpInfo(null);
    const res = await sendOtp(target, 'login');
    setOtpSending(false);
    if (res.success) {
      setSignupOtpSent(true);
      setOtpInfo(res.message || 'Verification code sent.');
    } else {
      setSignupError(res.message || 'Could not send verification code.');
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    if (!name.trim()) {
      setSignupError('Please enter your full name.');
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setSignupError('Please provide either a mobile number or email.');
      return;
    }
    if (!signupOtp.trim()) {
      await handleSendSignupOtp();
      return;
    }
    setSignupLoading(true);
    setSignupError(null);
    const res = await signup({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city || 'Warangal',
      otp: signupOtp.trim(),
    });
    setSignupLoading(false);
    if (!res.success) {
      setSignupError(sanitizeErrorMessage(res.message));
    }
  };

  const handleGoogleAuth = async () => {
    if (isBusy) return;
    setGoogleLoading(true);
    setLoginError(null);
    setSignupError(null);
    const res = await loginWithGoogle();
    setGoogleLoading(false);
    if (!res.success) {
      const sanitized = sanitizeErrorMessage(res.message);
      if (tab === 'login') {
        setLoginError(sanitized);
      } else {
        setSignupError(sanitized);
      }
    }
  };

  const handleAppleAuth = async () => {
    if (isBusy) return;
    setAppleLoading(true);
    setLoginError(null);
    setSignupError(null);
    const res = await loginWithApple();
    setAppleLoading(false);
    if (!res.success) {
      const sanitized = sanitizeErrorMessage(res.message);
      if (tab === 'login') {
        setLoginError(sanitized);
      } else {
        setSignupError(sanitized);
      }
    }
  };



  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-[#E5E7EB] overflow-hidden animate-in zoom-in-95 duration-200"
      >
        {/* Top Header Banner with Spinny style accent */}
        <div className="bg-gradient-to-r from-[#FAF5E8] to-[#FFF8F9] p-6 pb-4 border-b border-[#EADBAC]/60 relative">
          <button
            onClick={closeAuthModal}
            className="absolute top-4 right-4 p-2 rounded-full text-gray-400 hover:text-black hover:bg-white transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center justify-between mb-3 pr-8">
            <Logo size="sm" variant="horizontal" />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-[#D4A338] text-[10px] font-extrabold uppercase tracking-wider border border-[#EADBAC] shadow-2xs">
              <Shield className="w-3 h-3" />
              <span>Verified Account</span>
            </span>
          </div>

          <h3 className="text-xl font-semibold font-heading text-[#101216]">
            {tab === 'login' ? 'Welcome Back to Recars' : 'Join Recars Marketplace'}
          </h3>
          <p className="text-xs text-gray-600 mt-1 font-body">
            {tab === 'login'
              ? 'Access saved cars, test drive schedules & instant valuations'
              : 'Sign up to track valuations, doorstep test drives & inspect cars'}
          </p>

          {/* Tab Switcher */}
          <div className="flex rounded-xl bg-white/80 p-1 border border-[#E5E7EB] mt-4 shadow-2xs font-nav">
            <button
              onClick={() => {
                setTab('login');
                setLoginError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold font-btn tracking-rounded rounded-lg transition-all cursor-pointer ${
                tab === 'login'
                  ? 'bg-[#181614] text-white border border-[#D4A338]/40 shadow-xs'
                  : 'text-gray-600 hover:text-black'
              }`}
            >
              Sign In
            </button>
            <button
              onClick={() => {
                setTab('signup');
                setSignupError(null);
              }}
              className={`flex-1 py-2 text-xs font-semibold font-btn tracking-rounded rounded-lg transition-all cursor-pointer ${
                tab === 'signup'
                  ? 'bg-[#181614] text-white border border-[#D4A338]/40 shadow-xs'
                  : 'text-gray-600 hover:text-black'
              }`}
            >
              Create Account
            </button>
          </div>
        </div>

        {/* Form Body */}
        <div className="p-6 space-y-4">
          {/* Social Authentication: Apple (on iOS/Apple) & Google */}
          <div className="space-y-2">
            {isIOS && (
              <button
                type="button"
                onClick={handleAppleAuth}
                disabled={isBusy}
                className="w-full py-2.5 px-4 rounded-xl bg-black hover:bg-neutral-900 active:bg-neutral-800 text-white font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <AppleIcon className="w-4 h-4 fill-white" />
                <span>
                  {appleLoading
                    ? 'Connecting with Apple...'
                    : tab === 'login'
                    ? 'Sign in with Apple'
                    : 'Sign up with Apple'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleGoogleAuth}
              disabled={isBusy}
              className="w-full py-2.5 px-4 rounded-xl border border-[#E5E7EB] hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-800 font-bold text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
            >
              <GoogleIcon className="w-4 h-4" />
              <span>
                {googleLoading
                  ? 'Connecting with Google...'
                  : tab === 'login'
                  ? 'Sign in with Google'
                  : 'Sign up with Google'}
              </span>
            </button>
          </div>

          <div className="relative flex items-center justify-center my-3">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#E5E7EB]" />
            </div>
            <div className="relative bg-white px-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Or continue with {tab === 'login' ? 'credentials' : 'details'}
              </span>
            </div>
          </div>

          {tab === 'login' ? (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              {loginError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                  {loginError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#101216] mb-1.5">
                  Mobile Number or Email
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Enter 10-digit mobile number or email"
                    value={loginIdentifier}
                    onChange={(e) => setLoginIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-medium text-gray-900 bg-[#F8F9FA]"
                  />
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-bold text-[#101216]">
                    Verification Code (OTP)
                  </label>
                  <button
                    type="button"
                    onClick={handleSendLoginOtp}
                    disabled={isBusy}
                    className="text-[11px] font-bold text-[#D4A338] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {otpSending ? 'Sending...' : otpSent ? 'Resend Code' : 'Send Code'}
                  </button>
                </div>
                {otpInfo && (
                  <p className="text-[11px] text-emerald-700 font-semibold mb-1.5">{otpInfo}</p>
                )}
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={loginOtp}
                    onChange={(e) => setLoginOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-mono font-bold text-gray-900 bg-[#F8F9FA]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loginLoading || otpSending}
                className="w-full py-3 rounded-xl bg-[#181614] hover:bg-[#252320] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>
                  {otpSending
                    ? 'Sending Code...'
                    : loginLoading
                    ? 'Verifying Account...'
                    : loginOtp.trim()
                    ? 'Verify & Sign In'
                    : 'Send Verification Code'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignupSubmit} className="space-y-3.5">
              {signupError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                  {signupError}
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-[#101216] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-medium text-gray-900 bg-[#F8F9FA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#101216] mb-1">
                  Mobile Number
                </label>
                <div className="relative">
                  <span className="text-xs font-bold text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2">
                    +91
                  </span>
                  <input
                    type="tel"
                    required
                    maxLength={10}
                    placeholder="10-digit phone number"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-mono font-medium text-gray-900 bg-[#F8F9FA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#101216] mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder="e.g. javed@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-medium text-gray-900 bg-[#F8F9FA]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#101216] mb-1">
                  City
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <select
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-bold text-gray-900 bg-[#F8F9FA] cursor-pointer"
                  >
                    {CITIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-1 flex items-center justify-between">
                  <label className="text-xs font-bold text-[#101216]">
                    Verification Code (OTP)
                  </label>
                  <button
                    type="button"
                    onClick={handleSendSignupOtp}
                    disabled={isBusy}
                    className="text-[11px] font-bold text-[#D4A338] hover:underline cursor-pointer disabled:opacity-50"
                  >
                    {otpSending ? 'Sending...' : signupOtpSent ? 'Resend Code' : 'Send Code'}
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="Enter 6-digit verification code"
                    value={signupOtp}
                    onChange={(e) => setSignupOtp(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-mono font-bold text-gray-900 bg-[#F8F9FA]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={signupLoading || otpSending}
                className="w-full py-3 rounded-xl bg-[#181614] hover:bg-[#252320] text-white font-bold text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                <span>
                  {signupLoading
                    ? 'Verifying & Creating Account...'
                    : signupOtp.trim()
                    ? 'Verify & Create Account'
                    : 'Send Verification Code'}
                </span>
                <Sparkles className="w-4 h-4" />
              </button>
            </form>
          )}

          <div className="text-center pt-2">
            <p className="text-[11px] text-gray-400">
              By proceeding, you agree to Recars&apos;{' '}
              <span className="text-[#D4A338] font-semibold cursor-pointer">Terms of Service</span> and{' '}
              <span className="text-[#D4A338] font-semibold cursor-pointer">Privacy Policy</span>.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
