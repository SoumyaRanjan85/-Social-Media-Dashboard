import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { updateProfile, changeAvatar } from '../redux/authSlice';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import {
  User,
  Settings,
  Mail,
  Building,
  Phone,
  Globe,
  Lock,
  Loader2,
  CheckCircle,
  AlertTriangle,
  Camera,
  ShieldCheck
} from 'lucide-react';

const ProfileSettings = () => {
  const dispatch = useDispatch();
  const { user, loading } = useSelector((state) => state.auth);

  // States
  const [successMessage, setSuccessMessage] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState(false);
  const [avatarUploading, setAvatarUploading] = useState(false);

  const { register: registerProfile, handleSubmit: handleSubmitProfile, formState: { errors: profileErrors } } = useForm({
    defaultValues: {
      bio: user?.profile?.bio || '',
      phone: user?.profile?.phone || '',
      company: user?.profile?.company || '',
      timezone: user?.profile?.timezone || 'UTC'
    }
  });

  const { register: registerPassword, handleSubmit: handleSubmitPassword, formState: { errors: passwordErrors }, reset: resetPasswordForm } = useForm();

  // 1. Submit Profile details update
  const onProfileSubmit = async (data) => {
    setSuccessMessage(null);
    setErrorMessage(null);
    const result = await dispatch(updateProfile(data));
    if (updateProfile.fulfilled.match(result)) {
      setSuccessMessage('Profile settings updated successfully.');
    } else {
      setErrorMessage(result.payload || 'Failed to update profile settings.');
    }
  };

  // 2. Submit Password change
  const onPasswordSubmit = async (data) => {
    setErrorMessage(null);
    setPasswordSuccess(false);
    try {
      const response = await axios.put('/api/auth/password', {
        currentPassword: data.currentPassword,
        newPassword: data.newPassword
      });
      setPasswordSuccess(true);
      resetPasswordForm();
    } catch (err) {
      setErrorMessage(err.response?.data?.message || 'Password update failed. Make sure current password is correct.');
    }
  };

  // 3. Avatar photo upload trigger
  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setAvatarUploading(true);
    setSuccessMessage(null);
    setErrorMessage(null);

    const formData = new FormData();
    formData.append('avatar', file);

    const result = await dispatch(changeAvatar(formData));
    setAvatarUploading(false);

    if (changeAvatar.fulfilled.match(result)) {
      setSuccessMessage('Profile avatar updated successfully.');
    } else {
      setErrorMessage(result.payload || 'Avatar upload failed.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white">Profile Settings</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Configure personal credentials, notifications, and organization context</p>
      </div>

      {successMessage && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-500 rounded-xl text-xs flex items-center gap-3">
          <CheckCircle className="w-5 h-5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 shrink-0" />
          <span>{errorMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Left Card: Photo and Identity */}
        <div className="glass-card p-6 rounded-2xl border flex flex-col items-center justify-center text-center space-y-4 h-fit">
          <div className="relative group">
            <img
              src={user?.profile?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'}
              alt="Avatar"
              className="w-28 h-28 rounded-full object-cover border-4 border-indigo-500/20 dark:border-slate-800"
            />
            
            <label className="absolute bottom-1 right-1 p-2 rounded-full bg-indigo-500 hover:bg-indigo-600 text-white cursor-pointer shadow-lg transition-transform group-hover:scale-105">
              {avatarUploading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              <input type="file" className="hidden" accept="image/*" onChange={handleAvatarChange} disabled={avatarUploading} />
            </label>
          </div>

          <div>
            <h3 className="font-bold text-slate-800 dark:text-white leading-snug">{user?.profile?.company || 'Company Profile'}</h3>
            <span className="text-[10px] bg-indigo-500/10 text-indigo-500 font-semibold px-2.5 py-0.5 rounded-full mt-2 inline-block capitalize">{user?.role}</span>
          </div>

          <div className="w-full text-left pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2.5 text-xs text-slate-500 dark:text-slate-400">
            <p className="flex items-center gap-2"><Mail className="w-4 h-4 text-slate-400" /> <span className="truncate">{user?.email}</span></p>
            <p className="flex items-center gap-2"><Building className="w-4 h-4 text-slate-400" /> <span>{user?.profile?.company || 'Not Specified'}</span></p>
            <p className="flex items-center gap-2"><Phone className="w-4 h-4 text-slate-400" /> <span>{user?.profile?.phone || 'Not Specified'}</span></p>
            <p className="flex items-center gap-2"><Globe className="w-4 h-4 text-slate-400" /> <span>Timezone: {user?.profile?.timezone}</span></p>
          </div>
        </div>

        {/* Right Cards: Settings Form */}
        <div className="md:col-span-2 space-y-6">
          {/* Profile form */}
          <form onSubmit={handleSubmitProfile(onProfileSubmit)} className="glass-card p-6 rounded-2xl border space-y-4">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <Settings className="w-4 h-4 text-indigo-500" />
              <span>General Settings</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="company">Company / Organization</label>
                <input id="company" type="text" className="form-input text-xs" {...registerProfile('company')} />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="phone">Phone Number</label>
                <input id="phone" type="text" className="form-input text-xs" {...registerProfile('phone')} />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="timezone">Preferred Timezone</label>
                <select id="timezone" className="form-input text-xs" {...registerProfile('timezone')}>
                  <option value="UTC">Coordinated Universal Time (UTC)</option>
                  <option value="America/New_York">Eastern Time (EST/EDT)</option>
                  <option value="America/Los_Angeles">Pacific Time (PST/PDT)</option>
                  <option value="Europe/London">London (GMT/BST)</option>
                  <option value="Asia/Kolkata">India Standard Time (IST)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5" htmlFor="bio">Profile Biography</label>
              <textarea id="bio" rows={3} className="form-input text-xs" {...registerProfile('bio')} />
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" disabled={loading} className="btn-primary py-2 px-4 text-xs flex items-center gap-2">
                {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Save General Info</span>
              </button>
            </div>
          </form>

          {/* Change password form */}
          <form onSubmit={handleSubmitPassword(onPasswordSubmit)} className="glass-card p-6 rounded-2xl border space-y-4">
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white pb-3 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
              <Lock className="w-4 h-4 text-indigo-500" />
              <span>Change Password</span>
            </h3>

            {passwordSuccess && (
              <div className="p-3 bg-green-500/10 border border-green-500/20 text-green-500 rounded-xl text-xs flex items-center gap-2 font-medium">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>Password changed successfully.</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="currentPassword">Current Password</label>
                <input id="currentPassword" type="password" className="form-input text-xs" {...registerPassword('currentPassword', { required: 'Current password is required.' })} />
                {passwordErrors.currentPassword && <span className="text-[9px] text-red-500 mt-1 block">{passwordErrors.currentPassword.message}</span>}
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1.5" htmlFor="newPassword">New Password</label>
                <input id="newPassword" type="password" className="form-input text-xs" {...registerPassword('newPassword', {
                  required: 'New password is required.',
                  minLength: { value: 6, message: 'Password must be at least 6 characters.' }
                })} />
                {passwordErrors.newPassword && <span className="text-[9px] text-red-500 mt-1 block">{passwordErrors.newPassword.message}</span>}
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button type="submit" className="btn-primary py-2 px-4 text-xs">
                <span>Update Credentials</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileSettings;
