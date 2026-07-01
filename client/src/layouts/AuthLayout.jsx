import React from 'react';
import { Outlet, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';

const AuthLayout = () => {
  const { isAuthenticated } = useSelector((state) => state.auth);

  // If already authenticated, redirect straight to Dashboard
  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center p-4 overflow-hidden bg-slate-900">
      {/* Decorative animated glowing circles in background */}
      <div className="absolute top-10 left-10 w-72 h-72 rounded-full bg-indigo-600/30 blur-[80px] animate-pulse"></div>
      <div className="absolute bottom-10 right-10 w-96 h-96 rounded-full bg-indigo-500/20 blur-[100px] animate-pulse" style={{ animationDelay: '2s' }}></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] rounded-full bg-indigo-900/10 blur-[120px]"></div>

      {/* Glassmorphic content box wrapper */}
      <div className="w-full max-w-md relative z-10 glass-panel rounded-3xl shadow-2xl p-8 border border-white/10 select-none">
        {/* Core Header Brand Logo */}
        <div className="flex flex-col items-center mb-8">
          <div className="w-14 h-14 bg-gradient-to-tr from-indigo-600 to-indigo-400 rounded-2xl flex items-center justify-center shadow-lg shadow-indigo-500/30 mb-3 transform rotate-6">
            <svg className="w-7 h-7 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
            </svg>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white font-sans">Social Analytics</h1>
          <p className="text-sm text-slate-400 mt-1">Scale your channels, optimize your performance</p>
        </div>

        {/* Dynamic Nested Route Content */}
        <Outlet />
      </div>
    </div>
  );
};

export default AuthLayout;
