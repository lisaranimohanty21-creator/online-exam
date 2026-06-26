import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import axios from 'axios';
import { useDispatch, useSelector } from 'react-redux';
import { loginStart, loginSuccess, loginFailure } from '../redux/slices/authSlice';
import { motion } from 'framer-motion';
import { Shield, Mail, Lock, User, ArrowRight, AlertCircle, Loader } from 'lucide-react';

const loginSchema = z.object({
  loginId: z.string().min(3, { message: "Identifier must be at least 3 characters" }),
  password: z.string().min(5, { message: "Password must be at least 5 characters" }),
  isAdmin: z.boolean().default(false),
});

export default function LoginPage() {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { loading, error } = useSelector((state) => state.auth);
  const [isAdminLogin, setIsAdminLogin] = useState(false);

  const { register, handleSubmit, setValue, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      loginId: '',
      password: '',
      isAdmin: false
    }
  });

  const onSubmit = async (data) => {
    dispatch(loginStart());
    try {
      if (data.isAdmin) {
        // Admin Login
        const res = await axios.post('/api/v1/adminlogin', {
          username: data.loginId,
          password: data.password
        });
        if (res.data.success) {
          dispatch(loginSuccess({
            token: res.data.token,
            user: { ...res.data.user, type: 'ADMIN' }
          }));
          navigate('/dashboard');
        } else {
          dispatch(loginFailure(res.data.message || 'Login failed'));
        }
      } else {
        // Student / Instructor Login
        const res = await axios.post('/api/v1/login', {
          email: data.loginId,
          password: data.password
        });
        if (res.data.success) {
          dispatch(loginSuccess({
            token: res.data.token,
            user: res.data.user
          }));
          navigate('/dashboard');
        } else {
          dispatch(loginFailure(res.data.message || 'Login failed'));
        }
      }
    } catch (err) {
      dispatch(loginFailure(err.response?.data?.message || 'Server connection error'));
    }
  };

  const handleRoleToggle = (adminMode) => {
    setIsAdminLogin(adminMode);
    setValue('isAdmin', adminMode);
    setValue('loginId', '');
    setValue('password', '');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-4 transition-colors duration-200 relative overflow-hidden">
      
      {/* Decorative Glows */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-500/10 dark:bg-brand-500/5 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-500/10 dark:bg-indigo-500/5 rounded-full blur-[100px] pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-xl overflow-hidden p-8 z-10"
      >
        <div className="text-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-brand-600 to-indigo-500 flex items-center justify-center text-white mx-auto shadow-md mb-4">
            <span className="font-extrabold text-xl">E</span>
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-950 dark:text-white">Welcome back</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm font-light mt-1.5">Access your examination console</p>
        </div>

        {/* Role Selector Tabs */}
        <div className="grid grid-cols-2 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl mb-6">
          <button
            type="button"
            onClick={() => handleRoleToggle(false)}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              !isAdminLogin 
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Student / Teacher
          </button>
          <button
            type="button"
            onClick={() => handleRoleToggle(true)}
            className={`py-2 text-xs font-semibold rounded-lg transition-all ${
              isAdminLogin 
                ? 'bg-white dark:bg-slate-900 text-brand-600 dark:text-brand-400 shadow-sm' 
                : 'text-slate-500 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            Administrator
          </button>
        </div>

        {error && (
          <div className="p-3 mb-6 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800/40 rounded-xl flex items-start gap-3 text-red-600 dark:text-red-400 text-xs">
            <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">
              {isAdminLogin ? "Admin Username" : "Email Address"}
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                {isAdminLogin ? <User className="w-4 h-4" /> : <Mail className="w-4 h-4" />}
              </span>
              <input
                {...register('loginId')}
                type={isAdminLogin ? "text" : "email"}
                placeholder={isAdminLogin ? "sysadmin" : "name@domain.com"}
                className={`w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-brand-500 transition-colors ${
                  errors.loginId ? 'border-red-500 focus:border-red-500' : ''
                }`}
              />
            </div>
            {errors.loginId && (
              <span className="text-red-500 text-xs mt-1 block">{errors.loginId.message}</span>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 uppercase tracking-wider">
                Password
              </label>
              <Link 
                to="/forgot-password" 
                className="text-xs text-brand-600 dark:text-brand-400 hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-400 pointer-events-none">
                <Lock className="w-4 h-4" />
              </span>
              <input
                {...register('password')}
                type="password"
                placeholder="&bull;&bull;&bull;&bull;&bull;&bull;&bull;&bull;"
                className={`w-full pl-10 pr-4 py-3 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white rounded-xl border border-slate-200 dark:border-slate-800 text-sm focus:outline-none focus:border-brand-500 transition-colors ${
                  errors.password ? 'border-red-500 focus:border-red-500' : ''
                }`}
              />
            </div>
            {errors.password && (
              <span className="text-red-500 text-xs mt-1 block">{errors.password.message}</span>
            )}
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-gradient-to-r from-brand-600 to-indigo-650 hover:from-brand-700 hover:to-indigo-750 text-white font-semibold rounded-xl transition-all flex items-center justify-center gap-2 group shadow-md"
          >
            {loading ? (
              <Loader className="w-4 h-4 animate-spin" />
            ) : (
              <>
                Sign in <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        {!isAdminLogin && (
          <div className="mt-8 text-center text-xs font-light text-slate-500 dark:text-slate-400 border-t border-slate-100 dark:border-slate-850 pt-6">
            Don't have an account?{' '}
            <Link to="/register" className="font-semibold text-brand-600 dark:text-brand-400 hover:underline">
              Create an account
            </Link>
          </div>
        )}
      </motion.div>
    </div>
  );
}
