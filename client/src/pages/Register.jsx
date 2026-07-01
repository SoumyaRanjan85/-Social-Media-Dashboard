import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useDispatch, useSelector } from 'react-redux';
import { registerUser, clearError } from '../redux/authSlice';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Lock, Mail, User, Loader2, CheckCircle2 } from 'lucide-react';

const Register = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading, error } = useSelector((state) => state.auth);
  
  const [isSuccess, setIsSuccess] = useState(false);
  const { register, handleSubmit, formState: { errors }, watch } = useForm();
  
  const password = watch('password');

  const handleFormSubmit = async (data) => {
    dispatch(clearError());
    const result = await dispatch(registerUser(data));
    if (registerUser.fulfilled.match(result)) {
      setIsSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 4000);
    }
  };

  if (isSuccess) {
    return (
      <div className="text-center py-6 space-y-4">
        <div className="w-16 h-16 bg-green-500/10 border border-green-500/20 text-green-400 rounded-full flex items-center justify-center mx-auto mb-2">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold text-white">Registration Complete!</h2>
        <p className="text-xs text-slate-450 leading-relaxed max-w-sm mx-auto">
          We have sent a verification email to your address. Please verify your email to activate your account. Redirecting you to login page...
        </p>
        <div className="pt-2">
          <Link to="/login" className="text-xs text-indigo-400 hover:underline">Go to Login manually</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-bold text-white tracking-wide">Create Account</h2>
        <p className="text-xs text-slate-400 mt-1">Get started with a free workspace</p>
      </div>

      {error && (
        <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl flex items-start gap-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        {/* Name Field */}
        <div>
          <label className="block text-xs font-medium text-slate-350 mb-1.5" htmlFor="name">Full Name</label>
          <div className="relative">
            <input
              id="name"
              type="text"
              placeholder="John Doe"
              className="form-input text-white pl-10 bg-slate-900/50 border-white/10 placeholder-slate-500"
              {...register('name', { required: 'Full name is required' })}
            />
            <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          </div>
          {errors.name && <span className="text-[10px] text-red-400 mt-1 block">{errors.name.message}</span>}
        </div>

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
          <label className="block text-xs font-medium text-slate-350 mb-1.5" htmlFor="password">Password</label>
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

        {/* Confirm Password */}
        <div>
          <label className="block text-xs font-medium text-slate-350 mb-1.5" htmlFor="confirmPassword">Confirm Password</label>
          <div className="relative">
            <input
              id="confirmPassword"
              type="password"
              placeholder="••••••••"
              className="form-input text-white pl-10 bg-slate-900/50 border-white/10 placeholder-slate-500"
              {...register('confirmPassword', { 
                required: 'Please confirm your password',
                validate: value => value === password || 'Passwords do not match'
              })}
            />
            <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
          </div>
          {errors.confirmPassword && <span className="text-[10px] text-red-400 mt-1 block">{errors.confirmPassword.message}</span>}
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full btn-primary py-3 flex items-center justify-center gap-2 mt-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <span>Sign Up</span>
          )}
        </button>
      </form>

      <div className="text-center text-xs text-slate-400 pt-2">
        <span>Already have an account? </span>
        <Link to="/login" className="text-indigo-400 hover:underline font-medium">Sign in</Link>
      </div>
    </div>
  );
};

export default Register;
