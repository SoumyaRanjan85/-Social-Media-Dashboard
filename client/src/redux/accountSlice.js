import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const initialState = {
  accounts: [],
  loading: false,
  error: null
};

export const fetchAccounts = createAsyncThunk('accounts/fetchAccounts', async (_, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/accounts');
    return response.data.accounts;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to retrieve social accounts.');
  }
});

export const connectSocialAccount = createAsyncThunk('accounts/connect', async (connectData, { rejectWithValue }) => {
  try {
    const response = await axios.post('/api/accounts/connect', connectData);
    return response.data.account;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to connect social account.');
  }
});

export const reconnectSocialAccount = createAsyncThunk('accounts/reconnect', async (id, { rejectWithValue }) => {
  try {
    const response = await axios.post(`/api/accounts/reconnect/${id}`);
    return response.data.account;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to reconnect profile.');
  }
});

export const disconnectSocialAccount = createAsyncThunk('accounts/disconnect', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/accounts/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to disconnect profile.');
  }
});

const accountSlice = createSlice({
  name: 'accounts',
  initialState,
  reducers: {
    clearAccountErrors: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch
      .addCase(fetchAccounts.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchAccounts.fulfilled, (state, action) => {
        state.loading = false;
        state.accounts = action.payload;
      })
      .addCase(fetchAccounts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Connect
      .addCase(connectSocialAccount.pending, (state) => {
        state.loading = true;
      })
      .addCase(connectSocialAccount.fulfilled, (state, action) => {
        state.loading = false;
        state.accounts.push(action.payload);
      })
      .addCase(connectSocialAccount.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Reconnect
      .addCase(reconnectSocialAccount.fulfilled, (state, action) => {
        const index = state.accounts.findIndex(a => a.id === action.payload.id);
        if (index !== -1) state.accounts[index] = action.payload;
      })
      // Disconnect
      .addCase(disconnectSocialAccount.fulfilled, (state, action) => {
        state.accounts = state.accounts.filter(a => a.id !== action.payload);
      });
  }
});

export const { clearAccountErrors } = accountSlice.actions;
export default accountSlice.reducer;
