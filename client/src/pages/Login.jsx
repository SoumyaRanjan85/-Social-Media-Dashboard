import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { loginUser, clearError } from '../redux/authSlice';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail, Loader2, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';

const Login = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);
  
  const { register, handleSubmit, formState: { errors } } = useForm();
  
  const handleFormSubmit = async (data) => {
    dispatch(clearError());
    const result = await dispatch(loginUser(data));
    if (loginUser.fulfilled.match(result)) {
      // Trigger celebrate confetti on successful logging in
      confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#6366f1', '#a855f7', '#3b82f6']
      });
      navigate('/');
    }
  };

  // Pre-fill demo credentials
  const fillDemoCredentials = (role) => {
    const emailInput = document.getElementById('email');
    const passInput = document.getElementById('password');
    if (emailInput && passInput) {
      emailInput.value = role === 'admin' ? 'admin@socialanalytics.com' : 'user@socialanalytics.com';
      passInput.value = 'password123';
      
      // Dispatch change event to let react-hook-form or browser register it
      emailInput.dispatchEvent(new Event('input', { bubbles: true }));
      passInput.dispatchEvent(new Event('input', { bubbles: true }));
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-bold text-white tracking-wide">Welcome Back</h2>
        <p className="text-xs text-slate-400 mt-1">Access your channels and analytics logs</p>
      </div>

      {error && (
        <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl flex items-start gap-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Email Field */}
        <div>
          <label className="block text-xs font-medium text-slate-350 mb-1.5" htmlFor="email">Email Address</label>
          <div className="relative">
            <input
              id="email"
              type="email"
              placeholder="name@company.com"
              className="form-input text-white pl-10 bg-slate-900/50 border-white/10 placeholder-slate-500"
              {...register('email', { 
                required: 'Email address is required',
                pattern: { value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/, message: 'Invalid email address' }
              })}
            />
            <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          </div>
          {errors.email && <span className="text-[10px] text-red-400 mt-1 block">{errors.email.message}</span>}
        </div>

        {/* Password Field */}
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="text-xs font-medium text-slate-350" htmlFor="password">Password</label>
            <Link to="/forgot-password" name="forgot-password" className="text-[10px] text-indigo-400 hover:underline">Forgot password?</Link>
          </div>
          <div className="relative">
            <input
              id="password"
              type="password"
              placeholder="••••••••"
              className="form-input text-white pl-10 bg-slate-900/50 border-white/10 placeholder-slate-500"
              {...register('password', { 
                required: 'Password is required',
                minLength: { value: 6, message: 'Password must be at least 6 characters' }
              })}
            />
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          </div>
          {errors.password && <span className="text-[10px] text-red-400 mt-1 block">{errors.password.message}</span>}
        </div>

        {/* Submit */}
        <button
          type="submit"
          id="btn-login"
          disabled={loading}
          className="w-full btn-primary py-3 flex items-center justify-center gap-2 mt-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <>
              <span>Sign In</span>
              <Sparkles className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      {/* Demo helper logins */}
      <div className="pt-4 border-t border-white/5 space-y-2">
        <p className="text-[10px] text-slate-400 text-center font-medium">QUICK DEMO ACCESSIBILITY</p>
        <div className="grid grid-cols-2 gap-2">
          <button
            onClick={() => fillDemoCredentials('admin')}
            className="px-3 py-1.5 text-[10px] font-medium bg-slate-800 hover:bg-slate-700 rounded-lg text-indigo-350 border border-slate-700/50 transition-colors"
          >
            Load Admin Account
          </button>
          <button
            onClick={() => fillDemoCredentials('user')}
            className="px-3 py-1.5 text-[10px] font-medium bg-slate-800 hover:bg-slate-700 rounded-lg text-emerald-350 border border-slate-700/50 transition-colors"
          >
            Load Manager Account
          </button>
        </div>
      </div>

      <div className="text-center text-xs text-slate-400 pt-2">
        <span>Don't have an account? </span>
        <Link to="/register" className="text-indigo-400 hover:underline font-medium">Create account</Link>
      </div>
    </div>
  );
};

export default Login;
