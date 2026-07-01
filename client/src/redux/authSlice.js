import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

// Get initial state from localStorage
const token = localStorage.getItem('token') || null;
const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

const initialState = {
  user,
  token,
  isAuthenticated: !!token,
  loading: false,
  error: null
};

// Set token helper
const setAuthHeaders = (token) => {
  if (token) {
    axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete axios.defaults.headers.common['Authorization'];
  }
};

if (token) setAuthHeaders(token);

export const loginUser = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const response = await axios.post('/api/auth/login', credentials);
    const { token, user } = response.data;
    
    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(user));
    setAuthHeaders(token);
    
    return { token, user };
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Login failed. Invalid email or password.');
  }
});

export const registerUser = createAsyncThunk('auth/register', async (userData, { rejectWithValue }) => {
  try {
    const response = await axios.post('/api/auth/register', userData);
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Registration failed.');
  }
});

export const updateProfile = createAsyncThunk('auth/updateProfile', async (profileData, { rejectWithValue }) => {
  try {
    const response = await axios.put('/api/auth/profile', profileData);
    const updatedProfile = response.data.profile;
    
    // Update local storage
    const user = JSON.parse(localStorage.getItem('user'));
    user.profile = updatedProfile;
    localStorage.setItem('user', JSON.stringify(user));
    
    return updatedProfile;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to update profile details.');
  }
});

export const changeAvatar = createAsyncThunk('auth/changeAvatar', async (formData, { rejectWithValue }) => {
  try {
    const response = await axios.post('/api/auth/avatar', formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    const avatarUrl = response.data.avatar;
    
    // Update local storage
    const user = JSON.parse(localStorage.getItem('user'));
    user.profile.avatar = avatarUrl;
    localStorage.setItem('user', JSON.stringify(user));
    
    return avatarUrl;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to upload profile picture.');
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout: (state) => {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setAuthHeaders(null);
      state.user = null;
      state.token = null;
      state.isAuthenticated = false;
      state.loading = false;
      state.error = null;
    },
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Login
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.isAuthenticated = true;
        state.token = action.payload.token;
        state.user = action.payload.user;
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Register
      .addCase(registerUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerUser.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(registerUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update profile
      .addCase(updateProfile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.loading = false;
        state.user.profile = action.payload;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Upload avatar
      .addCase(changeAvatar.fulfilled, (state, action) => {
        state.user.profile.avatar = action.payload;
      });
  }
});

export const { logout, clearError } = authSlice.actions;
export default authSlice.reducer;
