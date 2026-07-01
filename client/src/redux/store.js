import { configureStore } from '@reduxjs/toolkit';
import authReducer from './authSlice';
import postReducer from './postSlice';
import accountReducer from './accountSlice';
import analyticsReducer from './analyticsSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    posts: postReducer,
    accounts: accountReducer,
    analytics: analyticsReducer
  },
  devTools: process.env.NODE_ENV !== 'production'
});

export default store;
