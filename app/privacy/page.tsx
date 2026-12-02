import Link from 'next/link';
import SimpleHeader from '@/components/SimpleHeader';
import Footer from '@/components/Footer';
import { Shield, Lock, FileText, UserCheck, Trash2, Mail, Phone, MapPin, Eye, CheckCircle2 } from 'lucide-react';

export const metadata = {
  title: 'Privacy Policy | Recars — Trust Every Drive. Value Every Rupee.',
  description: 'Official privacy policy, data safety practices, and user data rights for Recars web and mobile platforms.',
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col font-sans">
      <SimpleHeader />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 sm:py-16">
        {/* Top Header Card */}
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-8 sm:p-10 shadow-xs mb-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF5E8] text-[#D4A338] text-xs font-bold border border-[#EADBAC]">
            <Shield className="w-3.5 h-3.5" />
            <span>Recars Compliance & Legal</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#101216] tracking-tight">
            Privacy Policy & Data Safety
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            <strong>Recars Technologies Private Limited</strong> (&quot;Recars&quot;, &quot;we&quot;, &quot;our&quot;, or &quot;us&quot;) is committed to protecting your privacy and personal data. This Privacy Policy details how we collect, use, store, and safeguard your information when you use our website (<Link href="/" className="text-[#D4A338] underline font-semibold">recars.in</Link>) and our official mobile applications on Android (Google Play) and iOS (Apple App Store).
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs text-gray-500 border-t border-gray-100">
            <span><strong>Effective Date:</strong> November 1, 2026</span>
            <span><strong>Last Updated:</strong> November 5, 2026</span>
            <span><strong>Governing Law:</strong> Republic of India</span>
          </div>
        </div>

        {/* Content Sections */}
        <div className="space-y-8 bg-white rounded-3xl border border-[#E5E7EB] p-8 sm:p-10 shadow-xs text-gray-700 leading-relaxed text-sm sm:text-base">
          {/* Section 1 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <FileText className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">1. Information We Collect</h2>
            </div>
            <p>
              We collect information that you provide directly to us to facilitate vehicle sales, doorstep physical inspections, showroom Pre-Delivery Inspections (PDI), test drives, and vehicle inquiries:
            </p>
            <ul className="list-disc pl-6 space-y-2 text-sm text-gray-600">
              <li>
                <strong>Personal Contact Details:</strong> Full name, telephone/mobile number, email address, residential city, and physical address for doorstep inspection scheduling.
              </li>
              <li>
                <strong>Vehicle Data (Sellers & Inquiries):</strong> Vehicle registration numbers, make, model, trim/variant, manufacturing and registration year, fuel type, transmission, odometer reading (km), ownership sequence, insurance coverage details, and maintenance notes.
              </li>
              <li>
                <strong>Vehicle Photographs:</strong> Customer-uploaded exterior and interior photos of vehicles submitted for selling evaluation, certification, and hub inventory listings.
              </li>
              <li>
                <strong>Transactional & Inspection Information:</strong> Engineer inspection reports (28+ and 50+ checkpoints), pricing estimates, scheduled inspection appointment slots, and negotiations.
              </li>
              <li>
                <strong>Device & Network Information:</strong> IP address, device operating system version, browser/app identifier, and error logs required for platform security and fraud prevention.
              </li>
            </ul>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Eye className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">2. How We Use Your Information</h2>
            </div>
            <p>Your information is used strictly to deliver our automotive marketplace and inspection services:</p>
            <ul className="list-disc pl-6 space-y-1.5 text-sm text-gray-600">
              <li>To schedule certified automotive engineers for doorstep physical evaluations and showroom PDI inspections.</li>
              <li>To connect verified buyers with vehicles and provide requested price quotes or test drive appointments.</li>
              <li>To evaluate market pricing using verified historical trade data and condition metrics.</li>
              <li>To verify vehicle authenticity against RTO registries and prevent fraudulent listings.</li>
              <li>To communicate service updates, appointment confirmations, and counteroffer alerts via SMS, WhatsApp, and email.</li>
              <li>To maintain compliance with Indian motor vehicle regulations and platform fraud monitoring.</li>
            </ul>
          </section>

          {/* Section 3: Mobile Permissions */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Lock className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">3. Mobile Device Permissions (Google Play & App Store)</h2>
            </div>
            <p>
              Our Android and iOS mobile applications only request device permissions when strictly necessary for user-initiated actions:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs pt-2">
              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-[#E5E7EB] space-y-1">
                <span className="font-bold text-[#101216] block text-sm">📷 Camera Access (Optional)</span>
                <p className="text-gray-500">
                  Used solely when you choose to take live photos of your vehicle for sell evaluation or inspection uploads.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-[#FAF9F7] border border-[#E5E7EB] space-y-1">
                <span className="font-bold text-[#101216] block text-sm">🖼️ Photo Library Access (Optional)</span>
                <p className="text-gray-500">
                  Used exclusively when you select existing vehicle photos from your gallery to upload to your listing.
                </p>
              </div>
            </div>
            <p className="text-xs text-gray-500">
              Denying these permissions does not restrict browsing, searching, or viewing car details. We do not access contacts, location in background, microphone, SMS, or push notifications in this release.
            </p>
          </section>

          {/* Section 3B: Third-Party Infrastructure & Analytics */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Shield className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">4. Third-Party Services & Infrastructure</h2>
            </div>
            <p className="text-sm text-gray-600">
              Recars uses vetted cloud providers solely to authenticate accounts, store marketplace records, and maintain platform reliability:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-sm text-gray-600">
              <li><strong>Supabase (PostgreSQL):</strong> Primary encrypted database hosting vehicle listings, inquiries, test drives, sell valuations, and verified customer records.</li>
              <li><strong>Google Sign-In &amp; Firebase (Authentication &amp; Analytics):</strong> Used for optional federated login, OTP identity verification, and aggregated usage diagnostics.</li>
              <li><strong>Recars Verified Email Service (SMTP):</strong> Delivers OTP verification codes and transactional appointment updates.</li>
            </ul>
          </section>

          {/* Section 4: Data Security & Storage */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Shield className="w-5 h-5 text-emerald-600" />
              <h2 className="text-xl font-bold">5. Data Security, Retention &amp; Storage</h2>
            </div>
            <p>
              We implement industry-standard technical and organizational security measures:
            </p>
            <ul className="list-disc pl-6 space-y-1.5 text-sm text-gray-600">
              <li>All web and mobile communication is encrypted in transit using Transport Layer Security (TLS 1.3 / HTTPS).</li>
              <li>Database records are stored in encrypted PostgreSQL database clusters with restricted network firewalls.</li>
              <li>Vehicle photographs are processed, optimized, and served through secure, validated content endpoints.</li>
              <li>We never store credit card or net banking credentials on our servers. Inspection fees are settled physically on inspection or via verified payment processors.</li>
            </ul>
          </section>

          {/* Section 5: Account & Data Deletion */}
          <section id="account-deletion" className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Trash2 className="w-5 h-5 text-rose-600" />
              <h2 className="text-xl font-bold">6. Account & Personal Data Deletion Rights (App Store & Google Play)</h2>
            </div>
            <p>
              In full compliance with <strong>Google Play Store Data Safety</strong>, <strong>Apple App Store Guideline 5.1.1(v)</strong>, and India&apos;s <strong>Digital Personal Data Protection Act (DPDPA)</strong>, you have the absolute right to request the complete deletion of your Recars account and associated personal data at any time without fee:
            </p>
            <div className="p-5 rounded-2xl bg-rose-50/80 border border-rose-200 text-xs text-rose-950 space-y-3">
              <span className="font-bold text-sm block text-rose-900">How to Delete Your Recars Account & Data:</span>
              <p>
                <strong>1. Dedicated Web Deletion Portal:</strong> You can initiate immediate deletion without reinstalling the app at{' '}
                <Link href="/delete-account" className="underline font-black text-rose-700 hover:text-rose-900">
                  recars.in/delete-account
                </Link>.
              </p>
              <p>
                <strong>2. Inside the Mobile App:</strong> Open the side navigation menu (or Customer Profile) → tap <strong>&quot;Account Deletion & Data Privacy&quot;</strong> (or go to <Link href="/account" className="underline font-bold">recars.in/account</Link>) → Click <strong>&quot;Delete My Account & Personal Data&quot;</strong>.
              </p>
              <p>
                <strong>3. Via Direct Email:</strong> Email our compliance officer at{' '}
                <a href="mailto:Recars.in@gmail.com?subject=Account%20Deletion%20Request" className="underline font-bold text-rose-700">
                  Recars.in@gmail.com
                </a>{' '}
                with the subject <em>&quot;Account Deletion Request&quot;</em>.
              </p>

              <div className="pt-2 border-t border-rose-200/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="font-bold block text-rose-900">Data Deleted Immediately:</span>
                  <span>Customer profile, phone number, email, vehicle search history, wishlist, and session tokens.</span>
                </div>
                <div>
                  <span className="font-bold block text-rose-900">Statutory Retention (If Any):</span>
                  <span>Completed tax invoices and RTO title transfer documentation retained strictly as mandated by Indian Law.</span>
                </div>
              </div>

              <div className="pt-2">
                <Link
                  href="/delete-account"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-colors shadow-2xs"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Go to Account Deletion Page</span>
                </Link>
              </div>
            </div>
          </section>

          {/* Section 6: Contact Information */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <UserCheck className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">7. Contact Our Grievance & Compliance Officer</h2>
            </div>
            <p>
              For privacy queries, data access requests, or regulatory questions, you may contact our designated Grievance Officer:
            </p>
            <div className="p-5 rounded-2xl bg-[#FAF9F7] border border-[#E5E7EB] text-xs space-y-2 text-gray-700">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#101216]">Entity:</span>
                <span>Recars Technologies Private Limited</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D4A338]" />
                <span>Naimnagar, Hanamkonda, Warangal, Telangana - 506001, India</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D4A338]" />
                <span>Email: <a href="mailto:Recars.in@gmail.com" className="text-[#D4A338] font-semibold underline">Recars.in@gmail.com</a></span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#D4A338]" />
                <span>Helpline: +91 99087 96677 (Monday – Saturday, 9:00 AM – 8:00 PM IST)</span>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
