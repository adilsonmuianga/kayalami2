'use client';

import React from 'react';
import { Play, Pause } from 'lucide-react';
import { useAudioPlayer, type AudioTrack } from './audio-player-context';

interface AudioPlayButtonProps {
  track: AudioTrack;
  variant?: 'icon' | 'badge' | 'full';
  className?: string;
  label?: string;
}

export function AudioPlayButton({
  track,
  variant = 'badge',
  className = '',
  label,
}: AudioPlayButtonProps) {
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudioPlayer();

  const isCurrent = currentTrack?.id === track.id;
  const isCurrentlyPlaying = isCurrent && isPlaying;

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track);
    }
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleClick}
        className={`ka-play-btn-icon ${isCurrentlyPlaying ? 'is-playing' : ''} ${className}`}
        aria-label={isCurrentlyPlaying ? `Pausar ${track.title}` : `Ouvir prévia de ${track.title}`}
        title={isCurrentlyPlaying ? 'Pausar áudio' : 'Ouvir prévia'}
      >
        {isCurrentlyPlaying ? <Pause size={16} /> : <Play size={16} style={{ marginLeft: 2 }} />}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`button button-small ${isCurrentlyPlaying ? 'button-primary' : 'button-outline'} ka-play-btn ${className}`}
      style={{ display: 'inline-flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}
      aria-label={isCurrentlyPlaying ? `Pausar ${track.title}` : `Ouvir prévia de ${track.title}`}
    >
      {isCurrentlyPlaying ? (
        <>
          <Pause size={14} />
          <span>{label || 'Pausar áudio'}</span>
        </>
      ) : (
        <>
          <Play size={14} />
          <span>{label || 'Ouvir prévia'}</span>
        </>
      )}
    </button>
  );
}
