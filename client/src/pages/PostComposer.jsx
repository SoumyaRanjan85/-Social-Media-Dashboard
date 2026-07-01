import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate, useParams } from 'react-router-dom';
import { createNewPost, updateExistingPost, fetchPosts } from '../redux/postSlice';
import { fetchAccounts } from '../redux/accountSlice';
import { useForm } from 'react-hook-form';
import axios from 'axios';
import {
  Twitter,
  Instagram,
  Facebook,
  Linkedin,
  Paperclip,
  Calendar,
  Eye,
  Loader2,
  Trash2,
  AlertTriangle,
  HelpCircle,
  Clock,
  CheckCircle2,
  FileCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';

const PostComposer = () => {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { accounts } = useSelector((state) => state.accounts);
  const { posts, loading, error } = useSelector((state) => state.posts);
  const { user } = useSelector((state) => state.auth);

  // States
  const [selectedPlatforms, setSelectedPlatforms] = useState([]);
  const [mediaFiles, setMediaFiles] = useState([]);
  const [previewTab, setPreviewTab] = useState('TWITTER');
  const [isUploading, setIsUploading] = useState(false);
  const [postStatus, setPostStatus] = useState('DRAFT'); // DRAFT, SCHEDULED, PUBLISHED
  const [statusMessage, setStatusMessage] = useState(null);

  const { register, handleSubmit, setValue, watch } = useForm();
  const postContent = watch('content', '');
  const scheduledDate = watch('scheduledAt', '');

  // 1. Initial pulls
  useEffect(() => {
    dispatch(fetchAccounts());
    if (id) {
      // Find matching post to edit
      const editPost = posts.find(p => p.id === id);
      if (editPost) {
        setValue('content', editPost.content);
        setSelectedPlatforms(editPost.platforms);
        setMediaFiles(editPost.mediaUrls);
        setPostStatus(editPost.status === 'FAILED' ? 'SCHEDULED' : editPost.status);
        if (editPost.scheduledPost) {
          const sDate = new Date(editPost.scheduledPost.scheduledAt);
          // format as yyyy-MM-ddThh:mm
          const tzOffset = sDate.getTimezoneOffset() * 60000;
          const formatted = new Date(sDate.getTime() - tzOffset).toISOString().slice(0, 16);
          setValue('scheduledAt', formatted);
        }
      } else {
        // Fetch specific post
        axios.get(`/api/posts/${id}`).then(res => {
          const p = res.data.post;
          setValue('content', p.content);
          setSelectedPlatforms(p.platforms);
          setMediaFiles(p.mediaUrls);
          setPostStatus(p.status === 'FAILED' ? 'SCHEDULED' : p.status);
          if (p.scheduledPost) {
            const sDate = new Date(p.scheduledPost.scheduledAt);
            const tzOffset = sDate.getTimezoneOffset() * 60000;
            const formatted = new Date(sDate.getTime() - tzOffset).toISOString().slice(0, 16);
            setValue('scheduledAt', formatted);
          }
        });
      }
    }
  }, [id, dispatch, setValue, posts]);

  // 2. Character counts checks
  const getCharLimit = () => {
    if (selectedPlatforms.includes('TWITTER')) return 280;
    if (selectedPlatforms.includes('LINKEDIN')) return 3000;
    return 2200; // Instagram / FB limits
  };

  const handlePlatformToggle = (platform) => {
    setSelectedPlatforms(prev =>
      prev.includes(platform)
        ? prev.filter(p => p !== platform)
        : [...prev, platform]
    );
  };

  // 3. Media Upload attachment triggers
  const handleMediaUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setIsUploading(true);
    const formData = new FormData();
    files.forEach(file => formData.append('media', file));

    try {
      const response = await axios.post('/api/posts/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      setMediaFiles(prev => [...prev, ...response.data.mediaUrls]);
    } catch (err) {
      console.error('File upload failed', err);
    } finally {
      setIsUploading(false);
    }
  };

  const removeMedia = (index) => {
    setMediaFiles(prev => prev.filter((_, i) => i !== index));
  };

  // 4. Form Submit
  const onSubmit = async (data) => {
    if (selectedPlatforms.length === 0) {
      setStatusMessage({ type: 'error', text: 'You must select at least one social media channel.' });
      return;
    }

    const payload = {
      content: data.content,
      platforms: selectedPlatforms,
      mediaUrls: mediaFiles,
      status: postStatus,
      scheduledAt: postStatus === 'SCHEDULED' ? data.scheduledAt : undefined
    };

    let result;
    if (id) {
      result = await dispatch(updateExistingPost({ id, postData: payload }));
    } else {
      result = await dispatch(createNewPost(payload));
    }

    if (createNewPost.fulfilled.match(result) || updateExistingPost.fulfilled.match(result)) {
      setStatusMessage({ type: 'success', text: postStatus === 'PUBLISHED' ? 'Post published successfully!' : postStatus === 'SCHEDULED' ? 'Post scheduled successfully!' : 'Draft saved successfully!' });
      
      if (postStatus === 'PUBLISHED') {
        confetti({ particleCount: 100, spread: 70 });
      }

      setTimeout(() => {
        navigate('/calendar');
      }, 1500);
    } else {
      setStatusMessage({ type: 'error', text: result.payload || 'Failed to process post. Please try again.' });
    }
  };

  const isPlatformConnected = (platform) => {
    return accounts.some(a => a.platform === platform);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white">
          {id ? 'Modify Social Post' : 'Compose Social Post'}
        </h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Design updates, attach files, and publish or schedule queues</p>
      </div>

      {statusMessage && (
        <div className={`p-4 rounded-xl text-xs flex items-center gap-3 border ${
          statusMessage.type === 'success'
            ? 'bg-green-500/10 border-green-500/20 text-green-500'
            : 'bg-red-500/10 border-red-500/20 text-red-500'
        }`}>
          {statusMessage.type === 'success' ? <CheckCircle2 className="w-5 h-5" /> : <AlertTriangle className="w-5 h-5" />}
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
        {/* Left Column: Form Controls */}
        <form onSubmit={handleSubmit(onSubmit)} className="lg:col-span-3 glass-card p-6 rounded-2xl border space-y-6">
          {/* Target Platforms selector */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">Target Platforms</label>
            <div className="flex flex-wrap gap-3">
              {['TWITTER', 'INSTAGRAM', 'FACEBOOK', 'LINKEDIN'].map(plat => {
                const isConnected = isPlatformConnected(plat);
                const isSelected = selectedPlatforms.includes(plat);
                return (
                  <button
                    key={plat}
                    type="button"
                    disabled={!isConnected}
                    onClick={() => handlePlatformToggle(plat)}
                    className={`px-4 py-2.5 rounded-xl border flex items-center gap-2 text-xs font-semibold transition-all ${
                      isSelected
                        ? 'bg-indigo-500 text-white border-indigo-500'
                        : isConnected
                          ? 'bg-slate-150 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-indigo-500/50'
                          : 'bg-slate-100 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-600 opacity-60 cursor-not-allowed'
                    }`}
                  >
                    {plat === 'TWITTER' && <Twitter className="w-4 h-4" />}
                    {plat === 'INSTAGRAM' && <Instagram className="w-4 h-4" />}
                    {plat === 'FACEBOOK' && <Facebook className="w-4 h-4" />}
                    {plat === 'LINKEDIN' && <Linkedin className="w-4 h-4" />}
                    <span>{plat.charAt(0) + plat.slice(1).toLowerCase()}</span>
                  </button>
                );
              })}
            </div>
            {accounts.length === 0 && (
              <span className="text-[10px] text-amber-500 block">No linked channels detected. Go connect profiles first.</span>
            )}
          </div>

          {/* Post Content */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-xs">
              <label className="font-semibold text-slate-800 dark:text-slate-100">Post Text Content</label>
              <span className={`text-[10px] font-medium ${postContent.length > getCharLimit() ? 'text-red-500 font-bold' : 'text-slate-400'}`}>
                {postContent.length} / {getCharLimit()} chars
              </span>
            </div>
            <textarea
              placeholder="What are we sharing today? Add hashtag #trigger_error to test scheduling failure logs..."
              rows={5}
              className="form-input"
              {...register('content', { required: 'Please enter post content text.' })}
            />
          </div>

          {/* Media Attachments uploads */}
          <div className="space-y-3">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">Media Attachments</label>
            
            <div className="grid grid-cols-4 gap-3">
              {mediaFiles.map((url, idx) => (
                <div key={idx} className="relative w-full aspect-square border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden group">
                  <img src={url} alt="upload" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => removeMedia(idx)}
                    className="absolute top-1.5 right-1.5 p-1 rounded-lg bg-red-650/80 hover:bg-red-600 text-white opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
              
              {mediaFiles.length < 4 && (
                <label className="w-full aspect-square border-2 border-dashed border-slate-200 dark:border-slate-800 hover:border-indigo-500/50 rounded-xl flex flex-col items-center justify-center cursor-pointer transition-colors">
                  {isUploading ? (
                    <Loader2 className="w-5 h-5 text-indigo-500 animate-spin" />
                  ) : (
                    <>
                      <Paperclip className="w-5 h-5 text-slate-400" />
                      <span className="text-[10px] text-slate-450 mt-1">Upload File</span>
                    </>
                  )}
                  <input type="file" multiple className="hidden" accept="image/*,video/*" onChange={handleMediaUpload} disabled={isUploading} />
                </label>
              )}
            </div>
          </div>

          {/* Publishing workflow options */}
          <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
            <label className="text-xs font-semibold text-slate-800 dark:text-slate-100 block">Publish Action Status</label>
            <div className="grid grid-cols-3 gap-3">
              {[
                { key: 'DRAFT', label: 'Save Draft', desc: 'Hold for revision' },
                { key: 'SCHEDULED', label: 'Schedule Post', desc: 'Auto publish later' },
                { key: 'PUBLISHED', label: 'Publish Now', desc: 'Instant release' }
              ].map(opt => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPostStatus(opt.key)}
                  className={`p-3 rounded-xl border text-left transition-all ${
                    postStatus === opt.key
                      ? 'bg-indigo-500/5 dark:bg-indigo-500/10 border-indigo-500 text-indigo-500'
                      : 'bg-slate-150 dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-350 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <p className="text-xs font-bold">{opt.label}</p>
                  <p className="text-[9px] text-slate-400 mt-0.5">{opt.desc}</p>
                </button>
              ))}
            </div>

            {/* Scheduled datetime flatpicker */}
            {postStatus === 'SCHEDULED' && (
              <div className="p-4 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-float" style={{ animationIterationCount: 1, animationDuration: '0.4s' }}>
                <div className="flex items-center gap-2">
                  <Calendar className="w-5 h-5 text-indigo-500 shrink-0" />
                  <div>
                    <p className="text-xs font-semibold">Select Release Datetime</p>
                    <p className="text-[10px] text-slate-400">Post will queue automatically</p>
                  </div>
                </div>
                <input
                  type="datetime-local"
                  className="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-750 bg-white dark:bg-slate-800 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-900 dark:text-white"
                  {...register('scheduledAt', { required: postStatus === 'SCHEDULED' ? 'Scheduled datetime is required.' : false })}
                />
              </div>
            )}
          </div>

          {/* Form Actions Submit */}
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={() => navigate('/calendar')} className="btn-secondary text-xs">Cancel</button>
            <button type="submit" disabled={loading} className="btn-primary py-2.5 text-xs flex items-center gap-2">
              {loading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <>
                  <FileCheck className="w-4 h-4" />
                  <span>{id ? 'Confirm Edits' : postStatus === 'PUBLISHED' ? 'Publish Update' : 'Queue Post'}</span>
                </>
              )}
            </button>
          </div>
        </form>

        {/* Right Column: Real-Time Preview Panel */}
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100">Live Mockup Preview</h3>
            
            {/* Tab switchers */}
            <div className="flex bg-slate-200 dark:bg-slate-900 border border-slate-250 dark:border-slate-800 rounded-lg p-0.5">
              {['TWITTER', 'INSTAGRAM', 'FACEBOOK'].map(tab => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setPreviewTab(tab)}
                  className={`px-2.5 py-1 text-[9px] font-bold rounded ${
                    previewTab === tab
                      ? 'bg-white dark:bg-slate-800 text-indigo-500 shadow-sm'
                      : 'text-slate-450 hover:text-slate-700 dark:hover:text-white'
                  }`}
                >
                  {tab.charAt(0) + tab.slice(1).toLowerCase()}
                </button>
              ))}
            </div>
          </div>

          {/* Mock post rendering card */}
          <div className="w-full bg-white border border-slate-200 rounded-2xl shadow-sm text-slate-900 overflow-hidden select-none">
            {/* A. Twitter Live Preview */}
            {previewTab === 'TWITTER' && (
              <div className="p-4 space-y-3 font-sans">
                <div className="flex gap-3">
                  <img src={user?.profile?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'} alt="avatar" className="w-10 h-10 rounded-full object-cover" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-sm tracking-tight truncate">{user?.profile?.company || 'Acme Agency'}</span>
                      <span className="text-[11px] text-slate-500 truncate">@{user?.email.split('@')[0] || 'username'}</span>
                      <span className="text-[11px] text-slate-400 shrink-0">· 1m</span>
                    </div>
                    {/* Post content text */}
                    <p className="text-xs text-slate-800 mt-1 whitespace-pre-wrap leading-relaxed">
                      {postContent || 'Post content text will compile here in real time...'}
                    </p>
                  </div>
                </div>
                {/* Media attachments */}
                {mediaFiles.length > 0 && (
                  <div className="w-full aspect-video border rounded-2xl overflow-hidden mt-2">
                    <img src={mediaFiles[0]} alt="preview" className="w-full h-full object-cover" />
                  </div>
                )}
                {/* Twitter footer actions */}
                <div className="flex justify-between text-slate-400 text-xs px-12 pt-1 border-t border-slate-100 mt-2">
                  <span>💬 0</span>
                  <span>🔄 0</span>
                  <span>❤️ 0</span>
                  <span>📊 0</span>
                </div>
              </div>
            )}

            {/* B. Facebook Live Preview */}
            {previewTab === 'FACEBOOK' && (
              <div className="space-y-3 font-sans">
                <div className="p-4 flex gap-2.5 pb-2">
                  <img src={user?.profile?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'} alt="avatar" className="w-10 h-10 rounded-full object-cover" />
                  <div>
                    <span className="font-bold text-sm text-blue-900 block leading-tight">{user?.profile?.company || 'Acme Page'}</span>
                    <span className="text-[10px] text-slate-500 flex items-center gap-1 mt-0.5"><Clock className="w-2.5 h-2.5" /> Just now</span>
                  </div>
                </div>
                {/* Content */}
                <div className="px-4 text-xs text-slate-800 whitespace-pre-wrap leading-relaxed">
                  {postContent || 'Facebook post preview text...'}
                </div>
                {/* Media */}
                {mediaFiles.length > 0 && (
                  <div className="w-full aspect-video overflow-hidden">
                    <img src={mediaFiles[0]} alt="preview" className="w-full h-full object-cover" />
                  </div>
                )}
                {/* FB Action bar */}
                <div className="border-t border-slate-150 py-2.5 flex justify-around text-xs text-slate-500 mt-1">
                  <span>👍 Like</span>
                  <span>💬 Comment</span>
                  <span>↩️ Share</span>
                </div>
              </div>
            )}

            {/* C. Instagram Live Preview */}
            {previewTab === 'INSTAGRAM' && (
              <div className="font-sans space-y-2">
                <div className="p-3 flex items-center gap-2.5">
                  <img src={user?.profile?.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=150&h=150&q=80'} alt="avatar" className="w-8 h-8 rounded-full object-cover border" />
                  <span className="font-semibold text-xs truncate">@{user?.email.split('@')[0] || 'acme_insta'}</span>
                </div>
                {/* Media frame */}
                <div className="w-full aspect-square bg-slate-100 flex items-center justify-center text-slate-400 overflow-hidden">
                  {mediaFiles.length > 0 ? (
                    <img src={mediaFiles[0]} alt="preview" className="w-full h-full object-cover" />
                  ) : (
                    <div className="text-center p-6">
                      <Eye className="w-8 h-8 mx-auto mb-1 opacity-50" />
                      <p className="text-[10px]">Instagram requires an uploaded image or video file attachment.</p>
                    </div>
                  )}
                </div>
                {/* Caption info */}
                <div className="p-3.5 pt-1 space-y-1">
                  <div className="flex gap-3 text-sm pb-1 text-slate-700">
                    <span>❤️</span>
                    <span>💬</span>
                    <span>✉️</span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-800">
                    <strong className="mr-1.5">@{user?.email.split('@')[0] || 'acme_insta'}</strong>
                    {postContent || 'Instagram post caption...'}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PostComposer;
