import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchOverviewStats, fetchChartsData } from '../redux/analyticsSlice';
import { useSearchParams, useNavigate } from 'react-router-dom';
import {
  Users,
  Percent,
  ThumbsUp,
  FileText,
  TrendingUp,
  MessageSquare,
  Share2,
  Eye,
  Calendar,
  Twitter,
  Instagram,
  Facebook,
  Linkedin,
  Clock,
  ExternalLink,
  ChevronRight
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend
} from 'recharts';
import { useTheme } from '../App';

const Dashboard = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { theme } = useTheme();
  const [searchParams] = useSearchParams();
  const searchQuery = searchParams.get('search') || '';

  const { stats, latestFollowersList, topPosts, activities, chartFollowersGrowth, loading } = useSelector((state) => state.analytics);

  useEffect(() => {
    dispatch(fetchOverviewStats());
    dispatch(fetchChartsData());
  }, [dispatch]);

  const platformIcons = {
    TWITTER: <Twitter className="w-4 h-4 text-sky-400" />,
    INSTAGRAM: <Instagram className="w-4 h-4 text-pink-500" />,
    FACEBOOK: <Facebook className="w-4 h-4 text-blue-600" />,
    LINKEDIN: <Linkedin className="w-4 h-4 text-indigo-700" />
  };

  const getPlatformColors = (platform) => {
    switch (platform) {
      case 'TWITTER': return '#38bdf8';
      case 'INSTAGRAM': return '#ec4899';
      case 'FACEBOOK': return '#2563eb';
      case 'LINKEDIN': return '#4338ca';
      default: return '#6366f1';
    }
  };

  // Prepare Pie Chart Data
  const pieData = latestFollowersList.map(item => ({
    name: item.platform.charAt(0).toUpperCase() + item.platform.slice(1).toLowerCase(),
    value: item.followers,
    color: getPlatformColors(item.platform)
  }));

  // Filtering top posts if search is applied
  const filteredPosts = topPosts.filter(p =>
    p.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const kpis = [
    { title: 'Total Followers', value: stats.totalFollowers?.toLocaleString() || '0', sub: `${stats.followerGrowthPercent?.toFixed(1)}% vs past month`, icon: Users, trend: stats.followerGrowthPercent >= 0, color: 'text-indigo-500 bg-indigo-500/10' },
    { title: 'Engagement Rate', value: `${stats.engagementRate?.toFixed(2)}%` || '0.00%', sub: 'Combined interaction frequency', icon: Percent, trend: true, color: 'text-amber-500 bg-amber-500/10' },
    { title: 'Social Publications', value: stats.totalPosts?.toString() || '0', sub: 'Completed updates', icon: FileText, trend: true, color: 'text-emerald-500 bg-emerald-500/10' },
    { title: 'Aggregate Likes', value: stats.likes?.toLocaleString() || '0', sub: 'Audience reactions logged', icon: ThumbsUp, trend: true, color: 'text-pink-500 bg-pink-500/10' }
  ];

  return (
    <div className="space-y-6">
      {/* 1. Header Grid */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-800 dark:text-white">Workspace Dashboard</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Strategy overview and performance tracking</p>
        </div>
        <button
          onClick={() => navigate('/compose')}
          className="btn-primary flex items-center gap-2 text-xs"
        >
          <span>Compose New Update</span>
          <TrendingUp className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Search notification banner */}
      {searchQuery && (
        <div className="p-3 bg-indigo-100/50 dark:bg-indigo-950/20 border border-indigo-200 dark:border-indigo-850 rounded-2xl flex items-center justify-between text-xs text-indigo-700 dark:text-indigo-300">
          <span>Displaying search filter results for: "<strong>{searchQuery}</strong>"</span>
          <button onClick={() => navigate('/')} className="hover:underline font-semibold">Clear filter</button>
        </div>
      )}

      {/* 2. KPI Summary Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <div key={kpi.title} className="glass-card p-5 rounded-2xl flex flex-col justify-between hover:scale-[1.02] transition-transform duration-200">
              <div className="flex justify-between items-start">
                <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">{kpi.title}</span>
                <div className={`p-2 rounded-xl ${kpi.color}`}>
                  <Icon className="w-4 h-4" />
                </div>
              </div>
              <div className="mt-4">
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">{kpi.value}</h3>
                <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 flex items-center gap-1">
                  {kpi.trend ? (
                    <TrendingUp className="w-3 h-3 text-green-500" />
                  ) : null}
                  <span>{kpi.sub}</span>
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* 3. Main Data Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Followers Area Chart */}
        <div className="glass-card p-5 rounded-2xl lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Followers Growth Timeline</h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">Cumulative followers count over the past 30 days</p>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartFollowersGrowth} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 9 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', borderColor: '#475569', fontSize: 11 }} />
                <Area type="monotone" dataKey="Total" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#colorTotal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Channels Share Pie Chart */}
        <div className="glass-card p-5 rounded-2xl space-y-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Audience Distribution</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Linked channels audience breakdown</p>
          </div>
          {pieData.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
              <Users className="w-8 h-8 text-slate-400 mb-2" />
              <p className="text-xs text-slate-500">No channels linked. Go to settings to connect your profiles.</p>
            </div>
          ) : (
            <div className="h-56 relative flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={75}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => value.toLocaleString()} />
                  <Legend verticalAlign="bottom" height={36} iconType="circle" wrapperStyle={{ fontSize: 10 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      {/* 4. Top Posts & Activities Timeline Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Performing Posts list */}
        <div className="glass-card p-5 rounded-2xl lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Top Performing Publications</h3>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">Highly engaging updates on your networks</p>
            </div>
          </div>
          <div className="space-y-3.5 max-h-96 overflow-y-auto pr-1">
            {filteredPosts.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No active publications found. Build your first social post!
              </div>
            ) : (
              filteredPosts.map((post) => (
                <div key={post.id} className="p-3 bg-slate-50 dark:bg-slate-900/60 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-indigo-500/20 transition-all flex gap-3">
                  {/* Platform Icons badges */}
                  <div className="flex flex-col gap-1 items-center shrink-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
                      {platformIcons[post.platforms[0]] || <FileText className="w-4 h-4" />}
                    </div>
                  </div>
                  {/* Content snippet */}
                  <div className="flex-1 space-y-1.5 min-w-0">
                    <p className="text-xs text-slate-700 dark:text-slate-200 line-clamp-2 leading-relaxed">
                      {post.content}
                    </p>
                    {/* Media Attachments previews */}
                    {post.mediaUrls?.length > 0 && (
                      <div className="flex gap-2">
                        {post.mediaUrls.map((url, idx) => (
                          <img key={idx} src={url} alt="media" className="w-10 h-10 object-cover rounded-lg border border-slate-200 dark:border-slate-800" />
                        ))}
                      </div>
                    )}
                    {/* Stats details bar */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[10px] text-slate-500 dark:text-slate-400">
                      <span className="flex items-center gap-1"><ThumbsUp className="w-3 h-3 text-pink-500" /> {post.likes.toLocaleString()}</span>
                      <span className="flex items-center gap-1"><MessageSquare className="w-3 h-3 text-amber-500" /> {post.comments.toLocaleString()}</span>
                      <span className="flex items-center gap-1"><Share2 className="w-3 h-3 text-indigo-500" /> {post.shares.toLocaleString()}</span>
                      <span className="flex items-center gap-1"><Eye className="w-3 h-3 text-emerald-500" /> {post.impressions.toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Audit / Recent Activity Timeline */}
        <div className="glass-card p-5 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Workspace Timeline</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Live system and publishing event logs</p>
          </div>
          <div className="space-y-4 max-h-[360px] overflow-y-auto pr-1">
            {activities.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Workspace activities is currently empty.
              </div>
            ) : (
              activities.map((act) => (
                <div key={act.id} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-indigo-500 ring-4 ring-indigo-500/10 shrink-0"></div>
                    <div className="w-0.5 flex-1 bg-slate-200 dark:bg-slate-800 mt-2"></div>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 leading-tight">{act.action.replace(/_/g, ' ')}</p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400 leading-snug">{act.details}</p>
                    <span className="text-[9px] text-slate-400 mt-1 block flex items-center gap-1">
                      <Clock className="w-2.5 h-2.5" />
                      {new Date(act.createdAt).toLocaleString(undefined, { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
