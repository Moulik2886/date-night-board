import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Palette, Trash2, Clock } from 'lucide-react';
import { playPop, playChime } from '../utils/sound';

const COLORS = ['#FF6B8B', '#FFD166', '#38BDF8', '#FFFFFF'];

export default function DoodleMiniGame({
  doodleState,
  isDrawer,
  isMultiplayer,
  drawerName,
  guesserName,
  incomingStroke,
  clearSignal,
  subscribeGameAction,
  mySocketId,
  muted,
  onStroke,
  onClear,
  onGuess,
  onFinish,
}) {
  const canvasRef = useRef(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef(null);

  const [color, setColor] = useState('#FF6B8B');
  const [secondsLeft, setSecondsLeft] = useState(30);

  const drawSegment = (x0, y0, x1, y1, strokeColor) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  // Direct zero-drop subscription for real-time partner strokes & clears
  useEffect(() => {
    if (!subscribeGameAction) return;
    return subscribeGameAction((action) => {
      if (!action || (mySocketId && action.from === mySocketId)) return;
      if (action.type === 'DOODLE_STROKE' && action.payload) {
        const { x0, y0, x1, y1, color: strokeColor } = action.payload;
        drawSegment(x0, y0, x1, y1, strokeColor);
      } else if (action.type === 'DOODLE_CLEAR') {
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
        }
      }
    });
  }, [subscribeGameAction, mySocketId]);

  // Fallback: Draw remote partner strokes if passed via prop
  useEffect(() => {
    if (subscribeGameAction || !incomingStroke) return;
    drawSegment(
      incomingStroke.x0,
      incomingStroke.y0,
      incomingStroke.x1,
      incomingStroke.y1,
      incomingStroke.color
    );
  }, [incomingStroke, subscribeGameAction]);

  // Clear canvas on remote clear
  useEffect(() => {
    if (!clearSignal) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }, [clearSignal]);

  // 30-second countdown timer
  useEffect(() => {
    if (doodleState.resolved) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [doodleState.resolved]);

  const getPoint = (e) => {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e) => {
    if ((!isDrawer && isMultiplayer) || doodleState.resolved || secondsLeft === 0) return;
    e.currentTarget?.setPointerCapture?.(e.pointerId);
    const pt = getPoint(e);
    drawingRef.current = true;
    lastPtRef.current = pt;
    drawSegment(pt.x, pt.y, pt.x + 0.01, pt.y + 0.01, color);
    onStroke?.({
      x0: pt.x,
      y0: pt.y,
      x1: pt.x + 0.01,
      y1: pt.y + 0.01,
      color,
    });
  };

  const handlePointerMove = (e) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const nextPt = getPoint(e);
    const prevPt = lastPtRef.current;
    drawSegment(prevPt.x, prevPt.y, nextPt.x, nextPt.y, color);
    onStroke?.({
      x0: prevPt.x,
      y0: prevPt.y,
      x1: nextPt.x,
      y1: nextPt.y,
      color,
    });
    lastPtRef.current = nextPt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleClearCanvas = () => {
    playPop(muted, 420);
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height);
    }
    onClear?.();
  };

  const timeExpired = secondsLeft === 0 && !doodleState.resolved;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-[#0d081a]/82 backdrop-blur-md flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="w-full max-w-[350px] glass-card rounded-[32px] p-5 text-center space-y-3"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#38BDF8] text-[#082032] text-[11px] font-display font-bold uppercase">
            <Palette className="w-3.5 h-3.5" />
            <span>30s Doodle</span>
          </span>

          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-display font-bold ${
              secondsLeft <= 7
                ? 'bg-[#FF6B8B]/30 text-[#FF6B8B] animate-pulse'
                : 'glass-pill text-[#FFD166]'
            }`}
          >
            <Clock className="w-3.5 h-3.5" />
            <span>{secondsLeft}s</span>
          </span>
        </div>

        {/* Prompt / Instruction */}
        {isDrawer ? (
          <div>
            <p className="text-[11px] text-white/60">Draw this for {guesserName}:</p>
            <p className="font-display text-xl font-bold text-[#FFD166]">
              {doodleState.prompt.word}
            </p>
          </div>
        ) : (
          <div>
            <p className="text-[11px] text-white/60">{drawerName} is drawing...</p>
            <p className="font-display text-base font-bold text-white">
              Guess the Doodle!
            </p>
          </div>
        )}

        {/* Canvas */}
        <div className="rounded-2xl bg-[#110c21]/90 border border-white/15 overflow-hidden relative">
          <canvas
            ref={canvasRef}
            width={290}
            height={190}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onPointerLeave={handlePointerUp}
            className={`w-full h-[190px] touch-none block ${
              isDrawer || !isMultiplayer ? 'cursor-crosshair' : 'cursor-default'
            }`}
          />
        </div>

        {/* Color Palette for Drawer */}
        {(isDrawer || !isMultiplayer) && !doodleState.resolved && !timeExpired && (
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              {COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => {
                    playPop(muted, 600);
                    setColor(c);
                  }}
                  style={{ backgroundColor: c }}
                  className={`w-6 h-6 rounded-full border-2 transition cursor-pointer ${
                    color === c ? 'border-white scale-115 shadow-md' : 'border-transparent opacity-70'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleClearCanvas}
              className="px-2.5 py-1 rounded-full glass-pill text-[11px] text-white/75 hover:text-white flex items-center gap-1 cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Clear</span>
            </button>
          </div>
        )}

        {/* Guesser Options (or Result) */}
        {!doodleState.resolved && !timeExpired ? (
          (!isDrawer || !isMultiplayer) && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              {doodleState.prompt.options.map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    if (opt === doodleState.prompt.word) playChime(muted);
                    else playPop(muted, 320);
                    onGuess?.(opt);
                  }}
                  className="py-2 px-2.5 rounded-2xl glass-pill text-xs font-semibold text-white hover:border-[#38BDF8]/60 transition cursor-pointer"
                >
                  {opt}
                </button>
              ))}
            </div>
          )
        ) : (
          <div className="space-y-3 pt-1">
            <p className="font-display text-base font-bold text-[#FFD166]">
              {doodleState.won
                ? `Correct! "${doodleState.prompt.word}" — Both +2 Steps! 🎉`
                : `Time's up! It was "${doodleState.prompt.word}" 😄`}
            </p>
            <button
              type="button"
              onClick={onFinish}
              className="w-full py-3 rounded-full btn-primary-glow text-[#161129] font-display font-bold text-sm cursor-pointer"
            >
              Continue
            </button>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
}
