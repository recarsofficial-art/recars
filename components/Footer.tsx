import Link from 'next/link';
import { Phone, Mail, MapPin } from 'lucide-react';
import Logo from './Logo';

export default function Footer() {
  return (
    <footer className="bg-[#FAF9F7] text-[#101216] border-t border-gray-200 pt-12 pb-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Main Footer Links */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-10 pb-12 border-b border-gray-200">
          {/* Brand info */}
          <div className="md:col-span-2 space-y-4">
            <div>
              <Logo size="lg" variant="horizontal" />
            </div>

            <p className="text-xs text-gray-600 leading-relaxed max-w-sm">
              Recars is India&apos;s most trusted verified pre-owned car marketplace. We combine rigorous 28+ point inspection engineering, transparent pricing, and doorstep convenience so every Indian can buy and sell with utmost confidence.
            </p>
            
            <div className="pt-2 space-y-2.5 text-xs text-gray-600">
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#D4A338]" />
                <a href="tel:+919908796677" className="hover:text-[#D4A338] transition-colors font-medium">
                  Customer Care: +91 99087 96677 (9 AM – 9 PM)
                </a>
                <span className="text-gray-300">|</span>
                <a
                  href="https://wa.me/919908796677?text=Hello%20Recars%20Team%2C%20I%20have%20an%20inquiry%20regarding%20pre-owned%20cars."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-600 hover:text-emerald-700 font-bold transition-colors"
                >
                  WhatsApp
                </a>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D4A338]" />
                <a href="mailto:Recars.in@gmail.com" className="hover:text-[#D4A338] transition-colors font-medium">
                  Support: Recars.in@gmail.com
                </a>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D4A338]" />
                <span>Recars Hub: Naimnagar, Hanamkonda, Warangal, Telangana - 506001</span>
              </div>
            </div>
          </div>

          {/* Quick links */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#101216] mb-4">
              Explore Marketplace
            </h5>
            <ul className="space-y-2.5 text-xs text-gray-600">
              <li><Link href="/buy" className="hover:text-[#D4A338] transition-colors">Browse All Cars</Link></li>
              <li><Link href="/buy?type=SUV" className="hover:text-[#D4A338] transition-colors">Used SUVs</Link></li>
              <li><Link href="/buy?type=Sedan" className="hover:text-[#D4A338] transition-colors">Used Sedans</Link></li>
              <li><Link href="/buy?type=Hatchback" className="hover:text-[#D4A338] transition-colors">Used Hatchbacks</Link></li>
              <li><Link href="/buy?type=Electric" className="hover:text-[#D4A338] transition-colors">Electric Vehicles</Link></li>
              <li><Link href="/buy?type=Luxury" className="hover:text-[#D4A338] transition-colors">Luxury Collection</Link></li>
            </ul>
          </div>

          {/* Selling & Services */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#101216] mb-4">
              Sell & Services
            </h5>
            <ul className="space-y-2.5 text-xs text-gray-600">
              <li><Link href="/?finder=true" className="hover:text-[#D4A338] text-[#D4A338] font-semibold transition-colors">Let Us Find Your Car 🔍</Link></li>
              <li><Link href="/pdi" className="hover:text-[#D4A338] text-[#D4A338] font-semibold transition-colors">Pre-Delivery Inspection (PDI) 🚗</Link></li>
              <li><Link href="/car-care" className="hover:text-[#D4A338] text-emerald-700 font-semibold transition-colors">Car Care & PPF Detailing ✨</Link></li>
              <li><Link href="/sell" className="hover:text-[#D4A338] transition-colors">Sell Your Car</Link></li>
              <li><Link href="/sell" className="hover:text-[#D4A338] transition-colors">Doorstep Inspection (₹999)</Link></li>
              <li><Link href="/why-recars#inspection" className="hover:text-[#D4A338] transition-colors">28+ Point Inspection</Link></li>
              <li><Link href="/finance" className="hover:text-[#D4A338] transition-colors">Car Loan & EMI Calculator</Link></li>
              <li><Link href="/insurance" className="hover:text-[#D4A338] transition-colors">Comprehensive Insurance</Link></li>
              <li><Link href="/why-recars#rc-transfer" className="hover:text-[#D4A338] transition-colors">RC Transfer Assistance</Link></li>
            </ul>
          </div>

          {/* Company */}
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-[#101216] mb-4">
              Company & Legal
            </h5>
            <ul className="space-y-2.5 text-xs text-gray-600">
              <li><Link href="/why-recars" className="hover:text-[#D4A338] transition-colors">Why Choose Recars</Link></li>
              <li><Link href="/buy?city=Warangal" className="hover:text-[#D4A338] font-bold text-amber-700 transition-colors">Cars in Warangal (Official Hub) ⭐</Link></li>
              <li><Link href="/account" className="hover:text-[#D4A338] transition-colors">Customer Portal</Link></li>
              <li><Link href="/privacy" className="hover:text-[#D4A338] transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-[#D4A338] transition-colors">Terms of Service</Link></li>
              <li><Link href="/delete-account" className="text-rose-600 hover:text-rose-700 font-semibold transition-colors">Delete Account</Link></li>
              <li><Link href="/admin" className="hover:text-[#D4A338] transition-colors">Admin Dashboard</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="pt-8 flex flex-col md:flex-row items-center justify-between text-[11px] text-gray-500 gap-4">
          <p>© 2026 Recars Technologies Private Limited. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-4 sm:gap-6">
            <Link href="/privacy" className="hover:text-[#D4A338] transition-colors">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-[#D4A338] transition-colors">Terms of Service</Link>
            <Link href="/delete-account" className="text-rose-600 hover:text-rose-700 font-medium transition-colors">Delete Account</Link>
            <Link href="/why-recars#inspection" className="hover:text-[#D4A338] transition-colors">Inspection Policy</Link>
            <Link href="/why-recars" className="hover:text-[#D4A338] transition-colors">Fair Price Guarantee</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
