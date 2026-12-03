import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, User, Eye, EyeOff, ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { AVATARS, AnimalAvatar, HeartDiceLogo } from './Avatars';
import { postJsonWithRetry } from '../utils/api';
import { playPop, playChime } from '../utils/sound';

export default function RegisterScreen({
  muted,
  setMuted,
  onRegisterSuccess,
  onGoToLogin,
  onOpenLegal,
}) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [avatar, setAvatar] = useState('bear');
  const [agreedLegal, setAgreedLegal] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (trimmedName.length < 2) {
      setError('Name must be at least 2 characters.');
      playPop(muted, 300);
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      playPop(muted, 300);
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      playPop(muted, 300);
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      playPop(muted, 300);
      return;
    }
    if (!agreedLegal) {
      setError('Please confirm you are 18+ and accept the Terms & Privacy Policy.');
      playPop(muted, 300);
      return;
    }

    setError('');
    setStatusNote('');
    setLoading(true);
    try {
      const { ok, data } = await postJsonWithRetry(
        '/api/auth/register',
        {
          name: trimmedName,
          email: trimmedEmail,
          password,
          avatar,
        },
        { onSlow: () => setStatusNote('Waking up server (~20s)...') }
      );
      if (!ok) {
        setError(data.error || 'Could not create account.');
        playPop(muted, 300);
        setLoading(false);
        setStatusNote('');
        return;
      }

      playChime(muted);
      onRegisterSuccess(data.token, data.user);
    } catch {
      setError('Server is taking too long to respond. Please tap Sign Up again.');
      playPop(muted, 300);
      setLoading(false);
      setStatusNote('');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.26 }}
      className="relative flex flex-col justify-between min-h-dvh px-5 pt-5 pb-6"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            playPop(muted, 440);
            onGoToLogin();
          }}
          aria-label="Back to Sign In"
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] transition cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#B87A14]" />
          )}
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col items-center text-center mt-1 mb-3">
        <HeartDiceLogo className="w-16 h-16" />
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#302344] mt-1">
          Create Account
        </h1>
        <p className="text-xs text-[#D64174]/80 mt-0.5">
          Save your profile, avatars &amp; date memories
        </p>
      </div>

      {/* Registration Glass Card */}
      <div className="glass-card rounded-[28px] p-5 my-auto">
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Name */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 border border-[#E9DDFB] px-3.5 py-2.5 focus-within:border-[#FF6B8B]/70 transition">
            <User className="w-4 h-4 text-[#766A86] shrink-0" />
            <input
              type="text"
              maxLength={60}
              value={name}
              onChange={(e) => {
                setError('');
                setName(e.target.value);
              }}
              placeholder="Your Name (e.g. Leo)"
              className="w-full bg-transparent text-sm text-[#302344] placeholder:text-[#A69AAF] focus:outline-none"
            />
          </div>

          {/* Email */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 border border-[#E9DDFB] px-3.5 py-2.5 focus-within:border-[#FF6B8B]/70 transition">
            <Mail className="w-4 h-4 text-[#766A86] shrink-0" />
            <input
              type="email"
              autoCapitalize="none"
              autoCorrect="off"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setError('');
                setEmail(e.target.value);
              }}
              placeholder="Email"
              className="w-full bg-transparent text-sm text-[#302344] placeholder:text-[#A69AAF] focus:outline-none"
            />
          </div>

          {/* Password */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 border border-[#E9DDFB] px-3.5 py-2.5 focus-within:border-[#FF6B8B]/70 transition">
            <Lock className="w-4 h-4 text-[#766A86] shrink-0" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setError('');
                setPassword(e.target.value);
              }}
              placeholder="Password (min 6 chars)"
              className="w-full bg-transparent text-sm text-[#302344] placeholder:text-[#A69AAF] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="text-[#766A86] hover:text-[#766A86] transition cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Confirm Password */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 border border-[#E9DDFB] px-3.5 py-2.5 focus-within:border-[#FF6B8B]/70 transition">
            <Lock className="w-4 h-4 text-[#766A86] shrink-0" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => {
                setError('');
                setConfirmPassword(e.target.value);
              }}
              placeholder="Confirm Password"
              className="w-full bg-transparent text-sm text-[#302344] placeholder:text-[#A69AAF] focus:outline-none"
            />
          </div>

          {/* Choose Avatar */}
          <div className="pt-1">
            <p className="text-[11px] font-semibold text-[#766A86] uppercase tracking-wider mb-2 px-1">
              Choose Your Avatar
            </p>
            <div className="grid grid-cols-4 gap-2">
              {AVATARS.map((av) => {
                const active = avatar === av.id;
                return (
                  <button
                    key={av.id}
                    type="button"
                    onClick={() => {
                      playPop(muted, 620);
                      setAvatar(av.id);
                    }}
                    className="flex flex-col items-center gap-1 cursor-pointer"
                  >
                    <div
                      className={`w-13 h-13 rounded-full overflow-hidden bg-[#F8F5FF] border transition-all ${
                        active
                          ? `ring-2 ${av.ring} border-transparent scale-105 shadow-[0_6px_18px_rgba(243,111,154,0.32)]`
                          : 'border-[#E9DDFB] opacity-85 hover:opacity-100'
                      }`}
                    >
                      <AnimalAvatar id={av.id} size="md" />
                    </div>
                    <span
                      className={`text-[11px] ${
                        active ? 'text-[#302344] font-semibold' : 'text-[#766A86]'
                      }`}
                    >
                      {av.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 18+ & Legal Confirmation */}
          <label className="flex items-start gap-2.5 px-1 pt-1 text-[11px] text-[#766A86] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={agreedLegal}
              onChange={(e) => {
                setError('');
                setAgreedLegal(e.target.checked);
              }}
              className="mt-0.5 accent-[#FF6B8B] w-3.5 h-3.5 rounded cursor-pointer shrink-0"
            />
            <span className="leading-snug">
              I confirm I am <strong className="text-[#B87A14]">18+</strong> and agree to the{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('terms')}
                className="text-[#D64174] underline cursor-pointer"
              >
                Terms
              </button>{' '}
              &amp;{' '}
              <button
                type="button"
                onClick={() => onOpenLegal?.('privacy')}
                className="text-[#64DFDF] underline cursor-pointer"
              >
                Privacy Policy
              </button>
              .
            </span>
          </label>

          {error && (
            <p className="text-xs text-[#FF6B8B] text-center pt-1">{error}</p>
          )}

          {/* Submit */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={loading}
            type="submit"
            className="w-full py-3.5 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-base tracking-wide transition cursor-pointer disabled:opacity-60 mt-1"
          >
            {loading ? (statusNote || 'Creating Account...') : 'Sign Up'}
          </motion.button>
        </form>
      </div>

      {/* Bottom Link */}
      <div className="text-center mt-4">
        <p className="text-xs text-[#766A86]">
          Already have an account?{' '}
          <button
            type="button"
            onClick={() => {
              playPop(muted, 540);
              onGoToLogin();
            }}
            className="text-[#FF6B8B] font-semibold hover:underline cursor-pointer"
          >
            Sign In
          </button>
        </p>
      </div>
    </motion.div>
  );
}
