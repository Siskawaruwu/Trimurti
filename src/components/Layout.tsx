import { useState } from "react";
import { Outlet, useNavigate, useLocation } from "react-router-dom";
import { setAuthenticated } from "../store/localStorage";

import { useLanguage } from "../contexts/LanguageContext";

const menuItems = [
  { key: "menu_dashboard", icon: "dashboard", path: "/" },
  { key: "menu_customers", icon: "group", path: "/customers" },
  { key: "menu_suppliers", icon: "local_shipping", path: "/suppliers" },
  { key: "menu_inventory", icon: "inventory_2", path: "/items" },
  { key: "menu_invoices", icon: "receipt_long", path: "/purchases" },
  { key: "menu_purchases", icon: "shopping_cart", path: "/supplier-orders" },
  { key: "menu_reports", icon: "assessment", path: "/reports" },
];

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const { t, language, setLanguage } = useLanguage();

  const handleLogout = () => {
    setAuthenticated(false);
    navigate("/login");
  };

  const SidebarContent = () => (
    <>
      <div className="flex items-center gap-4 mb-8">
        <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center border border-primary/30 shadow-[0_0_15px_rgba(187,199,221,0.2)] overflow-hidden">
          <img src="/logo.png" alt="Trimurti Logo" className="w-full h-full object-cover" />
        </div>
        <div>
          <h1 className="font-headline-md text-headline-md text-on-surface font-bold tracking-tight">{t('appName')}</h1>
          <p className="font-caption text-caption text-primary uppercase tracking-widest">{t('appSubtitle')}</p>
        </div>
      </div>
      
      <div className="flex flex-col gap-2 flex-grow overflow-y-auto custom-scrollbar">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== "/" && location.pathname.startsWith(item.path));
          return (
            <button
              key={item.key}
              onClick={() => {
                navigate(item.path);
                setMobileMenuOpen(false);
              }}
              className={`flex items-center gap-4 px-4 py-3 rounded-lg transition-all active:scale-[0.98] font-label-md text-label-md uppercase tracking-wider text-left w-full
                ${isActive 
                  ? "text-primary bg-secondary-container/30 border-r-2 border-primary" 
                  : "text-on-surface-variant hover:bg-white/5 hover:text-on-surface"
                }`}
            >
              <span className="material-symbols-outlined text-[20px]" style={isActive ? { fontVariationSettings: "'FILL' 1" } : {}}>
                {item.icon}
              </span>
              {t(item.key)}
            </button>
          );
        })}
      </div>
      
      <div className="mt-auto pt-6 border-t border-white/5">
        <div className="flex flex-col gap-2">
          <button 
            onClick={handleLogout}
            className="flex items-center gap-4 px-4 py-2 rounded-lg text-error hover:bg-error/10 transition-all font-label-md text-label-md uppercase tracking-wider w-full text-left"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
            {t('logout')}
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="bg-background text-on-surface font-body-md min-h-screen flex selection:bg-primary/30 w-full">
      {/* Desktop Sidebar */}
      <nav className="h-screen w-72 fixed left-0 top-0 z-50 bg-surface-container-low/90 backdrop-blur-2xl border-r border-white/5 p-6 gap-element-gap hidden md:flex flex-col">
        <SidebarContent />
      </nav>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-black/60 z-40 md:hidden backdrop-blur-sm"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}
      
      {/* Mobile Sidebar */}
      <nav className={`h-screen w-72 fixed top-0 z-50 bg-surface-container-low/95 backdrop-blur-2xl border-r border-white/5 p-6 gap-element-gap flex flex-col md:hidden transition-all duration-300 ${mobileMenuOpen ? "left-0" : "-left-full"}`}>
        <SidebarContent />
      </nav>

      {/* Main Content Wrapper */}
      <div className="flex-1 md:ml-72 flex flex-col min-h-screen">
        {/* TopNavBar */}
        <header className="w-full sticky top-0 z-30 bg-surface/80 backdrop-blur-xl border-b border-white/5 shadow-sm flex justify-between items-center px-gutter py-4">
          <div className="flex items-center gap-4">
            <button 
              className="md:hidden text-on-surface p-2 hover:bg-white/5 rounded-lg"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="material-symbols-outlined">menu</span>
            </button>
            <span className="font-headline-md text-headline-md font-semibold text-on-surface tracking-tight md:hidden">
              {t('appName')}
            </span>
          </div>
          
          <div className="flex items-center gap-6 ml-auto">
            <div className="flex items-center gap-3">
              <button 
                onClick={() => setLanguage(language === 'id' ? 'en' : 'id')}
                className="text-on-surface font-label-md px-3 py-1 rounded border border-white/10 hover:bg-white/5 transition-colors"
                title="Change Language"
              >
                {language.toUpperCase()}
              </button>
              <button className="text-on-surface-variant hover:text-primary transition-colors duration-200 cursor-pointer p-2 rounded-full hover:bg-white/5">
                <span className="material-symbols-outlined">notifications</span>
              </button>
              <div className="w-8 h-8 rounded-full bg-surface-container-highest border border-white/10 overflow-hidden ml-2 flex items-center justify-center text-primary font-label-md text-label-md">
                AD
              </div>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-gutter md:p-container-padding flex flex-col gap-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
