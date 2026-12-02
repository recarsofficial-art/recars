'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Phone, Lock, ArrowRight, CheckCircle2 } from 'lucide-react';
import Logo from '@/components/Logo';
import Footer from '@/components/Footer';
import { useAuth } from '@/lib/authContext';
import { GoogleIcon, AppleIcon } from '@/components/AuthModal';
import { Capacitor } from '@capacitor/core';

export default function LoginPage() {
  const router = useRouter();
  const { sendOtp, login, loginWithGoogle, loginWithApple, user } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpInfo, setOtpInfo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [appleLoading, setAppleLoading] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isCapacitorIOS = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
      const isAppleEnv = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
      setIsIOS(isCapacitorIOS || isAppleEnv);
    }
  }, []);

  useEffect(() => {
    if (user) {
      router.push('/account');
    }
  }, [user, router]);

  const handleSendOtp = async () => {
    if (!identifier.trim()) {
      setError('Please enter your email address or mobile number.');
      return;
    }
    setOtpSending(true);
    setError(null);
    setOtpInfo(null);
    const res = await sendOtp(identifier.trim(), 'login');
    setOtpSending(false);
    if (res.success) {
      setOtpSent(true);
      setOtpInfo(res.message || 'Verification code sent.');
    } else {
      setError(res.message || 'Could not send verification code.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setError('Please enter your mobile number or email.');
      return;
    }
    if (!otp.trim()) {
      await handleSendOtp();
      return;
    }
    setLoading(true);
    setError(null);
    const res = await login(identifier.trim(), otp.trim());
    setLoading(false);
    if (res.success) {
      router.push('/');
    } else {
      setError(res.message || 'Login failed');
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setError(null);
    const res = await loginWithGoogle();
    setGoogleLoading(false);
    if (res.success) {
      router.push('/');
    } else {
      setError(res.message || 'Google sign in failed');
    }
  };

  const handleAppleSignIn = async () => {
    setAppleLoading(true);
    setError(null);
    const res = await loginWithApple();
    setAppleLoading(false);
    if (res.success) {
      router.push('/');
    } else {
      setError(res.message || 'Apple sign in failed');
    }
  };



  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7]">
      <header className="bg-white border-b border-[#E5E7EB] py-4 px-6 flex items-center justify-between">
        <Logo size="md" showTagline={false} />
        <Link
          href="/"
          className="text-xs font-bold text-gray-600 hover:text-[#D4A338]"
        >
          ← Back to Marketplace
        </Link>
      </header>

      <main className="flex-1 flex items-center justify-center p-4 py-12">
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-[#E5E7EB] overflow-hidden">
          <div className="bg-gradient-to-r from-[#FAF5E8] to-[#FFF8F9] p-6 border-b border-[#EADBAC]/60">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white text-[#D4A338] text-[10px] font-extrabold uppercase tracking-wider border border-[#EADBAC] shadow-2xs">
              <Shield className="w-3 h-3" />
              <span>Verified Account</span>
            </span>
            <h2 className="text-2xl font-semibold font-heading text-[#101216] mt-2">Sign In to Recars</h2>
            <p className="text-xs text-gray-600 mt-1 font-body">
              Access your test drives, saved vehicles, and car valuation requests.
            </p>
          </div>

          <div className="p-6 space-y-4">
            {/* Social Authentication: Apple (iOS/Apple) & Google */}
            <div className="space-y-2">
              {isIOS && (
                <button
                  type="button"
                  onClick={handleAppleSignIn}
                  disabled={appleLoading || googleLoading || loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-black hover:bg-neutral-900 active:bg-neutral-800 text-white font-semibold font-btn tracking-rounded text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                >
                  <AppleIcon className="w-4 h-4 fill-white" />
                  <span>{appleLoading ? 'Connecting with Apple...' : 'Sign in with Apple'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleGoogleSignIn}
                disabled={googleLoading || appleLoading || loading}
                className="w-full py-2.5 px-4 rounded-xl border border-[#E5E7EB] hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-800 font-semibold font-btn tracking-rounded text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <GoogleIcon className="w-4 h-4" />
                <span>{googleLoading ? 'Connecting with Google...' : 'Sign in with Google'}</span>
              </button>
            </div>

            <div className="relative flex items-center justify-center my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E5E7EB]" />
              </div>
              <div className="relative bg-white px-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Or continue with credentials
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                  {error}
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
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-medium text-gray-900 bg-[#FAF9F7]"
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
                    onClick={handleSendOtp}
                    disabled={otpSending || loading}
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
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="Enter 6-digit OTP"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-mono font-bold text-gray-900 bg-[#FAF9F7]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otpSending}
                className="w-full py-3 rounded-xl bg-[#181614] hover:bg-[#252320] text-white font-semibold font-btn tracking-rounded text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span>
                  {otpSending
                    ? 'Sending Code...'
                    : loading
                    ? 'Verifying...'
                    : otp.trim()
                    ? 'Verify & Sign In'
                    : 'Send Verification Code'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center pt-2 border-t border-gray-100 font-body">
              <p className="text-xs text-gray-600">
                Don&apos;t have an account?{' '}
                <Link href="/signup" className="text-[#D4A338] font-semibold font-heading hover:underline">
                  Sign Up for Free
                </Link>
              </p>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
