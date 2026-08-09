import { Link, useLocation } from "react-router-dom";
import { cn } from "../../lib/utils";
import { Menu, X, Heart } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  
  // Don't show full navbar on specific live views if preferred, but for now we'll keep a unified one or minimal one.
  const isLiveView = location.pathname.startsWith('/davetiye/') || location.pathname.startsWith('/ani-duvari/');

  if (isLiveView) return null; // We might want a custom minimal header for live views, handled inside those pages.

  const navLinks = [
    { name: "Ana Sayfa", href: "/" },
    { name: "Albümler", href: "/album-giris" },
    { name: "Şablonlar", href: "/sablonlar" },
    { name: "Sipariş Ver", href: "/siparis" },
    { name: "Yönetim", href: "/yonetim" },
  ];

  return (
    <nav className="sticky top-0 z-50 w-full bg-brand-ivory/80 backdrop-blur-md border-b border-brand-gold/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-20">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex flex-col">
              <span className="text-lg font-serif font-bold leading-none tracking-tight text-brand-slate">Polimersoft</span>
              <span className="text-[10px] uppercase tracking-widest text-brand-gold font-bold">Dijital Düğün Platformu</span>
            </div>
          </Link>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center gap-8 uppercase tracking-wider">
            {navLinks.map((link) => (
              <Link
                key={link.name}
                to={link.href}
                className={cn(
                  "text-sm font-medium transition-colors hover:text-brand-gold",
                  location.pathname === link.href ? "text-brand-gold border-b border-brand-gold" : "text-brand-slate/80"
                )}
              >
                {link.name}
              </Link>
            ))}
            <Link
              to="/siparis"
              className="bg-brand-slate text-brand-ivory px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-tighter hover:bg-brand-gold transition-all"
            >
              Sipariş Ver
            </Link>
          </div>

          {/* Mobile Nav Toggle */}
          <button
            className="md:hidden p-2 text-brand-slate"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Nav Menu */}
      {isOpen && (
        <div className="md:hidden bg-brand-ivory border-b border-brand-gold/10 px-4 py-4 space-y-2 shadow-lg">
          {navLinks.map((link) => (
            <Link
              key={link.name}
              to={link.href}
              className="block px-4 py-3 rounded-xl text-base font-medium text-brand-slate hover:bg-brand-gold/10"
              onClick={() => setIsOpen(false)}
            >
              {link.name}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
