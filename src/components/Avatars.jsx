import React from 'react';

export const AVATARS = [
  { id: 'bear', label: 'Bear', src: './assets/avatar-bear.jpg', ring: 'ring-[#FF6B8B]' },
  { id: 'bunny', label: 'Bunny', src: './assets/avatar-bunny.jpg', ring: 'ring-[#FF9EBB]' },
  { id: 'fox', label: 'Fox', src: './assets/avatar-fox.jpg', ring: 'ring-[#FF9F68]' },
  { id: 'cat', label: 'Cat', src: './assets/avatar-cat.jpg', ring: 'ring-[#FFD166]' },
];

export function HeartDiceLogo({ className = 'w-24 h-24' }) {
  return (
    <div className={`relative flex items-center justify-center ${className}`}>
      <div className="absolute inset-2 rounded-full bg-[#FF6B8B]/30 blur-xl pointer-events-none" />
      <img
        src="./assets/heart-dice-logo.jpg"
        alt="Date Night Board Logo"
        className="relative w-full h-full object-contain rounded-full select-none pointer-events-none"
        style={{
          WebkitMaskImage: 'radial-gradient(circle, black 55%, transparent 82%)',
          maskImage: 'radial-gradient(circle, black 55%, transparent 82%)',
        }}
      />
    </div>
  );
}

export function AnimalAvatar({ id, avatarUrl, size = 'md' }) {
  const avatar = AVATARS.find((a) => a.id === id) || AVATARS[0];
  const sizeClass =
    size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-9 h-9' : 'w-full h-full';

  return (
    <img
      src={avatarUrl || avatar.src}
      alt={avatar.label}
      className={`${sizeClass} rounded-full object-cover ${
        avatarUrl ? '' : 'scale-115'
      } select-none pointer-events-none`}
    />
  );
}
