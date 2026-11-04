'use client';

import React from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  X,
  Music,
} from 'lucide-react';
import { useAudioPlayer } from './audio-player-context';
import './audio-player.css';

function formatSeconds(sec: number): string {
  if (isNaN(sec) || !isFinite(sec)) return '0:00';
  const minutes = Math.floor(sec / 60);
  const seconds = Math.floor(sec % 60);
  return `${minutes}:${seconds < 10 ? '0' : ''}${seconds}`;
}

export function AudioPlayerBar() {
  const {
    currentTrack,
    isPlaying,
    currentTime,
    duration,
    volume,
    isMuted,
    isVisible,
    togglePlay,
    seek,
    setVolume,
    toggleMute,
    closePlayer,
  } = useAudioPlayer();

  if (!isVisible || !currentTrack) return null;

  const progressPercent = duration > 0 ? (currentTime / duration) * 100 : 0;

  const handleSeekChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    seek(val);
  };

  const handleSkip = (seconds: number) => {
    seek(currentTime + seconds);
  };

  return (
    <aside
      className="ka-audio-bar"
      aria-label="Reprodutor de áudio KAYALAMI"
      role="region"
    >
      <div className="ka-audio-container">
        {/* Track Info */}
        <div className="ka-audio-track">
          <div className="ka-audio-artwork">
            {currentTrack.artworkUrl ? (
              <img
                src={currentTrack.artworkUrl}
                alt={currentTrack.title}
                width={48}
                height={48}
              />
            ) : (
              <div className="ka-audio-artwork-placeholder">
                <Music size={20} />
              </div>
            )}
            {isPlaying && (
              <div className="ka-audio-equalizer" aria-hidden="true">
                <span className="ka-eq-bar" />
                <span className="ka-eq-bar" />
                <span className="ka-eq-bar" />
              </div>
            )}
          </div>
          <div className="ka-audio-meta">
            <span className="ka-audio-title" title={currentTrack.title}>
              {currentTrack.title}
            </span>
            <span className="ka-audio-artist" title={currentTrack.artist}>
              {currentTrack.artist}
            </span>
          </div>
        </div>

        {/* Center Controls & Timeline */}
        <div className="ka-audio-center">
          <div className="ka-audio-controls">
            <button
              type="button"
              className="ka-audio-ctrl-btn"
              onClick={() => handleSkip(-10)}
              aria-label="Recuar 10 segundos"
              title="Recuar 10s"
            >
              <RotateCcw size={17} />
            </button>

            <button
              type="button"
              className="ka-audio-play-btn"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pausar áudio' : 'Reproduzir áudio'}
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} className="ka-audio-play-icon" />}
            </button>

            <button
              type="button"
              className="ka-audio-ctrl-btn"
              onClick={() => handleSkip(10)}
              aria-label="Avançar 10 segundos"
              title="Avançar 10s"
            >
              <RotateCw size={17} />
            </button>
          </div>

          <div className="ka-audio-timeline">
            <span className="ka-audio-time">{formatSeconds(currentTime)}</span>
            <div className="ka-audio-progress-wrap">
              <input
                type="range"
                className="ka-audio-slider"
                min={0}
                max={duration || 100}
                step={0.1}
                value={currentTime}
                onChange={handleSeekChange}
                aria-label="Posição do áudio"
                style={{
                  background: `linear-gradient(to right, #008751 ${progressPercent}%, rgba(255,255,255,0.2) ${progressPercent}%)`,
                }}
              />
            </div>
            <span className="ka-audio-time">{formatSeconds(duration)}</span>
          </div>
        </div>

        {/* Right Tools (Volume & Close) */}
        <div className="ka-audio-right">
          <div className="ka-audio-volume">
            <button
              type="button"
              className="ka-audio-ctrl-btn"
              onClick={toggleMute}
              aria-label={isMuted ? 'Activar som' : 'Silenciar'}
            >
              {isMuted || volume === 0 ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
            <input
              type="range"
              className="ka-audio-vol-slider"
              min={0}
              max={1}
              step={0.05}
              value={isMuted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
            />
          </div>

          <button
            type="button"
            className="ka-audio-close-btn"
            onClick={closePlayer}
            aria-label="Fechar reprodutor"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
