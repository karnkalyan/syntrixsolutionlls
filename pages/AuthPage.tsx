// AuthPage for Admin & Customer Sign In and Customer Registration (Demo Login removed)
import React, { useState, useEffect } from 'react';
import type { Page } from '../types';
import { useAuth } from '../hooks/useAuth';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';

const Logo: React.FC = () => (
  <div className="flex items-center justify-center mb-4">
    <img src="/logo.png" alt="Syntrix Solutions LLC" className="h-16 w-auto object-contain" />
  </div>
);

interface AuthPageProps {
  setCurrentPage: (page: Page) => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ setCurrentPage }) => {
  const { login, register, user } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (user) {
      setCurrentPage(user.role === 'ADMIN' ? 'Admin' : 'Account');
    }
  }, [user, setCurrentPage]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const res = await login(email, password);
        if (!res.success) {
          setError(res.error || 'Invalid email or password.');
        }
      } else {
        const res = await register({ name, email, password, phone, company });
        if (!res.success) {
          setError(res.error || 'Registration failed.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50 p-4">
      <motion.div
        className="w-full max-w-md p-8 space-y-6 bg-white rounded-2xl shadow-xl border border-gray-100"
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className="text-center">
          <Logo />
          <h1 className="text-2xl font-bold text-[#2B2B2B]">
            {mode === 'login' ? 'Sign In' : 'Create Customer Account'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {mode === 'login'
              ? 'Sign in to your Admin Panel or Customer Account'
              : 'Register to place orders faster and track your order history'}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 bg-gray-100 p-1 rounded-xl">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`py-2 text-sm font-bold rounded-lg transition-colors ${
              mode === 'login' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`py-2 text-sm font-bold rounded-lg transition-colors ${
              mode === 'register' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-800'
            }`}
          >
            Register
          </button>
        </div>

        {error && (
          <p className="text-red-600 text-sm text-center bg-red-50 border border-red-100 p-3 rounded-lg">
            {error}
          </p>
        )}

        <form className="space-y-4" onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div>
                <label className="font-semibold text-sm text-gray-700">Full Name</label>
                <input
                  type="text"
                  required
                  className="w-full p-3 mt-1 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#D52036] focus:border-transparent transition"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-sm text-gray-700">Phone</label>
                  <input
                    type="tel"
                    className="w-full p-3 mt-1 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (510) ..."
                  />
                </div>
                <div>
                  <label className="font-semibold text-sm text-gray-700">Company</label>
                  <input
                    type="text"
                    className="w-full p-3 mt-1 bg-gray-50 border border-gray-200 rounded-lg text-sm"
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
                    placeholder="Optional"
                  />
                </div>
              </div>
            </>
          )}

          <div>
            <label className="font-semibold text-sm text-gray-700">Email</label>
            <input
              type="email"
              required
              className="w-full p-3 mt-1 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#D52036] focus:border-transparent transition"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label className="font-semibold text-sm text-gray-700">Password</label>
            <input
              type="password"
              required
              minLength={6}
              className="w-full p-3 mt-1 bg-gray-50 border border-gray-200 rounded-lg focus:ring-2 focus:ring-[#D52036] focus:border-transparent transition"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-[#D52036] text-white font-bold py-3 px-4 rounded-lg hover:bg-red-700 disabled:opacity-60 transition-colors shadow-sm hover:shadow-md"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account'}
          </button>
        </form>

        <div className="pt-2 text-center">
          <button
            type="button"
            onClick={() => setCurrentPage('Home')}
            className="inline-flex items-center gap-1.5 text-sm text-gray-500 hover:text-[#D52036] font-medium"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Website</span>
          </button>
        </div>
      </motion.div>
    </div>
  );
};

export default AuthPage;
