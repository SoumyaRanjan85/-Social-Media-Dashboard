import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { AlertCircle, CheckCircle2, Lock, Loader2 } from 'lucide-react';

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(false);

  const { register, handleSubmit, formState: { errors }, watch } = useForm();
  const password = watch('password');

  const handleFormSubmit = async (data) => {
    if (!token) {
      setError('Password reset token is missing. Please request a new recovery link.');
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await axios.post('/api/auth/reset-password', {
        token,
        password: data.password
      });
      setSuccess(true);
      setTimeout(() => {
        navigate('/login');
      }, 3000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to reset password. Token may be expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-xl font-bold text-white tracking-wide">Reset Password</h2>
        <p className="text-xs text-slate-400 mt-1">Establish your new account credentials</p>
      </div>

      {error && (
        <div className="p-3 bg-red-950/30 border border-red-500/20 rounded-xl flex items-start gap-2.5 text-xs text-red-300">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 bg-green-950/30 border border-green-500/20 rounded-xl flex items-start gap-2.5 text-xs text-green-300">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <div>
            <p className="font-medium">Password Reset Successful!</p>
            <p className="text-[10px] text-green-400 mt-0.5">Redirecting to logging in page...</p>
          </div>
        </div>
      )}

      {!success && (
        <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
          {/* Password Field */}
          <div>
            <label className="block text-xs font-medium text-slate-350 mb-1.5" htmlFor="password">New Password</label>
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

          {/* Confirm Password Field */}
          <div>
            <label className="block text-xs font-medium text-slate-350 mb-1.5" htmlFor="confirmPassword">Confirm Password</label>
            <div className="relative">
              <input
                id="confirmPassword"
                type="password"
                placeholder="••••••••"
                className="form-input text-white pl-10 bg-slate-900/50 border-white/10 placeholder-slate-500"
                {...register('confirmPassword', { 
                  required: 'Please confirm password',
                  validate: value => value === password || 'Passwords do not match'
                })}
              />
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
            </div>
            {errors.confirmPassword && <span className="text-[10px] text-red-400 mt-1 block">{errors.confirmPassword.message}</span>}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3 flex items-center justify-center gap-2 mt-2"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <span>Confirm New Password</span>
            )}
          </button>
        </form>
      )}

      <div className="text-center pt-2">
        <Link to="/login" className="text-xs text-indigo-400 hover:underline">Back to Sign In</Link>
      </div>
    </div>
  );
};

export default ResetPassword;
