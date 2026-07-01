import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchChartsData, triggerPdfExport, triggerCsvExport } from '../redux/analyticsSlice';
import {
  TrendingUp,
  Download,
  Calendar,
  Share2,
  ThumbsUp,
  MessageSquare,
  Eye,
  Award,
  Clock,
  FileSpreadsheet,
  FileText,
  Loader2,
  CheckCircle2
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid
} from 'recharts';
import { useTheme } from '../App';

const AnalyticsDetail = () => {
  const dispatch = useDispatch();
  const { theme } = useTheme();

  const {
    chartFollowersGrowth,
    chartEngagementHistory,
    bestPostingTimes,
    platformShare,
    loading
  } = useSelector((state) => state.analytics);

  // Local statuses
  const [pdfGenerating, setPdfGenerating] = useState(false);
  const [csvGenerating, setCsvGenerating] = useState(false);
  const [reportUrl, setReportUrl] = useState(null);

  useEffect(() => {
    dispatch(fetchChartsData());
  }, [dispatch]);

  const handlePdfExport = async () => {
    setPdfGenerating(true);
    setReportUrl(null);
    try {
      const result = await dispatch(triggerPdfExport());
      if (triggerPdfExport.fulfilled.match(result)) {
        setReportUrl({ type: 'PDF', url: result.payload });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setPdfGenerating(false);
    }
  };

  const handleCsvExport = async () => {
    setCsvGenerating(true);
    setReportUrl(null);
    try {
      const result = await dispatch(triggerCsvExport());
      if (triggerCsvExport.fulfilled.match(result)) {
        setReportUrl({ type: 'CSV', url: result.payload });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setCsvGenerating(false);
    }
  };

  const getHeatmapColor = (score) => {
    if (score > 80) return 'bg-indigo-650 text-white';
    if (score > 60) return 'bg-indigo-500 text-white';
    if (score > 40) return 'bg-indigo-300 dark:bg-indigo-700/60 text-slate-900 dark:text-white';
    if (score > 25) return 'bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300';
    return 'bg-slate-100 dark:bg-slate-900 text-slate-400';
  };

  return (
    <div className="space-y-6">
      {/* 1. Header controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Performance Analytics</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Examine audience demographics, post outcomes, and generate summaries</p>
        </div>

        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            disabled={csvGenerating}
            onClick={handleCsvExport}
            className="btn-secondary py-2 px-3.5 text-xs flex items-center gap-2"
          >
            {csvGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
            )}
            <span>Export CSV</span>
          </button>

          <button
            disabled={pdfGenerating}
            onClick={handlePdfExport}
            className="btn-primary py-2 px-3.5 text-xs flex items-center gap-2"
          >
            {pdfGenerating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <FileText className="w-4 h-4 text-white" />
            )}
            <span>Compile PDF Report</span>
          </button>
        </div>
      </div>

      {/* Export notification download prompt */}
      {reportUrl && (
        <div className="p-4 bg-green-500/10 border border-green-500/20 text-green-500 rounded-2xl flex items-center justify-between text-xs animate-float" style={{ animationIterationCount: 1, animationDuration: '0.4s' }}>
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <span>Your <strong>{reportUrl.type} Report</strong> is compiled and ready for retrieval.</span>
          </div>
          <a
            href={reportUrl.url}
            download
            className="px-3.5 py-1.5 bg-green-500 hover:bg-green-600 text-white font-semibold rounded-xl flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download</span>
          </a>
        </div>
      )}

      {/* 2. Detailed Performance Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Line chart: Followers Growth breakdown per platform */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Audience Growth Slopes</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Detailed growth comparison by channel platform</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartFollowersGrowth} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 9 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', borderColor: '#475569', fontSize: 11 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
                <Line type="monotone" dataKey="Twitter" stroke="#38bdf8" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Instagram" stroke="#ec4899" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="Facebook" stroke="#2563eb" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="LinkedIn" stroke="#4338ca" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Bar chart: Engagement Interactions History */}
        <div className="glass-card p-6 rounded-2xl space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white">Audience Engagements History</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Daily likes, comments, and shares distribution</p>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartEngagementHistory} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} />
                <XAxis dataKey="date" tick={{ fontSize: 9 }} stroke="#94a3b8" />
                <YAxis tick={{ fontSize: 9 }} stroke="#94a3b8" />
                <Tooltip contentStyle={{ backgroundColor: theme === 'dark' ? '#0f172a' : '#ffffff', borderColor: '#475569', fontSize: 11 }} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: 10, paddingTop: 10 }} />
                <Bar dataKey="likes" stackId="a" fill="#f43f5e" />
                <Bar dataKey="comments" stackId="a" fill="#fbbf24" />
                <Bar dataKey="shares" stackId="a" fill="#6366f1" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* 3. Heatmap Grid: Best Posting Times */}
      <div className="glass-card p-6 rounded-2xl space-y-4">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-800 dark:text-white font-sans">Best Time to Post</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-sans">Heatmap correlation indicating peak workspace engagement hours</p>
          </div>
          
          {/* Legend index */}
          <div className="flex items-center gap-3 text-[9px] text-slate-400">
            <span>Idle</span>
            <div className="flex gap-1">
              <span className="w-3.5 h-3.5 bg-slate-100 dark:bg-slate-900 border rounded"></span>
              <span className="w-3.5 h-3.5 bg-indigo-100 rounded"></span>
              <span className="w-3.5 h-3.5 bg-indigo-300 rounded"></span>
              <span className="w-3.5 h-3.5 bg-indigo-500 rounded"></span>
              <span className="w-3.5 h-3.5 bg-indigo-650 rounded"></span>
            </div>
            <span>Peak</span>
          </div>
        </div>

        {/* Heatmap Blocks */}
        <div className="overflow-x-auto pr-1">
          <div className="min-w-[640px] grid grid-cols-13 gap-1.5 text-center text-[10px] font-medium font-sans">
            {/* Hour index columns labels */}
            <div></div>
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="text-slate-400 py-1 font-bold">{i * 2}:00</div>
            ))}

            {/* Days blocks rows */}
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <React.Fragment key={day}>
                <div className="text-slate-500 py-2.5 font-bold border-r border-slate-200 dark:border-slate-800 text-left pr-2 shrink-0">{day}</div>
                {Array.from({ length: 12 }).map((_, hourIdx) => {
                  const hourLabel = `${hourIdx * 2}:00`;
                  const block = bestPostingTimes.find(b => b.day === day && b.hour === hourLabel) || { score: 0 };
                  return (
                    <div
                      key={hourLabel}
                      title={`Time: ${day} ${hourLabel} | Score: ${block.score}`}
                      className={`py-3 rounded-lg border border-transparent hover:scale-105 hover:border-white/20 transition-all font-semibold select-none flex items-center justify-center cursor-pointer ${getHeatmapColor(block.score)}`}
                    >
                      {block.score}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AnalyticsDetail;
