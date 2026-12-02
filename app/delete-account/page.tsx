'use client';

import { useState } from 'react';
import Link from 'next/link';
import SimpleHeader from '@/components/SimpleHeader';
import Footer from '@/components/Footer';
import { useAuth } from '@/lib/authContext';
import {
  Trash2,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  Mail,
  Phone,
  ArrowLeft,
  Lock,
  Clock,
  ShieldCheck,
} from 'lucide-react';

export default function DeleteAccountPage() {
  const { user, authToken, sendOtp, logout } = useAuth();

  const [identifier, setIdentifier] = useState(user?.phone || user?.email || '');
  const [reason, setReason] = useState('No longer using the platform');
  const [confirmText, setConfirmText] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpStatusMsg, setOtpStatusMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const isAuthenticated = Boolean(user && authToken);
  const isFormValid = isAuthenticated
    ? confirmText.trim().toUpperCase() === 'DELETE'
    : identifier.trim().length >= 5 && otp.trim().length >= 6 && confirmText.trim().toUpperCase() === 'DELETE';

  const handleSendDeleteOtp = async () => {
    setErrorMessage('');
    setOtpStatusMsg('');
    const target = identifier.trim();
    if (!target || target.length < 5) {
      setErrorMessage('Enter your registered email or mobile number first.');
      return;
    }
    setOtpSending(true);
    const res = await sendOtp(target, 'delete_account');
    setOtpSending(false);
    if (res.success) {
      setOtpSent(true);
      setOtpStatusMsg(res.message || 'Verification code sent.');
    } else {
      setErrorMessage(res.message || 'Unable to send verification code. Please sign in to verify ownership.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setIsSubmitting(true);

    try {
      let sessionToken = authToken || '';
      const trimmed = identifier.trim();

      if (!isAuthenticated) {
        const verifyRes = await fetch('/api/auth', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            action: 'verify_otp',
            phoneOrEmail: trimmed,
            otp: otp.trim(),
            purpose: 'delete_account',
          }),
        });
        const verifyData = await verifyRes.json();
        if (!verifyRes.ok || !verifyData.success || !verifyData.token) {
          setErrorMessage(
            verifyData.error || 'Verification code is invalid or expired. Please request a new code.'
          );
          setIsSubmitting(false);
          return;
        }
        sessionToken = verifyData.token;
      }

      const payload: {
        email?: string;
        phone?: string;
        reason?: string;
        confirm: boolean;
        confirmText: string;
      } = {
        reason,
        confirm: true,
        confirmText: confirmText.trim().toUpperCase(),
      };

      if (trimmed.includes('@')) {
        payload.email = trimmed;
      } else if (trimmed) {
        payload.phone = trimmed;
      }

      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (sessionToken) {
        headers.Authorization = `Bearer ${sessionToken}`;
      }

      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setIsDeleted(true);
        if (user) {
          await logout();
        }
      } else {
        setErrorMessage(data.error || 'Failed to submit deletion request. Please try again.');
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : undefined;
      setErrorMessage(
        msg || 'Network error occurred. Please contact Recars support at Recars.in@gmail.com.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col font-sans">
      <SimpleHeader />

      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 sm:py-16 w-full">
        {/* Navigation Breadcrumb */}
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-500 hover:text-[#101216] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
        </div>

        {/* Main Card */}
        <div className="bg-white rounded-3xl border border-gray-200/80 shadow-xs overflow-hidden">
          {/* Header Banner */}
          <div className="p-6 sm:p-8 border-b border-gray-100 bg-linear-to-b from-rose-50/50 to-white">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-bold border border-rose-200 mb-3">
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Apple & Google Play Account Deletion Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#101216] tracking-tight">
              Delete Recars Account & Personal Data
            </h1>
            <p className="text-xs sm:text-sm text-gray-600 mt-2 leading-relaxed">
              In accordance with Google Play Store, Apple App Store (Guideline 5.1.1(v)), and India&apos;s Digital Personal Data Protection Act (DPDPA), you can permanently delete your Recars account and associated personal data at any time.
            </p>
          </div>

          {isDeleted ? (
            /* Success State */
            <div className="p-8 sm:p-12 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-200 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-[#101216]">Account Deletion Requested</h2>
              <p className="text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
                Your Recars account associated with <strong>{identifier}</strong> and all personal profile data, saved preferences, and active sessions have been permanently removed from our active databases.
              </p>
              <div className="p-4 rounded-2xl bg-gray-50 border border-gray-200 text-xs text-gray-500 max-w-md mx-auto text-left space-y-1.5">
                <div className="flex items-center gap-2 font-bold text-gray-700">
                  <Clock className="w-3.5 h-3.5 text-[#D4A338]" />
                  <span>Processing Timeline</span>
                </div>
                <p>
                  Active profile and authentication tokens are revoked immediately. Any encrypted rolling backup logs will be fully purged within 72 hours.
                </p>
              </div>
              <div className="pt-4">
                <Link
                  href="/"
                  className="inline-flex items-center justify-center px-6 py-3 rounded-2xl bg-[#181614] text-[#E5B54F] font-bold text-sm hover:bg-black transition-colors"
                >
                  Return to Recars Home
                </Link>
              </div>
            </div>
          ) : (
            /* Request Form & Disclosures */
            <div className="p-6 sm:p-8 space-y-8">
              {/* Notice Boxes: What is deleted vs kept */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-2xl bg-rose-50/60 border border-rose-200/70 space-y-2">
                  <div className="flex items-center gap-2 text-rose-800 font-bold text-xs uppercase tracking-wider">
                    <Trash2 className="w-4 h-4 text-rose-600" />
                    <span>What Gets Deleted Immediately</span>
                  </div>
                  <ul className="text-xs text-rose-950/80 space-y-1 list-disc pl-4 leading-relaxed">
                    <li>Full customer name, phone number, and email.</li>
                    <li>Saved car listings, wishlist, and search preferences.</li>
                    <li>Active login sessions and authentication cookies.</li>
                    <li>Pending inspection and valuation requests.</li>
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/70 space-y-2">
                  <div className="flex items-center gap-2 text-amber-800 font-bold text-xs uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 text-amber-600" />
                    <span>Statutory Retention (If Applicable)</span>
                  </div>
                  <ul className="text-xs text-amber-950/80 space-y-1 list-disc pl-4 leading-relaxed">
                    <li>Completed tax invoices for paid inspection services (mandated under Indian GST Act).</li>
                    <li>RTO vehicle ownership transfer audit documents (mandated under Indian Motor Vehicles Act).</li>
                  </ul>
                </div>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                {user && (
                  <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-start gap-2.5">
                    <Lock className="w-4 h-4 text-blue-600 mt-0.5 shrink-0" />
                    <div>
                      <p className="font-bold">You are currently logged in</p>
                      <p className="text-blue-800/80">
                        Deleting this account will remove your verified profile (<strong>{user.phone || user.email || user.name}</strong>) and immediately sign you out across all devices.
                      </p>
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Registered Mobile Number or Email ID <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="e.g. 9908796677 or yourname@gmail.com"
                    className="w-full px-4 py-3 rounded-2xl border border-gray-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:border-rose-500 font-medium bg-[#FAF9F7]"
                  />
                  <p className="text-[11px] text-gray-500 mt-1">
                    Provide the phone number or email linked to your Recars account.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Reason for Account Deletion (Optional)
                  </label>
                  <select
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full px-4 py-3 rounded-2xl border border-gray-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:border-rose-500 font-medium bg-[#FAF9F7]"
                  >
                    <option value="No longer using the platform">No longer using the platform</option>
                    <option value="Already bought or sold my car">Already bought or sold my car</option>
                    <option value="Privacy or data concerns">Privacy or data concerns</option>
                    <option value="Switching to a different number/email">Switching to a different number/email</option>
                    <option value="Too many notifications or messages">Too many notifications or messages</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                {!isAuthenticated && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider">
                        Ownership Verification Code (OTP) <span className="text-rose-500">*</span>
                      </label>
                      <button
                        type="button"
                        onClick={handleSendDeleteOtp}
                        disabled={otpSending}
                        className="text-xs font-bold text-rose-600 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        {otpSending ? 'Sending...' : otpSent ? 'Resend Code' : 'Send Verification Code'}
                      </button>
                    </div>
                    {otpStatusMsg && (
                      <p className="text-xs font-semibold text-emerald-700">{otpStatusMsg}</p>
                    )}
                    <input
                      type="text"
                      inputMode="numeric"
                      required
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      placeholder="Enter 6-digit verification code"
                      className="w-full px-4 py-3 rounded-2xl border border-gray-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:border-rose-500 font-mono font-bold tracking-wider bg-[#FAF9F7]"
                    />
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                    Type &quot;<span className="text-rose-600 font-black">DELETE</span>&quot; to Confirm <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={confirmText}
                    onChange={(e) => setConfirmText(e.target.value)}
                    placeholder="Type DELETE"
                    className="w-full px-4 py-3 rounded-2xl border border-gray-300 text-sm focus:outline-hidden focus:ring-2 focus:ring-rose-500 focus:border-rose-500 font-bold tracking-wider uppercase bg-[#FAF9F7]"
                  />
                </div>

                {errorMessage && (
                  <div className="p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={!isFormValid || isSubmitting}
                    className="w-full py-3.5 px-6 rounded-2xl bg-rose-600 hover:bg-rose-700 disabled:bg-gray-200 disabled:text-gray-400 text-white font-extrabold text-sm transition-all shadow-xs cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>
                      {isSubmitting ? 'Processing Permanent Deletion...' : 'Permanently Delete My Account & Data'}
                    </span>
                  </button>
                </div>
              </form>

              {/* Help & Alternate Support Contact */}
              <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-gray-500">
                <div className="flex items-center gap-2">
                  <Mail className="w-3.5 h-3.5 text-[#D4A338]" />
                  <span>Manual Support: <a href="mailto:Recars.in@gmail.com?subject=Account%20Deletion%20Assistance" className="text-[#D4A338] font-bold underline">Recars.in@gmail.com</a></span>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-[#D4A338]" />
                  <span>Helpline: +91 99087 96677</span>
                </div>
                <div>
                  <Link href="/privacy" className="text-[#D4A338] font-bold underline">
                    Read Privacy Policy
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  );
}
