'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  User,
  Heart,
  Calendar,
  Car,
  Clock,
  MapPin,
  CheckCircle2,
  Trash2,
  ArrowRight,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import CarCard from '@/components/CarCard';
import { useRecarsState } from '@/lib/store';
import { formatINR } from '@/lib/formatters';
import { SellRequest, TestDriveBooking } from '@/lib/types';
import { useAuth } from '@/lib/authContext';

function AccountTabWatcher({
  onTab,
}: {
  onTab: (tab: 'wishlist' | 'bookings' | 'selling' | 'profile') => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const t = searchParams.get('tab');
    if (t === 'wishlist' || t === 'bookings' || t === 'selling' || t === 'profile') {
      onTab(t);
    }
  }, [searchParams, onTab]);
  return null;
}

function AccountContent() {
  const router = useRouter();

  const {
    selectedCity,
    changeCity,
    wishlistIds,
    toggleWishlist,
    isWishlisted,
    cars,
    sellRequests: storeSellRequests,
    testDrives: storeTestDrives,
    refreshAuxiliaryData,
  } = useRecarsState();

  const { user, authToken, logout } = useAuth();
  const [liveSellRequests, setLiveSellRequests] = useState<SellRequest[]>([]);
  const [liveTestDrives, setLiveTestDrives] = useState<TestDriveBooking[]>([]);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [deletionSuccess, setDeletionSuccess] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isNativePlatform, setIsNativePlatform] = useState(false);

  useEffect(() => {
    const id = requestAnimationFrame(() => {
      try {
        const win = window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } };
        setIsNativePlatform(Boolean(win.Capacitor?.isNativePlatform?.()));
      } catch {}
    });
    return () => cancelAnimationFrame(id);
  }, []);

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    setDeleteError(null);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const res = await fetch('/api/account/delete', {
        method: 'POST',
        headers,
        credentials: 'include',
        body: JSON.stringify({
          confirm: true,
          confirmText: 'DELETE',
        }),
      });
      const data = await res.json();
      if (data.success) {
        setDeletionSuccess(true);
        setTimeout(() => {
          logout();
          router.push('/');
        }, 1800);
      } else {
        setDeleteError(data.error || 'Failed to delete account');
      }
    } catch {
      setDeleteError('Network error. Please try again or email Recars.in@gmail.com.');
    } finally {
      setIsDeletingAccount(false);
    }
  };

  useEffect(() => {
    refreshAuxiliaryData();
    const fetchFreshData = () => {
      fetch('/api/sell')
        .then((r) => r.json())
        .then((d) => {
          if (d?.customerCars?.length > 0) setLiveSellRequests(d.customerCars);
        })
        .catch(() => {});
      fetch('/api/test-drive')
        .then((r) => r.json())
        .then((d) => {
          if (d?.testDrives?.length > 0) setLiveTestDrives(d.testDrives);
        })
        .catch(() => {});
    };

    fetchFreshData();
  }, [refreshAuxiliaryData]);

  const sellRequests = liveSellRequests.length > 0 ? liveSellRequests : storeSellRequests;
  const testDrives = liveTestDrives.length > 0 ? liveTestDrives : storeTestDrives;

  const [activeTab, setActiveTab] = useState<'wishlist' | 'bookings' | 'selling' | 'profile'>('wishlist');

  const wishlistedCars = cars.filter((c) => wishlistIds.includes(c.id));

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F7]">
      <Suspense fallback={null}>
        <AccountTabWatcher onTab={setActiveTab} />
      </Suspense>
      <Navbar
        selectedCity={selectedCity}
        onSelectCity={changeCity}
        wishlistCount={wishlistIds.length}
      />

      <div className="bg-white border-b border-[#E5E7EB] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-full bg-[#FAF5E8] border-2 border-[#D4A338] text-[#D4A338] flex items-center justify-center font-black text-xl shadow-xs">
              {user?.name ? user.name.slice(0, 2).toUpperCase() : 'RC'}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#101216]">
                  {user?.name || 'Customer Account'}
                </h1>
                <span className="px-2 py-0.5 rounded-full bg-[#F0F9F4] text-[#237A52] text-[10px] font-bold border border-[#D1EAD9]">
                  Verified Account
                </span>
              </div>
              <p className="text-xs text-[#6B7078]">
                {user?.phone ? `+91 ${user.phone}` : user?.email || 'Active Session'} • {selectedCity}
              </p>
            </div>
          </div>

          {!isNativePlatform && (
            <div className="flex items-center gap-2">
              <Link
                href="/admin"
                className="px-4 py-2 rounded-xl bg-[#FAF5E8] border border-[#EADBAC] text-xs font-bold text-[#D4A338] hover:bg-[#F5ECDA] transition-colors"
              >
                Admin Dashboard
              </Link>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex-1 w-full space-y-6">
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-[#E5E7EB] pb-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('wishlist')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'wishlist'
                ? 'bg-[#181614] text-white shadow-xs'
                : 'text-[#6B7078] hover:text-[#101216] bg-white border border-[#E5E7EB]'
            }`}
          >
            <Heart className="w-4 h-4" />
            <span>Saved Cars ({wishlistIds.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('bookings')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'bookings'
                ? 'bg-[#181614] text-white shadow-xs'
                : 'text-[#6B7078] hover:text-[#101216] bg-white border border-[#E5E7EB]'
            }`}
          >
            <Calendar className="w-4 h-4" />
            <span>Test Drive Bookings ({testDrives.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('selling')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'selling'
                ? 'bg-[#181614] text-white shadow-xs'
                : 'text-[#6B7078] hover:text-[#101216] bg-white border border-[#E5E7EB]'
            }`}
          >
            <Car className="w-4 h-4" />
            <span>Sell Requests ({sellRequests.length})</span>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            className={`flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'profile'
                ? 'bg-[#181614] text-white shadow-xs'
                : 'text-[#6B7078] hover:text-[#101216] bg-white border border-[#E5E7EB]'
            }`}
          >
            <User className="w-4 h-4" />
            <span>Profile Settings</span>
          </button>
        </div>

        {/* Tab 1: Saved Wishlist Cars */}
        {activeTab === 'wishlist' && (
          <div>
            {wishlistedCars.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {wishlistedCars.map((car) => (
                  <CarCard
                    key={car.id}
                    car={car}
                    isWishlisted={true}
                    onToggleWishlist={toggleWishlist}
                  />
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-[#E5E7EB] p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#FAF5E8] text-[#D4A338] flex items-center justify-center mx-auto">
                  <Heart className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-[#101216]">Your Wishlist is Empty</h3>
                <p className="text-xs text-[#6B7078] max-w-sm mx-auto">
                  Click the heart icon on any vehicle card to save it here for quick comparisons and booking test drives.
                </p>
                <div className="pt-2">
                  <Link
                    href="/buy"
                    className="px-6 py-2.5 rounded-full bg-[#181614] text-white border border-[#D4A338]/50 ring-1 ring-[#D4A338]/30 text-xs font-bold hover:bg-[#252320]"
                  >
                    Browse Featured Cars
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Test Drive Bookings */}
        {activeTab === 'bookings' && (
          <div className="space-y-4">
            {testDrives.length > 0 ? (
              <div className="space-y-4">
                {testDrives.map((td) => (
                  <div
                    key={td.id}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-14 rounded-xl overflow-hidden bg-[#FAF9F7] flex-shrink-0">
                        <img src={td.carImage} alt={td.carTitle} className="w-full h-full object-cover" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-[#101216]">{td.carTitle}</h4>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#F0F9F4] text-[#237A52] border border-[#D1EAD9]">
                            {td.status}
                          </span>
                        </div>
                        <p className="text-xs text-[#6B7078] mt-0.5">
                          Booking ID: {td.id} • {td.type}
                        </p>
                        <p className="text-xs font-semibold text-[#D4A338] mt-0.5">
                          Scheduled: {td.preferredDate} ({td.preferredTimeSlot})
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 self-end sm:self-center">
                      <Link
                        href={`/cars/${td.carId}`}
                        className="px-4 py-2 rounded-xl bg-[#FAF9F7] hover:bg-[#FAF5E8] border border-[#E5E7EB] text-xs font-bold text-[#101216]"
                      >
                        View Vehicle
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-[#E5E7EB] p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#FAF5E8] text-[#D4A338] flex items-center justify-center mx-auto">
                  <Calendar className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-[#101216]">No Active Test Drives</h3>
                <p className="text-xs text-[#6B7078] max-w-sm mx-auto">
                  You haven&apos;t scheduled any test drives yet. Schedule doorstep test drives with zero obligations.
                </p>
                <div className="pt-2">
                  <Link
                    href="/buy"
                    className="px-6 py-2.5 rounded-full bg-[#181614] text-white border border-[#D4A338]/50 ring-1 ring-[#D4A338]/30 text-xs font-bold hover:bg-[#252320]"
                  >
                    Explore Inventory
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Selling Requests */}
        {activeTab === 'selling' && (
          <div className="space-y-4">
            {sellRequests.length > 0 ? (
              <div className="space-y-4">
                {sellRequests.map((req) => (
                  <div
                    key={req.id}
                    className="bg-white rounded-2xl border border-[#E5E7EB] p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h4 className="font-bold text-sm text-[#101216]">
                          {req.year} {req.make} {req.model} ({req.variant})
                        </h4>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#FAF5E8] text-[#D4A338] border border-[#EADBAC]">
                          {req.status}
                        </span>
                      </div>
                      <p className="text-xs text-[#6B7078] mt-1">
                        Reg No: {req.registrationNumber || 'TS 09 EA 4589'} • Ref: {req.id}
                      </p>
                      {(req.expectedPrice || req.suggestedListingPrice) && (
                        <p className="text-xs font-bold text-[#D4A338] mt-1 flex items-center gap-1.5">
                          <span>Your Asking Price:</span>
                          <span className="bg-[#FAF5E8] px-2 py-0.5 rounded-full border border-[#EADBAC]">
                            ₹{((req.expectedPrice || req.suggestedListingPrice || 0) / 100000).toFixed(2)} Lakh (₹{(req.expectedPrice || req.suggestedListingPrice || 0).toLocaleString('en-IN')})
                          </span>
                        </p>
                      )}
                      <p className="text-xs font-semibold text-[#101216] mt-1">
                        Price Evaluation: <span className="text-[#237A52] font-bold">Physical Doorstep Inspection (Offer given on inspection)</span>
                      </p>
                      <p className="text-[11px] text-[#6B7078]">
                        Home Inspection: {req.preferredInspectionDate} ({req.preferredInspectionTime}) in {req.sellerCity}
                      </p>
                    </div>

                    <div className="self-end sm:self-center">
                      <span className="text-xs font-bold text-[#237A52] flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Engineer Assigned</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-white rounded-3xl border border-[#E5E7EB] p-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-[#FAF5E8] text-[#D4A338] flex items-center justify-center mx-auto">
                  <Car className="w-8 h-8" />
                </div>
                <h3 className="text-lg font-bold text-[#101216]">No Car Selling Requests</h3>
                <p className="text-xs text-[#6B7078] max-w-sm mx-auto">
                  Ready to upgrade? Sell your vehicle with certified doorstep inspection and same-day payment.
                </p>
                <div className="pt-2">
                  <Link
                    href="/sell"
                    className="px-6 py-2.5 rounded-full bg-[#181614] text-white border border-[#D4A338]/50 ring-1 ring-[#D4A338]/30 text-xs font-bold hover:bg-[#252320]"
                  >
                    Start Selling Process
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Profile Settings */}
        {activeTab === 'profile' && (
          <div className="bg-white rounded-3xl border border-[#E5E7EB] p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
            <h3 className="font-bold text-base text-[#101216] border-b border-[#E5E7EB] pb-3">
              Customer Profile Information
            </h3>

            <div className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-[#101216] mb-1">Full Legal Name</label>
                <input
                  type="text"
                  key={user?.id ? `name-${user.id}` : 'guest-name'}
                  defaultValue={user?.name || ''}
                  placeholder="Enter full name"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E5E7EB] rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#101216] mb-1">Registered Phone</label>
                <input
                  type="text"
                  key={user?.id ? `phone-${user.id}` : 'guest-phone'}
                  defaultValue={user?.phone ? `+91 ${user.phone}` : ''}
                  placeholder="Enter registered mobile"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E5E7EB] rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#101216] mb-1">Email Address</label>
                <input
                  type="email"
                  key={user?.id ? `email-${user.id}` : 'guest-email'}
                  defaultValue={user?.email || ''}
                  placeholder="Enter email address"
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E5E7EB] rounded-xl focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-bold text-[#101216] mb-1">Default City Hub</label>
                <input
                  type="text"
                  defaultValue={selectedCity}
                  className="w-full px-3.5 py-2.5 bg-[#FAF9F7] border border-[#E5E7EB] rounded-xl focus:outline-none"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="button"
                className="px-6 py-2.5 rounded-full bg-[#181614] text-white border border-[#D4A338]/50 ring-1 ring-[#D4A338]/30 text-xs font-bold"
              >
                Save Preferences
              </button>
            </div>

            {/* Account Privacy & Store Compliance */}
            <div className="mt-8 pt-6 border-t border-gray-100 space-y-3">
              <div className="flex items-center gap-2 text-rose-600">
                <Trash2 className="w-4 h-4" />
                <h4 className="font-bold text-xs uppercase tracking-wider">Account Security & Privacy</h4>
              </div>
              <p className="text-xs text-gray-500 leading-relaxed">
                You can permanently delete your Recars account and all associated personal data at any time. This action is irreversible and purges your profile, contact records, and preferences in accordance with Google Play and Apple App Store compliance guidelines.
              </p>
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-1">
                <Link
                  href="/privacy#account-deletion"
                  className="text-xs font-bold text-gray-600 hover:text-[#D4A338] underline"
                >
                  View Data Retention Policy
                </Link>
                <button
                  type="button"
                  onClick={() => setShowDeleteModal(true)}
                  className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold border border-rose-200 transition-colors cursor-pointer"
                >
                  Delete My Account & Data
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Account Deletion Confirmation Modal */}
        {showDeleteModal && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
                <Trash2 className="w-6 h-6" />
              </div>
              <div className="text-center space-y-1">
                <h3 className="font-extrabold text-lg text-[#101216]">
                  Delete Recars Account?
                </h3>
                <p className="text-xs text-gray-500 leading-relaxed">
                  Are you sure you want to permanently delete your account ({user?.email || user?.phone || 'Guest Profile'})? All personal data, saved vehicles, and preferences will be permanently wiped.
                </p>
              </div>

              {deleteError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold text-center">
                  {deleteError}
                </div>
              )}

              {deletionSuccess ? (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold text-center">
                  Account successfully deleted. Logging out...
                </div>
              ) : (
                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDeleteModal(false)}
                    disabled={isDeletingAccount}
                    className="flex-1 py-2.5 rounded-xl border border-gray-200 text-xs font-bold text-gray-700 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    disabled={isDeletingAccount}
                    className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {isDeletingAccount ? 'Deleting...' : 'Yes, Permanently Delete'}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}

export default function AccountPage() {
  return <AccountContent />;
}
