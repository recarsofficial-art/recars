'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield, Lock, Mail, User, MapPin, Sparkles } from 'lucide-react';
import Logo from '@/components/Logo';
import Footer from '@/components/Footer';
import { useAuth } from '@/lib/authContext';
import { CITIES } from '@/lib/data';
import { GoogleIcon, AppleIcon } from '@/components/AuthModal';
import { Capacitor } from '@capacitor/core';

export default function SignupPage() {
  const router = useRouter();
  const { sendOtp, signup, loginWithGoogle, loginWithApple, user } = useAuth();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('Warangal');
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
    const target = email.trim() || phone.trim();
    if (!target) {
      setError('Please enter your email address or mobile number.');
      return;
    }
    setOtpSending(true);
    setError(null);
    setOtpInfo(null);
    const res = await sendOtp(target, 'login');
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
    if (!name.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!phone.trim() && !email.trim()) {
      setError('Please provide a mobile number or email.');
      return;
    }
    if (!otp.trim()) {
      await handleSendOtp();
      return;
    }
    setLoading(true);
    setError(null);
    const res = await signup({
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim(),
      city: city || 'Warangal',
      otp: otp.trim(),
    });
    setLoading(false);
    if (res.success) {
      router.push('/');
    } else {
      setError(res.message || 'Signup failed');
    }
  };

  const handleGoogleSignUp = async () => {
    setGoogleLoading(true);
    setError(null);
    const res = await loginWithGoogle();
    setGoogleLoading(false);
    if (res.success) {
      router.push('/');
    } else {
      setError(res.message || 'Google sign up failed');
    }
  };

  const handleAppleSignUp = async () => {
    setAppleLoading(true);
    setError(null);
    const res = await loginWithApple();
    setAppleLoading(false);
    if (res.success) {
      router.push('/');
    } else {
      setError(res.message || 'Apple sign up failed');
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
              <span>Create Account</span>
            </span>
            <h2 className="text-2xl font-semibold font-heading text-[#101216] mt-2">Join Recars</h2>
            <p className="text-xs text-gray-600 mt-1 font-body">
              Connect to Supabase, book doorstep test drives and track sell valuations.
            </p>
          </div>

          <div className="p-6 space-y-4">
            {/* Social Authentication: Apple (iOS/Apple) & Google */}
            <div className="space-y-2">
              {isIOS && (
                <button
                  type="button"
                  onClick={handleAppleSignUp}
                  disabled={appleLoading || googleLoading || loading}
                  className="w-full py-2.5 px-4 rounded-xl bg-black hover:bg-neutral-900 active:bg-neutral-800 text-white font-semibold font-btn tracking-rounded text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
                >
                  <AppleIcon className="w-4 h-4 fill-white" />
                  <span>{appleLoading ? 'Connecting with Apple...' : 'Sign up with Apple'}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleGoogleSignUp}
                disabled={googleLoading || appleLoading || loading}
                className="w-full py-2.5 px-4 rounded-xl border border-[#E5E7EB] hover:border-gray-400 bg-white hover:bg-gray-50 text-gray-800 font-semibold font-btn tracking-rounded text-xs shadow-2xs transition-all flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-50"
              >
                <GoogleIcon className="w-4 h-4" />
                <span>{googleLoading ? 'Connecting with Google...' : 'Sign up with Google'}</span>
              </button>
            </div>

            <div className="relative flex items-center justify-center my-2">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E5E7EB]" />
              </div>
              <div className="relative bg-white px-3">
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                  Or register with details
                </span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-3.5">
              {error && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs font-semibold">
                  {error}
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
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-medium text-gray-900 bg-[#FAF9F7]"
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
                    className="w-full pl-12 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-mono font-medium text-gray-900 bg-[#FAF9F7]"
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
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-medium text-gray-900 bg-[#FAF9F7]"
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
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-bold text-gray-900 bg-[#FAF9F7] cursor-pointer"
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
                    placeholder="Enter 6-digit verification code"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[#E5E7EB] focus:outline-none focus:border-[#D4A338] text-xs font-mono font-bold text-gray-900 bg-[#FAF9F7]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading || otpSending}
                className="w-full py-3 rounded-xl bg-[#181614] hover:bg-[#252320] text-white font-semibold font-btn tracking-rounded text-xs shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                <span>
                  {otpSending
                    ? 'Sending Code...'
                    : loading
                    ? 'Creating Account...'
                    : otp.trim()
                    ? 'Verify & Create Account'
                    : 'Send Verification Code'}
                </span>
                <Sparkles className="w-4 h-4" />
              </button>
            </form>

            <div className="text-center pt-2 border-t border-gray-100 font-body">
              <p className="text-xs text-gray-600">
                Already have an account?{' '}
                <Link href="/login" className="text-[#D4A338] font-semibold font-heading hover:underline">
                  Sign In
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
