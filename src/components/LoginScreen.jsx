import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, Lock, Eye, EyeOff, Volume2, VolumeX } from 'lucide-react';
import { HeartDiceLogo } from './Avatars';
import { postJsonWithRetry } from '../utils/api';
import { playPop, playChime } from '../utils/sound';

export default function LoginScreen({
  muted,
  setMuted,
  onLoginSuccess,
  onGoToRegister,
  onGuestPlay,
  onNotify,
  onOpenLegal,
}) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [statusNote, setStatusNote] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !trimmedEmail.includes('@')) {
      setError('Please enter a valid email address.');
      playPop(muted, 300);
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      playPop(muted, 300);
      return;
    }

    setError('');
    setStatusNote('');
    setLoading(true);
    try {
      const { ok, data } = await postJsonWithRetry(
        '/api/auth/login',
        { email: trimmedEmail, password },
        { onSlow: () => setStatusNote('Waking up server (~20s)...') }
      );
      if (!ok) {
        setError(data.error || 'Invalid email or password.');
        playPop(muted, 300);
        setLoading(false);
        setStatusNote('');
        return;
      }

      playChime(muted);
      onLoginSuccess(data.token, data.user);
    } catch {
      setError('Server is taking too long to respond. Please tap Sign In again.');
      playPop(muted, 300);
      setLoading(false);
      setStatusNote('');
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.28 }}
      className="relative flex flex-col justify-between min-h-dvh px-5 pt-5 pb-7"
    >
      {/* Top Sound Toggle */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setMuted(!muted)}
          aria-label={muted ? 'Unmute sounds' : 'Mute sounds'}
          className="glass-pill w-9 h-9 rounded-full flex items-center justify-center text-[#766A86] hover:text-[#302344] transition cursor-pointer"
        >
          {muted ? (
            <VolumeX className="w-4 h-4" />
          ) : (
            <Volume2 className="w-4 h-4 text-[#F36F9A]" />
          )}
        </button>
      </div>

      {/* Hero Logo & Title */}
      <div className="flex flex-col items-center text-center mt-1 mb-5">
        <motion.div
          animate={{ y: [0, -5, 0] }}
          transition={{ duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
        >
          <img
            src="./assets/pastel/heart-dice-3d.png"
            alt="Date Night Board"
            className="w-24 h-24 object-contain drop-shadow-[0_10px_24px_rgba(243,111,154,0.28)]"
          />
        </motion.div>
        <h1 className="font-display text-[28px] font-bold tracking-tight text-[#302344] mt-2 leading-tight">
          Date Night Board
        </h1>
        <p className="text-sm text-[#766A86] mt-0.5">
          Your cozy space for two
        </p>
      </div>

      {/* Frosted Glass Login Card */}
      <div className="glass-card rounded-[28px] p-5 space-y-3.5 my-auto">
        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Email Input */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 border border-[#E9DDFB] px-3.5 py-3 focus-within:border-[#FF8EAC] transition">
            <Mail className="w-4 h-4 text-[#A69AAF] shrink-0" />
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

          {/* Password Input */}
          <div className="flex items-center gap-3 rounded-2xl bg-white/90 border border-[#E9DDFB] px-3.5 py-3 focus-within:border-[#FF8EAC] transition">
            <Lock className="w-4 h-4 text-[#A69AAF] shrink-0" />
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => {
                setError('');
                setPassword(e.target.value);
              }}
              placeholder="Password"
              className="w-full bg-transparent text-sm text-[#302344] placeholder:text-[#A69AAF] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="text-[#A69AAF] hover:text-[#302344] transition cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Forgot Password / Error */}
          <div className="flex items-center justify-between min-h-[18px] px-1 gap-2">
            {error ? (
              <span className="text-[11px] text-[#FF6B8B]">{error}</span>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={() => {
                playPop(muted, 480);
                onNotify?.('Password reset coming soon!');
              }}
              className="text-xs text-[#FF8FA3] hover:text-[#FFB3C1] transition shrink-0 cursor-pointer"
            >
              Forgot password?
            </button>
          </div>

          {/* Sign In CTA */}
          <motion.button
            whileTap={{ scale: 0.97 }}
            disabled={loading}
            type="submit"
            className="w-full py-3.5 rounded-full btn-coral-glow text-white font-display font-bold text-base tracking-wide transition cursor-pointer disabled:opacity-60"
          >
            {loading ? (statusNote || 'Signing In...') : 'Sign In'}
          </motion.button>
        </form>
      </div>

      {/* Bottom Sign Up Link & Play as Guest */}
      <div className="flex flex-col items-center gap-3 mt-5">
        <p className="text-xs text-[#766A86]">
          Don&apos;t have an account?{' '}
          <button
            type="button"
            onClick={() => {
              playPop(muted, 540);
              onGoToRegister();
            }}
            className="text-[#F36F9A] font-bold hover:underline cursor-pointer"
          >
            Sign Up
          </button>
        </p>

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          onClick={() => {
            playPop(muted, 600);
            onGuestPlay();
          }}
          className="px-6 py-2 rounded-full glass-pill text-xs font-semibold text-[#302344] hover:text-[#F36F9A] transition cursor-pointer"
        >
          Play as Guest
        </motion.button>

        <div className="flex items-center justify-center gap-3 text-[11px] text-[#766A86] pt-1">
          <button
            type="button"
            onClick={() => onOpenLegal?.('privacy')}
            className="hover:text-white/80 underline cursor-pointer"
          >
            Privacy Policy
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => onOpenLegal?.('terms')}
            className="hover:text-white/80 underline cursor-pointer"
          >
            Terms (18+)
          </button>
          <span>•</span>
          <button
            type="button"
            onClick={() => onOpenLegal?.('support')}
            className="hover:text-white/80 underline cursor-pointer"
          >
            Support
          </button>
        </div>
      </div>
    </motion.div>
  );
}
