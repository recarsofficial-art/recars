import Link from 'next/link';
import SimpleHeader from '@/components/SimpleHeader';
import Footer from '@/components/Footer';
import { FileText, Shield, Scale, AlertCircle, CheckCircle2, Mail, Phone, MapPin } from 'lucide-react';

export const metadata = {
  title: 'Terms of Service | Recars — Trust Every Drive. Value Every Rupee.',
  description: 'Terms and conditions governing the use of Recars web and mobile platforms for automotive discovery, buying, selling, and inspection services.',
};

export default function TermsOfServicePage() {
  return (
    <div className="min-h-screen bg-[#FAF9F7] flex flex-col font-sans">
      <SimpleHeader />

      <main className="flex-1 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-28 sm:py-16">
        {/* Header Card */}
        <div className="bg-white rounded-3xl border border-[#E5E7EB] p-8 sm:p-10 shadow-xs mb-8 space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF5E8] text-[#D4A338] text-xs font-bold border border-[#EADBAC]">
            <Scale className="w-3.5 h-3.5" />
            <span>Recars Legal & User Agreement</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#101216] tracking-tight">
            Terms of Service
          </h1>
          <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
            Welcome to <strong>Recars</strong>. These Terms of Service (&quot;Terms&quot;) govern your access to and use of the website (<Link href="/" className="text-[#D4A338] underline font-semibold">recars.in</Link>), mobile applications on Android and iOS, physical experience hubs, and associated automotive inspection and brokerage services operated by <strong>Recars Technologies Private Limited</strong> (&quot;Recars&quot;, &quot;we&quot;, &quot;us&quot;, or &quot;our&quot;).
          </p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs text-gray-500 border-t border-gray-100">
            <span><strong>Effective Date:</strong> November 1, 2026</span>
            <span><strong>Last Updated:</strong> November 11, 2026</span>
            <span><strong>Jurisdiction:</strong> Warangal / Telangana, India</span>
          </div>
        </div>

        {/* Content Sections */}
        <div className="space-y-8 bg-white rounded-3xl border border-[#E5E7EB] p-8 sm:p-10 shadow-xs text-gray-700 leading-relaxed text-sm sm:text-base">
          {/* Section 1 */}
          <section className="space-y-3">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <FileText className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">1. Acceptance of Terms</h2>
            </div>
            <p>
              By accessing our platform, installing our mobile app, booking an inspection, or transacting with Recars, you agree to be bound by these Terms and our <Link href="/privacy" className="text-[#D4A338] underline font-semibold">Privacy Policy</Link>. If you do not agree to these Terms, please do not use our services.
            </p>
          </section>

          {/* Section 2 */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Shield className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">2. Our Services & Marketplace Roles</h2>
            </div>
            <p>Recars operates an integrated automotive ecosystem offering:</p>
            <ul className="list-disc pl-6 space-y-1.5 text-sm text-gray-600">
              <li><strong>Certified Pre-Owned Car Sales:</strong> Thoroughly inspected vehicles with verified paperwork, clear titles, and transparent pricing.</li>
              <li><strong>Doorstep & Showroom Vehicle Inspections:</strong> 28+ checkpoint technical assessments and showroom Pre-Delivery Inspections (PDI) conducted by certified automotive engineers.</li>
              <li><strong>Direct Sell Assistance:</strong> Facilitation of doorstep physical evaluation, accurate fair market valuation, and instant payout for pre-owned car sellers.</li>
              <li><strong>Auxiliary Services:</strong> Car loan EMI calculation, comprehensive insurance facilitation, and RTO title transfer documentation guidance.</li>
            </ul>
          </section>

          {/* Section 3 */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <CheckCircle2 className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">3. Vehicle Inspections & Engineering Reports</h2>
            </div>
            <p>
              Our inspection reports represent a professional technical evaluation of the vehicle&apos;s physical and diagnostic condition at the exact time and date of inspection. While our 28+ checkpoint inspection covers engine, transmission, body panels, structural chassis, electrical components, and suspension, it does not constitute a manufacturer warranty unless explicitly stated in writing.
            </p>
            <p className="text-xs text-gray-500">
              Buyers are encouraged to take a physical test drive and verify vehicle documentation prior to finalizing purchase agreements.
            </p>
          </section>

          {/* Section 4 */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Scale className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">4. Pricing, Bookings & Token Payments</h2>
            </div>
            <p>
              Prices displayed on our platform are transparent and quoted in Indian Rupees (INR). Token advances paid to reserve a certified vehicle are held under our buyer protection policy and can be refunded according to the terms specified at the time of reservation. Inspection booking fees for doorstep services are non-refundable once an engineer has been dispatched to the seller&apos;s physical location.
            </p>
          </section>

          {/* Section 5 */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <AlertCircle className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">5. User Obligations & Conduct</h2>
            </div>
            <p>When using Recars platforms, you agree not to:</p>
            <ul className="list-disc pl-6 space-y-1.5 text-sm text-gray-600">
              <li>Submit false, misleading, or stolen vehicle identification numbers (VIN / Chassis / Engine numbers).</li>
              <li>Provide manipulated odometer readings or conceal major accident history or insurance flood claims.</li>
              <li>Attempt to scrape, reverse engineer, or disrupt the operation of our websites, APIs, or mobile applications.</li>
              <li>Use the platform for any unlawful purpose under the Motor Vehicles Act (1988) or Indian Penal Code.</li>
            </ul>
          </section>

          {/* Section 6 */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Shield className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">6. Account Deletion & Data Privacy</h2>
            </div>
            <p>
              You maintain complete ownership of your personal data. You may request permanent deletion of your account and profile data at any time via our dedicated <Link href="/delete-account" className="text-[#D4A338] underline font-bold">Account Deletion Page</Link> or by emailing <a href="mailto:Recars.in@gmail.com" className="text-[#D4A338] underline font-bold">Recars.in@gmail.com</a>. Please see our <Link href="/privacy" className="text-[#D4A338] underline font-semibold">Privacy Policy</Link> for detailed data safety disclosures.
            </p>
          </section>

          {/* Section 7 */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Scale className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">7. Governing Law & Dispute Resolution</h2>
            </div>
            <p>
              These Terms are governed by and construed in accordance with the laws of the Republic of India. Any disputes arising out of or in connection with these Terms or the services of Recars shall be subject to the exclusive jurisdiction of the competent courts in Warangal / Hyderabad, Telangana, India.
            </p>
          </section>

          {/* Section 8: Contact */}
          <section className="space-y-3 pt-6 border-t border-gray-100">
            <div className="flex items-center gap-2.5 text-[#101216]">
              <Mail className="w-5 h-5 text-[#D4A338]" />
              <h2 className="text-xl font-bold">8. Grievance Redressal & Contact</h2>
            </div>
            <p>For any legal or service queries regarding these Terms, please contact our team:</p>
            <div className="p-5 rounded-2xl bg-[#FAF9F7] border border-[#E5E7EB] text-xs space-y-2 text-gray-700">
              <div className="flex items-center gap-2">
                <span className="font-bold text-[#101216]">Company:</span>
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
                <span>Phone: +91 99087 96677</span>
              </div>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
