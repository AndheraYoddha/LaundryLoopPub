/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  User,
} from 'firebase/auth';
import { auth } from '../firebase';
import { Shirt, Lock, Mail, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';

interface AuthScreenProps {
  currentUser: User | null;
  onRefreshAuth: () => Promise<void>;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ currentUser, onRefreshAuth }) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [email, setEmail] = useState('doyourhome@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // If user is logged in but email is not verified
  if (currentUser && !currentUser.emailVerified) {
    const handleResendVerification = async () => {
      try {
        setIsLoading(true);
        setError(null);
        await sendEmailVerification(currentUser);
        setInfoMessage('A verification link has been sent to ' + currentUser.email + '. Please check your inbox and spam folder.');
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to send verification email.');
      } finally {
        setIsLoading(false);
      }
    };

    const handleCheckVerification = async () => {
      try {
        setIsRefreshing(true);
        setError(null);
        await onRefreshAuth();
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to reload authentication state.');
      } finally {
        setIsRefreshing(false);
      }
    };

    const handleSignOut = async () => {
      await auth.signOut();
    };

    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
        <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8 text-center">
          <div className="w-14 h-14 bg-amber-100 text-amber-700 rounded-2xl mx-auto flex items-center justify-center mb-4">
            <Mail className="w-7 h-7" />
          </div>

          <h2 className="text-xl font-bold text-slate-900 mb-2">Verify Household Email</h2>
          <p className="text-sm text-slate-600 mb-4 leading-relaxed">
            For security and privacy, your shared household email (<strong>{currentUser.email}</strong>) must be verified before accessing family laundry records.
          </p>

          {infoMessage && (
            <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-start gap-2 text-left border border-emerald-200">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {error && (
            <div className="mb-4 p-3 bg-rose-50 text-rose-800 text-xs rounded-xl flex items-start gap-2 text-left border border-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-3 pt-2">
            <button
              onClick={handleCheckVerification}
              disabled={isRefreshing}
              className="w-full py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-medium rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Checking verification...' : "I've Verified My Email — Continue"}
            </button>

            <button
              onClick={handleResendVerification}
              disabled={isLoading}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors cursor-pointer disabled:opacity-50"
            >
              Resend Verification Link
            </button>

            <button
              onClick={handleSignOut}
              className="w-full py-2 text-xs text-slate-500 hover:text-slate-800 transition-colors"
            >
              Sign out / Use another email
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Login or Register flow
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      if (isRegistering) {
        const userCred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await sendEmailVerification(userCred.user);
        setInfoMessage('Registration successful! A verification email has been sent to ' + email.trim());
      } else {
        await signInWithEmailAndPassword(auth, email.trim(), password);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Authentication failed';
      if (msg.includes('auth/invalid-credential') || msg.includes('auth/wrong-password') || msg.includes('auth/user-not-found')) {
        setError('Incorrect email or password. Please verify your credentials or register if this is your first time.');
      } else if (msg.includes('auth/email-already-in-use')) {
        setError('This email is already registered. Please switch to Log In below.');
      } else if (msg.includes('auth/weak-password')) {
        setError('Password should be at least 6 characters long.');
      } else if (msg.includes('auth/invalid-email')) {
        setError('Please enter a valid email address.');
      } else {
        setError(msg);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      setError('Please enter your household email above to reset password.');
      return;
    }
    try {
      setIsLoading(true);
      setError(null);
      await sendPasswordResetEmail(auth, email.trim());
      setInfoMessage('Password reset link has been sent to ' + email.trim());
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to send password reset email.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center px-4 py-8">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-sm border border-slate-200 p-6 sm:p-8">
        <div className="text-center mb-6">
          <div className="w-14 h-14 bg-sky-100 text-sky-700 rounded-2xl mx-auto flex items-center justify-center mb-3">
            <Shirt className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Family Laundry</h1>
          <p className="text-xs text-slate-500 mt-1">
            Single shared login for Payal, Ashok & Arman (3-Person Household)
          </p>
        </div>

        {infoMessage && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-xs rounded-xl flex items-start gap-2 border border-emerald-200">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 mt-0.5" />
            <span>{infoMessage}</span>
          </div>
        )}

        {error && (
          <div className="mb-4 p-3 bg-rose-50 text-rose-800 text-xs rounded-xl flex items-start gap-2 border border-rose-200">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Shared Household Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="household@example.com"
                className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>
            <p className="text-[11px] text-slate-500 mt-1">
              Configured for approved household: <span className="font-medium text-slate-700">doyourhome@gmail.com</span>
            </p>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="block text-xs font-semibold text-slate-700">
                Household Password
              </label>
              {!isRegistering && (
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-[11px] text-sky-600 hover:text-sky-700 hover:underline"
                >
                  Forgot password?
                </button>
              )}
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full mt-2 py-3 px-4 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-xl text-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-sm"
          >
            {isLoading ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : isRegistering ? (
              'Create Shared Account'
            ) : (
              'Log In to Household'
            )}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 text-center space-y-2">
          <p className="text-xs text-slate-600">
            {isRegistering ? 'Already created the household account?' : 'First time setting up the household?'}
            <button
              type="button"
              onClick={() => {
                setIsRegistering(!isRegistering);
                setError(null);
                setInfoMessage(null);
              }}
              className="ml-1 text-sky-600 font-semibold hover:underline cursor-pointer"
            >
              {isRegistering ? 'Log In' : 'Register Account'}
            </button>
          </p>

          <div>
            <a
              href="?demo=1"
              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-sky-600 transition-colors"
            >
              <span>Explore Dashboard Preview (Demo Mode)</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
