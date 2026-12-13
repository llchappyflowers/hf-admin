import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mail, Lock, User, Phone, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useTheme } from '../context/ThemeContext';
import { Navigate, useLocation } from 'react-router-dom';

export const LoginView = () => {
  const {
    user,
    handleLogin,
    handleRegister,
    handleSetPassword,
    authError,
    setAuthError,
    requireSetPassword,
    setRequireSetPassword,
    pendingEmail
  } = useApp();

  const { theme } = useTheme();

  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showRegister, setShowRegister] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);

  const [registerFirstName, setRegisterFirstName] = useState('');
  const [registerLastName, setRegisterLastName] = useState('');
  const [registerPhone, setRegisterPhone] = useState('');
  const [registerEmail, setRegisterEmail] = useState('');
  const [registerPassword, setRegisterPassword] = useState('');
  const [showRegisterPassword, setShowRegisterPassword] = useState(false);

  const [setPasswordNew, setSetPasswordNew] = useState('');
  const [setPasswordConfirm, setSetPasswordConfirm] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showNewPasswordConfirm, setShowNewPasswordConfirm] = useState(false);

  const location = useLocation();
  const from = location.state?.from?.pathname || "/dashboard";

  if (user) {
    return <Navigate to={from} replace />;
  }

  const passwordStrength = (pwd: string) => {
    if (!pwd) return 0;
    let strength = 0;
    if (pwd.length >= 8) strength++;
    if (/[a-z]/.test(pwd) && /[A-Z]/.test(pwd)) strength++;
    if (/\d/.test(pwd)) strength++;
    if (/[^a-zA-Z\d]/.test(pwd)) strength++;
    return strength;
  };

  const strength = passwordStrength(registerPassword);

  const onLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    await handleLogin(loginIdentifier, loginPassword);
    setLoading(false);
  };

  const onRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (registerPassword.length < 6) {
      setAuthError('Нууц үг дор хаяж 6 тэмдэгттэй байх ёстой');
      return;
    }
    setLoading(true);
    await handleRegister(registerFirstName, registerLastName, registerEmail, registerPassword, registerPhone);
    setLoading(false);
  };

  const onSetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (setPasswordNew !== setPasswordConfirm) {
      setAuthError('Нууц үгнүүд таарахгүй байна');
      return;
    }
    if (setPasswordNew.length < 6) {
      setAuthError('Нууц үг дор хаяж 6 тэмдэгттэй байх ёстой');
      return;
    }
    setLoading(true);
    await handleSetPassword(pendingEmail, setPasswordNew);
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-white dark:bg-gradient-to-br dark:from-zinc-950 dark:via-black dark:to-zinc-900 flex items-center justify-center p-4 overflow-hidden transition-colors">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {theme === 'dark' && (
          <>
            <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-gradient-to-bl from-primary/10 to-transparent rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute -bottom-1/2 -left-1/2 w-full h-full bg-gradient-to-tr from-emerald-500/5 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          </>
        )}
        {theme === 'light' && (
          <>
            <div className="absolute -top-1/2 -right-1/2 w-full h-full bg-gradient-to-bl from-primary/5 to-transparent rounded-full blur-3xl animate-pulse"></div>
            <div className="absolute -bottom-1/2 -left-1/2 w-full h-full bg-gradient-to-tr from-emerald-500/3 to-transparent rounded-full blur-3xl animate-pulse" style={{ animationDelay: '1s' }}></div>
          </>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={requireSetPassword ? 'setpassword' : showRegister ? 'register' : 'login'}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          className="w-full max-w-md relative z-10"
        >
          {/* Card */}
          <div className="bg-white dark:bg-zinc-900/60 backdrop-blur-2xl border border-zinc-200 dark:border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden transition-colors">
            {/* Header */}
            <div className="relative h-32 bg-gradient-to-r from-primary/10 via-transparent to-emerald-500/10 dark:from-primary/20 dark:to-emerald-500/10 border-b border-zinc-200 dark:border-white/10 flex flex-col items-center justify-center transition-colors">
              <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]"></div>
              <div className="w-16 h-16 bg-white dark:bg-white text-zinc-900 rounded-2xl flex items-center justify-center shadow-xl relative z-10">
                <img src="/logo.png" alt="logo" className="w-full h-full object-contain p-2" />
              </div>
            </div>

            {/* Content */}
            <div className="p-10">
              <div className="text-center mb-8">
                <h1 className="text-3xl font-black text-zinc-900 dark:text-white mb-1 tracking-tight">Happy Flowers LLC</h1>
                <p className="text-zinc-500 dark:text-zinc-400 text-xs font-bold uppercase tracking-widest">Системийн удирдлагын портал</p>
              </div>

              {requireSetPassword ? (
                <form onSubmit={onSetPassword} className="space-y-5">
                  <div className="bg-blue-500/10 border border-blue-500/30 rounded-xl p-4 flex gap-3 mb-6">
                    <AlertCircle className="text-blue-400 flex-shrink-0" size={20} />
                    <p className="text-blue-200 dark:text-blue-200 text-sm">Анх удаа нэвтэрч байна. Нууц үгээ шинээр тохируулна уу.</p>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">Шинэ нууц үг</label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        placeholder="Дор хаяж 6 тэмдэгт"
                        value={setPasswordNew}
                        onChange={(e) => setSetPasswordNew(e.target.value)}
                        className="w-full pl-12 pr-12 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-zinc-500 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 dark:focus:ring-primary/50 transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300"
                      >
                        {showNewPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">Нууц үг давтах</label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                      <input
                        type={showNewPasswordConfirm ? 'text' : 'password'}
                        placeholder="Нууц үг давтах"
                        value={setPasswordConfirm}
                        onChange={(e) => setSetPasswordConfirm(e.target.value)}
                        className="w-full pl-12 pr-12 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-zinc-500 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 dark:focus:ring-primary/50 transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPasswordConfirm(!showNewPasswordConfirm)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300"
                      >
                        {showNewPasswordConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex gap-2">
                      <AlertCircle className="text-red-400 flex-shrink-0" size={18} />
                      <p className="text-red-200 dark:text-red-200 text-sm">{authError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-primary to-primary hover:shadow-lg hover:shadow-primary/30 text-white font-black py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : null}
                    {loading ? 'Хадгалж байна...' : 'Нууц үг хадгалах'}
                  </button>

                  <button
                    type="button"
                    onClick={() => { setRequireSetPassword(false); setAuthError(null); }}
                    className="w-full text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-white text-sm font-bold transition-colors py-2"
                  >
                    ← Нэвтрэх хуудас руу буцах
                  </button>
                </form>
              ) : !showRegister && (
                <form onSubmit={onLogin} className="space-y-5">
                  <div>
                    <label className="block text-xs font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">Имэйл эсвэл утасны дугаар</label>
                    <div className="relative">
                      <Mail size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                      <input
                        type="text"
                        autoComplete="username"
                        placeholder="example@mail.com эсвэл 99112233"
                        value={loginIdentifier}
                        onChange={(e) => setLoginIdentifier(e.target.value)}
                        className="w-full pl-12 pr-4 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-zinc-500 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 dark:focus:ring-primary/50 transition-all"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-black text-zinc-600 dark:text-zinc-400 uppercase tracking-wider mb-2">Нууц үг</label>
                    <div className="relative">
                      <Lock size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        placeholder="••••••••"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        className="w-full pl-12 pr-12 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800/50 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-white placeholder-zinc-500 dark:placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary/50 dark:focus:ring-primary/50 transition-all"
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400 dark:text-zinc-500 hover:text-zinc-600 dark:hover:text-zinc-300"
                      >
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  {authError && (
                    <div className="bg-red-500/10 border border-red-500/30 rounded-xl p-3 flex gap-2">
                      <AlertCircle className="text-red-400 flex-shrink-0" size={18} />
                      <p className="text-red-200 dark:text-red-200 text-sm">{authError}</p>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-primary to-primary hover:shadow-lg hover:shadow-primary/30 text-white font-black py-3 rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div> : null}
                    {loading ? 'Нэвтрэж байна...' : 'Нэвтрэх'}
                  </button>
                </form>
              )}
            </div>
          </div>

          {/* Footer */}
          <p className="text-center text-zinc-600 dark:text-zinc-400 text-xs mt-6 font-medium transition-colors">© 2026 Happy Flowers LLC. Бүх эрх хуулиар хамгаалагдсан.</p>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};
