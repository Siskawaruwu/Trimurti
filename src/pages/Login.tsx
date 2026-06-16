import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { setAuthenticated } from "../store/localStorage";
import { useLanguage } from "../contexts/LanguageContext";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();
  const { t } = useLanguage();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim() === "admintrimurti28@gmail.com" && (password === "Trimurti06" || password === "Trimurti06#")) {
      setAuthenticated(true);
      navigate("/");
    } else {
      alert("Email atau kata sandi salah");
    }
  };

  return (
    <div className="bg-background text-on-surface font-body-md min-h-screen flex items-center justify-center relative overflow-hidden selection:bg-primary/30">
      {/* Decorative background elements matching Logistics Elite */}
      <div className="absolute top-[-15%] left-[-10%] w-[500px] h-[500px] rounded-full bg-[radial-gradient(circle,rgba(187,199,221,0.05)_0%,transparent_70%)] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] rounded-full bg-[radial-gradient(circle,rgba(187,199,221,0.08)_0%,transparent_70%)] pointer-events-none"></div>

      {/* Glass Card */}
      <div className="relative z-10 w-full max-w-[420px] mx-4 p-10 rounded-2xl bg-surface-container/60 backdrop-blur-xl border border-white/10 shadow-[0_25px_60px_rgba(0,0,0,0.5)] flex flex-col gap-6">
        
        {/* Logo Area */}
        <div className="flex flex-col items-center mb-2">
          <div className="w-16 h-16 rounded-2xl bg-surface-container-highest flex items-center justify-center border border-white/10 shrink-0 overflow-hidden">
            <img src="/logo.png" alt="Trimurti Logo" className="w-full h-full object-cover" />
          </div>
          <h1 className="font-headline-lg-mobile md:font-headline-lg text-headline-lg-mobile md:text-headline-lg font-bold text-on-surface tracking-tight mt-4">
            {t('appName')}
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-2 text-center">
            {t('loginToContinue')}
          </p>
        </div>

        <form onSubmit={handleLogin} className="flex flex-col gap-5">
          {/* Email Field */}
          <div className="flex flex-col gap-2">
            <label className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">{t('emailLabel') || "Email"}</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">mail</span>
              <input 
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-surface-container-highest border border-white/10 rounded-xl pl-12 pr-4 py-3 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all placeholder:text-on-surface-variant/50"
                placeholder="admintrimurti28@gmail.com"
                required
              />
            </div>
          </div>

          {/* Password Field */}
          <div className="flex flex-col gap-2">
            <label className="font-label-md text-label-md text-on-surface-variant uppercase tracking-wider">{t('passwordLabel')}</label>
            <div className="relative">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px]">lock</span>
              <input 
                type={showPassword ? "text" : "password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-surface-container-highest border border-white/10 rounded-xl pl-12 pr-12 py-3 text-body-md font-body-md text-on-surface focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/50 transition-all"
                placeholder="••••••••"
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors p-1"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between mt-2">
            <label className="flex items-center gap-2 cursor-pointer group">
              <div className="w-5 h-5 rounded border border-white/20 flex items-center justify-center group-hover:border-primary/50 transition-colors">
                <span className="material-symbols-outlined text-[16px] text-primary opacity-0 group-active:opacity-100 transition-opacity">check</span>
              </div>
              <span className="font-body-md text-body-md text-on-surface-variant group-hover:text-on-surface transition-colors">{t('rememberMe')}</span>
            </label>
            <a href="#" className="font-label-md text-label-md text-primary hover:text-primary-fixed transition-colors">
              {t('forgotPassword')}
            </a>
          </div>

          <button 
            type="submit"
            className="w-full py-3.5 bg-primary text-on-primary rounded-xl font-label-md text-label-md uppercase tracking-wider hover:bg-primary/90 transition-colors shadow-[0_0_20px_rgba(187,199,221,0.2)] mt-4 active:scale-[0.98]"
          >
            {t('signInButton')}
          </button>
          
        </form>
      </div>
    </div>
  );
}
