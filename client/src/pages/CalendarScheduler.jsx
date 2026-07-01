import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { fetchCalendarPosts, deletePost, duplicatePost } from '../redux/postSlice';
import { useNavigate } from 'react-router-dom';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Clock,
  CheckCircle,
  FileText,
  AlertCircle
} from 'lucide-react';

const CalendarScheduler = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { calendarPosts } = useSelector((state) => state.posts);

  // Calendar Focus Date State
  const [currentDate, setCurrentDate] = useState(new Date());

  // Range Calculations (fetch bounds for the full displayed month)
  const getMonthDateRange = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    
    // start boundary (first day of grid)
    const firstDayOfMonth = new Date(year, month, 1);
    const startOffset = firstDayOfMonth.getDay(); // 0 is Sunday
    const startDate = new Date(year, month, 1 - startOffset);

    // end boundary (last day of grid)
    const lastDayOfMonth = new Date(year, month + 1, 0);
    const endOffset = 6 - lastDayOfMonth.getDay();
    const endDate = new Date(year, month + 1, endOffset);

    return { start: startDate.toISOString(), end: endDate.toISOString() };
  };

  const syncCalendar = () => {
    const { start, end } = getMonthDateRange();
    dispatch(fetchCalendarPosts({ start, end }));
  };

  useEffect(() => {
    syncCalendar();
  }, [currentDate, dispatch]);

  const handlePrevMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(prev => new Date(prev.getFullYear(), prev.getMonth() + 1, 1));
  };

  const handleToday = () => {
    setCurrentDate(new Date());
  };

  const handlePostDelete = (id) => {
    if (confirm('Are you sure you want to delete this scheduled post?')) {
      dispatch(deletePost(id)).then(() => syncCalendar());
    }
  };

  const handlePostDuplicate = (id) => {
    dispatch(duplicatePost(id)).then(() => syncCalendar());
  };

  // Generate grid cells
  const generateGridCells = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDay = new Date(year, month, 1);
    const startingDayOfWeek = firstDay.getDay();

    const cells = [];
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    // 1. Days from previous month to fill start offsets
    const prevMonthDays = new Date(year, month, 0).getDate();
    for (let i = startingDayOfWeek - 1; i >= 0; i--) {
      const cellDate = new Date(year, month - 1, prevMonthDays - i);
      cells.push({ date: cellDate, isCurrentMonth: false });
    }

    // 2. Days of current month
    for (let day = 1; day <= daysInMonth; day++) {
      const cellDate = new Date(year, month, day);
      cells.push({ date: cellDate, isCurrentMonth: true });
    }

    // 3. Days from next month to fill end offsets to grid size (6 rows x 7 cols = 42 cells)
    const remainingOffset = 42 - cells.length;
    for (let day = 1; day <= remainingOffset; day++) {
      const cellDate = new Date(year, month + 1, day);
      cells.push({ date: cellDate, isCurrentMonth: false });
    }

    return cells;
  };

  // Filter posts matching specific cell day
  const getPostsForDay = (cellDate) => {
    return calendarPosts.filter(post => {
      const postDate = post.scheduledPost
        ? new Date(post.scheduledPost.scheduledAt)
        : new Date(post.createdAt);
      return postDate.getDate() === cellDate.getDate() &&
             postDate.getMonth() === cellDate.getMonth() &&
             postDate.getFullYear() === cellDate.getFullYear();
    });
  };

  const gridCells = generateGridCells();
  const monthNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  return (
    <div className="space-y-6">
      {/* 1. Header toolbar controls */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800 dark:text-white">Content Calendar</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">Map out, schedule, and orchestrate campaign posts visually</p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-1">
            <button onClick={handlePrevMonth} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-450"><ChevronLeft className="w-4 h-4" /></button>
            <button onClick={handleToday} className="px-3 py-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-250">Today</button>
            <button onClick={handleNextMonth} className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-500 dark:text-slate-450"><ChevronRight className="w-4 h-4" /></button>
          </div>
          <button onClick={() => navigate('/compose')} className="btn-primary py-2 px-4 text-xs flex items-center gap-2">
            <Plus className="w-4 h-4" />
            <span>Create Event</span>
          </button>
        </div>
      </div>

      {/* Calendar Header Month Title banner */}
      <div className="glass-card p-4 rounded-2xl flex items-center justify-between">
        <div className="flex items-center gap-2">
          <CalendarIcon className="w-5 h-5 text-indigo-500" />
          <span className="font-bold text-base text-slate-800 dark:text-white">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </span>
        </div>
        
        {/* Status Indicators list */}
        <div className="hidden lg:flex items-center gap-4 text-[10px] text-slate-500 dark:text-slate-400 font-medium">
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> Published</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500"></span> Scheduled</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-slate-400"></span> Draft</span>
          <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-red-500"></span> Failed</span>
        </div>
      </div>

      {/* 2. Grid Table layout */}
      <div className="border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 rounded-2xl overflow-hidden shadow-sm">
        {/* Week Days list */}
        <div className="grid grid-cols-7 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          {dayNames.map(day => (
            <div key={day} className="py-2.5 text-center text-[10px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wide border-r border-slate-200 dark:border-slate-800 last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        {/* Days Grid Cells */}
        <div className="grid grid-cols-7 grid-rows-6">
          {gridCells.map((cell, index) => {
            const isToday = new Date().toDateString() === cell.date.toDateString();
            const dayPosts = getPostsForDay(cell.date);

            return (
              <div
                key={index}
                className={`min-h-[100px] p-2 border-r border-b border-slate-200 dark:border-slate-800 last:border-r-0 relative group flex flex-col justify-between ${
                  !cell.isCurrentMonth
                    ? 'bg-slate-50/50 dark:bg-slate-950/20 text-slate-350 dark:text-slate-700'
                    : 'text-slate-800 dark:text-slate-200'
                }`}
              >
                {/* Cell Day Number */}
                <div className="flex justify-between items-center">
                  <span className={`text-[10px] font-bold w-6 h-6 flex items-center justify-center rounded-full ${
                    isToday
                      ? 'bg-indigo-500 text-white shadow-md'
                      : 'text-slate-450 dark:text-slate-500'
                  }`}>
                    {cell.date.getDate()}
                  </span>
                  
                  {/* Plus create button on cell hover */}
                  <button
                    onClick={() => {
                      // Pre-fill target date in post composer
                      const year = cell.date.getFullYear();
                      const month = String(cell.date.getMonth() + 1).padStart(2, '0');
                      const day = String(cell.date.getDate()).padStart(2, '0');
                      navigate(`/compose?date=${year}-${month}-${day}`);
                    }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500 transition-opacity"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Day Posts List */}
                <div className="flex-1 mt-2 space-y-1 overflow-y-auto max-h-[80px] pr-0.5">
                  {dayPosts.map(post => {
                    let statusColor = 'bg-slate-400/10 border-slate-400/20 text-slate-500';
                    let statusIcon = <FileText className="w-2.5 h-2.5 shrink-0" />;

                    if (post.status === 'PUBLISHED') {
                      statusColor = 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500';
                      statusIcon = <CheckCircle className="w-2.5 h-2.5 shrink-0" />;
                    } else if (post.status === 'SCHEDULED') {
                      statusColor = 'bg-amber-500/10 border-amber-500/20 text-amber-500';
                      statusIcon = <Clock className="w-2.5 h-2.5 shrink-0" />;
                    } else if (post.status === 'FAILED') {
                      statusColor = 'bg-red-500/10 border-red-500/20 text-red-500';
                      statusIcon = <AlertCircle className="w-2.5 h-2.5 shrink-0" />;
                    }

                    return (
                      <div
                        key={post.id}
                        className={`p-1.5 rounded-lg border text-[9px] flex items-center justify-between gap-1 group/post relative cursor-pointer font-medium ${statusColor}`}
                        onClick={() => navigate(post.status === 'PUBLISHED' ? '/analytics' : `/compose/${post.id}`)}
                      >
                        <div className="flex items-center gap-1 min-w-0">
                          {statusIcon}
                          <span className="truncate leading-none">{post.content}</span>
                        </div>

                        {/* Calendar hover action popover controls */}
                        <div className="absolute right-1 top-1/2 -translate-y-1/2 hidden group-hover/post:flex items-center gap-0.5 bg-white dark:bg-slate-900 shadow-lg border border-slate-200 dark:border-slate-800 rounded-lg p-0.5 z-10">
                          {post.status !== 'PUBLISHED' && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/compose/${post.id}`);
                              }}
                              className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500"
                            >
                              <Edit2 className="w-2.5 h-2.5" />
                            </button>
                          )}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePostDuplicate(post.id);
                            }}
                            title="Duplicate"
                            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded text-slate-500"
                          >
                            <Copy className="w-2.5 h-2.5" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePostDelete(post.id);
                            }}
                            className="p-1 hover:bg-red-50 hover:text-red-650 rounded text-slate-500"
                          >
                            <Trash2 className="w-2.5 h-2.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default CalendarScheduler;
