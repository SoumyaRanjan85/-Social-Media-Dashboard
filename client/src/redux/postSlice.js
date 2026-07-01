import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';

const initialState = {
  posts: [],
  calendarPosts: [],
  queue: [],
  total: 0,
  totalPages: 1,
  currentPage: 1,
  loading: false,
  error: null
};

export const fetchPosts = createAsyncThunk('posts/fetchPosts', async (params = {}, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/posts', { params });
    return response.data;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to retrieve posts.');
  }
});

export const fetchCalendarPosts = createAsyncThunk('posts/fetchCalendarPosts', async ({ start, end }, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/posts/calendar', { params: { start, end } });
    return response.data.posts;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to retrieve calendar timeline.');
  }
});

export const fetchQueue = createAsyncThunk('posts/fetchQueue', async (_, { rejectWithValue }) => {
  try {
    const response = await axios.get('/api/posts/queue');
    return response.data.queue;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to fetch publishing queue.');
  }
});

export const createNewPost = createAsyncThunk('posts/createNewPost', async (postData, { rejectWithValue }) => {
  try {
    const response = await axios.post('/api/posts', postData);
    return response.data.post;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Post creation failed.');
  }
});

export const updateExistingPost = createAsyncThunk('posts/updateExistingPost', async ({ id, postData }, { rejectWithValue }) => {
  try {
    const response = await axios.put(`/api/posts/${id}`, postData);
    return response.data.post;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Updating post failed.');
  }
});

export const duplicatePost = createAsyncThunk('posts/duplicatePost', async (id, { rejectWithValue }) => {
  try {
    const response = await axios.post(`/api/posts/${id}/duplicate`);
    return response.data.post;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to clone post.');
  }
});

export const deletePost = createAsyncThunk('posts/deletePost', async (id, { rejectWithValue }) => {
  try {
    await axios.delete(`/api/posts/${id}`);
    return id;
  } catch (error) {
    return rejectWithValue(error.response?.data?.message || 'Failed to delete post.');
  }
});

const postSlice = createSlice({
  name: 'posts',
  initialState,
  reducers: {
    clearPostErrors: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Posts
      .addCase(fetchPosts.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchPosts.fulfilled, (state, action) => {
        state.loading = false;
        state.posts = action.payload.posts;
        state.total = action.payload.total;
        state.currentPage = action.payload.page;
        state.totalPages = action.payload.totalPages;
      })
      .addCase(fetchPosts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Calendar Posts
      .addCase(fetchCalendarPosts.fulfilled, (state, action) => {
        state.calendarPosts = action.payload;
      })
      // Fetch Queue
      .addCase(fetchQueue.fulfilled, (state, action) => {
        state.queue = action.payload;
      })
      // Create Post
      .addCase(createNewPost.pending, (state) => {
        state.loading = true;
      })
      .addCase(createNewPost.fulfilled, (state, action) => {
        state.loading = false;
        state.posts.unshift(action.payload);
      })
      .addCase(createNewPost.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update Post
      .addCase(updateExistingPost.fulfilled, (state, action) => {
        const index = state.posts.findIndex(p => p.id === action.payload.id);
        if (index !== -1) state.posts[index] = action.payload;
      })
      // Delete Post
      .addCase(deletePost.fulfilled, (state, action) => {
        state.posts = state.posts.filter(p => p.id !== action.payload);
        state.calendarPosts = state.calendarPosts.filter(p => p.id !== action.payload);
        state.queue = state.queue.filter(q => q.postId !== action.payload);
      });
  }
});

export const { clearPostErrors } = postSlice.actions;
export default postSlice.reducer;
