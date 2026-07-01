import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchAccounts, connectSocialAccount, reconnectSocialAccount, disconnectSocialAccount } from '../redux/accountSlice';
import { Twitter, Instagram, Facebook, Linkedin, Plus, RefreshCw, Trash2, CheckCircle2, ShieldAlert, Sparkles, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';

const ConnectedAccounts = () => {
  const dispatch = useDispatch();
  const { accounts, loading } = useSelector((state) => state.accounts);

  const [connectingPlatform, setConnectingPlatform] = useState(null);

  useEffect(() => {
    dispatch(fetchAccounts());
  }, [dispatch]);

  const handleConnect = async (platform) => {
    setConnectingPlatform(platform);
    
    // Simulate API redirect latency
    setTimeout(async () => {
      const result = await dispatch(connectSocialAccount({
        platform,
        code: `oauth_mock_code_${Math.floor(Math.random() * 100000)}`
      }));

      setConnectingPlatform(null);

      if (connectSocialAccount.fulfilled.match(result)) {
        confetti({
          particleCount: 60,
          spread: 50,
          colors: ['#10b981', '#6366f1']
        });
      }
    }, 1200);
  };

  const handleReconnect = (id) => {
    dispatch(reconnectSocialAccount(id));
  };

  const handleDisconnect = (id) => {
    dispatch(disconnectSocialAccount(id));
  };

  const socialConfig = {
    TWITTER: { name: 'Twitter / X', color: 'bg-sky-500/10 border-sky-500/20 text-sky-500 hover:bg-sky-500/20', icon: Twitter, desc: 'Schedule tweets, threads, and track profile growth metrics.' },
    INSTAGRAM: { name: 'Instagram', color: 'bg-pink-500/10 border-pink-500/20 text-pink-500 hover:bg-pink-500/20', icon: Instagram, desc: 'Schedule grid images, reels, and track visual audience engagement.' },
    FACEBOOK: { name: 'Facebook', color: 'bg-blue-600/10 border-blue-600/20 text-blue-600 hover:bg-blue-600/20', icon: Facebook, desc: 'Manage page posts, image attachments, and timeline analytics.' },
    LINKEDIN: { name: 'LinkedIn', color: 'bg-indigo-700/10 border-indigo-700/20 text-indigo-700 hover:bg-indigo-700/20', icon: Linkedin, desc: 'Publish business updates, documents, and corporate metrics.' }
  };

  const getAccountByPlatform = (platform) => {
    return accounts.find(a => a.platform === platform);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-800 dark:text-white">Connected Channels</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Add or manage social networks authorized to publish updates</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Object.entries(socialConfig).map(([key, config]) => {
          const linkedAccount = getAccountByPlatform(key);
          const Icon = config.icon;
          const isProcessing = connectingPlatform === key;

          return (
            <div key={key} className="glass-card p-6 rounded-2xl border flex flex-col justify-between hover:shadow-lg transition-shadow duration-200">
              <div className="space-y-4">
                {/* Header info */}
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`p-3 rounded-2xl ${config.color.split(' ')[0]}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800 dark:text-white">{config.name}</h3>
                      {linkedAccount ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-500 font-semibold bg-emerald-500/10 px-2 py-0.5 rounded-full mt-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Connected</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-semibold bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full mt-1">
                          <span>Disconnected</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Profile card when linked */}
                {linkedAccount ? (
                  <div className="p-3 bg-slate-100/50 dark:bg-slate-900/50 border border-slate-200/50 dark:border-slate-800 rounded-xl flex items-center justify-between">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={linkedAccount.avatar || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=80&h=80&q=80'}
                        alt="avatar"
                        className="w-10 h-10 rounded-lg object-cover border border-white/20"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">{linkedAccount.accountName}</p>
                        <p className="text-[10px] text-slate-500 dark:text-slate-400 truncate">@{linkedAccount.username}</p>
                      </div>
                    </div>
                    {/* Status checks */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleReconnect(linkedAccount.id)}
                        title="Renew tokens"
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800 border border-slate-250 dark:border-slate-700"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDisconnect(linkedAccount.id)}
                        title="Disconnect channel"
                        className="p-1.5 rounded-lg text-red-500 hover:text-white hover:bg-red-550 bg-red-500/10 border border-red-500/20"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-550 dark:text-slate-400 leading-relaxed">
                    {config.desc}
                  </p>
                )}
              </div>

              {/* Linking button triggers */}
              <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                {!linkedAccount ? (
                  <button
                    disabled={isProcessing}
                    onClick={() => handleConnect(key)}
                    className="w-full btn-secondary flex items-center justify-center gap-2 py-2 text-xs font-semibold border-dashed hover:border-solid hover:border-indigo-500 hover:text-indigo-500 transition-all"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Authorizing connection...</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Link {config.name} Channel</span>
                      </>
                    )}
                  </button>
                ) : (
                  <div className="flex items-center justify-between text-[9px] text-slate-400">
                    <span>Credentials active</span>
                    <span>Expires: {new Date(linkedAccount.expiresAt).toLocaleDateString()}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default ConnectedAccounts;
