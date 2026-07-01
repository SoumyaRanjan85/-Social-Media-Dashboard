import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const initialState = {
  stats: {},
  latestFollowersList: [],
  topPosts: [],
  activities: [],
  chartFollowersGrowth: [],
  chartEngagementHistory: [],
  bestPostingTimes: [],
  platformShare: [],
  loading: false,
  error: null
};

export const fetchOverviewStats = createAsyncThunk('analytics/fetchOverview', async (_, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/analytics/overview');
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch analytics overview.');
  }
});

export const fetchChartsData = createAsyncThunk('analytics/fetchCharts', async (_, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/analytics/charts');
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch charting records.');
  }
});

export const triggerPdfExport = createAsyncThunk('analytics/exportPdf', async (_, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/analytics/export/pdf');
    return response.data.downloadUrl;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'PDF compilation failed.');
  }
});

export const triggerCsvExport = createAsyncThunk('analytics/exportCsv', async (_, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/analytics/export/csv');
    return response.data.downloadUrl;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'CSV compilation failed.');
  }
});

const analyticsSlice = createSlice({
  name: 'analytics',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      // Overview stats
      .addCase(fetchOverviewStats.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchOverviewStats.fulfilled, (state, action) => {
        state.loading = false;
        state.stats = action.payload.stats;
        state.latestFollowersList = action.payload.latestFollowersList;
        state.topPosts = action.payload.topPosts;
        state.activities = action.payload.activities;
      })
      .addCase(fetchOverviewStats.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Charts data
      .addCase(fetchChartsData.fulfilled, (state, action) => {
        state.chartFollowersGrowth = action.payload.followersGrowth;
        state.chartEngagementHistory = action.payload.engagementHistory;
        state.bestPostingTimes = action.payload.bestPostingTimes;
        state.platformShare = action.payload.platformShare;
      });
  }
});

export default analyticsSlice.reducer;
