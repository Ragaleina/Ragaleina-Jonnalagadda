import { useState, useEffect, useRef, useCallback } from 'react';
import { Play, Pause, SkipForward, SkipBack, Volume2, RotateCcw, MonitorPlay, ChevronRight } from 'lucide-react';
import { useInterval } from './hooks/useInterval';

const TRACKS = [
  { id: 1, title: 'Neural Rhythms 1.0', artist: 'AI Synth', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3', color: 'text-cyan-400', bg: 'bg-cyan-400', bgMuted: 'bg-cyan-900/30', border: 'border-cyan-400', shadow: 'shadow-[0_0_15px_rgba(34,211,238,0.5)]' },
  { id: 2, title: 'Code Synthesis', artist: 'AI Synth', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3', color: 'text-fuchsia-400', bg: 'bg-fuchsia-400', bgMuted: 'bg-fuchsia-900/30', border: 'border-fuchsia-400', shadow: 'shadow-[0_0_15px_rgba(232,121,249,0.5)]' },
  { id: 3, title: 'Quantum Baseline', artist: 'AI Synth', url: 'https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3', color: 'text-emerald-400', bg: 'bg-emerald-400', bgMuted: 'bg-emerald-900/30', border: 'border-emerald-400', shadow: 'shadow-[0_0_15px_rgba(52,211,153,0.5)]' }
];

const GRID_SIZE = 20;
const INITIAL_SNAKE = [{ x: 10, y: 10 }, { x: 10, y: 11 }, { x: 10, y: 12 }];
const INITIAL_DIR = { x: 0, y: -1 };

export default function App() {
  const [snake, setSnake] = useState(INITIAL_SNAKE);
  const [dir, setDir] = useState(INITIAL_DIR);
  const [nextDir, setNextDir] = useState(INITIAL_DIR);
  const [food, setFood] = useState({ x: 5, y: 5 });
  const [gameOver, setGameOver] = useState(false);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);

  // Music State
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentTrackIndex, setCurrentTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(0.4);
  const [progress, setProgress] = useState(0);
  
  const currentTrack = TRACKS[currentTrackIndex];

  const generateFood = useCallback((currentSnake: {x: number, y: number}[]) => {
    let newFood;
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * GRID_SIZE),
        y: Math.floor(Math.random() * GRID_SIZE)
      };
      // eslint-disable-next-line
      if (!currentSnake.some(seg => seg.x === newFood.x && seg.y === newFood.y)) {
        break;
      }
    }
    return newFood;
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) {
        e.preventDefault();
      }

      if (!hasStarted && ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "w", "a", "s", "d"].includes(e.key)) {
        setHasStarted(true);
      }

      switch (e.key) {
        case 'ArrowUp':
        case 'w':
          if (dir.y === 0) setNextDir({ x: 0, y: -1 });
          break;
        case 'ArrowDown':
        case 's':
          if (dir.y === 0) setNextDir({ x: 0, y: 1 });
          break;
        case 'ArrowLeft':
        case 'a':
          if (dir.x === 0) setNextDir({ x: -1, y: 0 });
          break;
        case 'ArrowRight':
        case 'd':
          if (dir.x === 0) setNextDir({ x: 1, y: 0 });
          break;
        case ' ':
          setIsPaused(p => !p);
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [dir, hasStarted]);

  const tick = useCallback(() => {
    if (gameOver || isPaused || !hasStarted) return;
    
    setDir(nextDir);
    
    setSnake(prev => {
      const head = prev[0];
      const newHead = { x: head.x + nextDir.x, y: head.y + nextDir.y };

      // Wall collision
      if (
        newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE ||
        prev.some(seg => seg.x === newHead.x && seg.y === newHead.y)
      ) {
        setGameOver(true);
        if (score > highScore) setHighScore(score);
        return prev;
      }

      const newSnake = [newHead, ...prev];

      // Food collision
      if (newHead.x === food.x && newHead.y === food.y) {
        setScore(s => s + 10);
        setFood(generateFood(newSnake));
      } else {
        newSnake.pop();
      }
      return newSnake;
    });
  }, [gameOver, isPaused, hasStarted, nextDir, food, score, highScore, generateFood]);

  const speed = Math.max(60, 150 - (score * 0.5));
  useInterval(tick, speed);

  const resetGame = () => {
    setSnake(INITIAL_SNAKE);
    setDir(INITIAL_DIR);
    setNextDir(INITIAL_DIR);
    setScore(0);
    setGameOver(false);
    setHasStarted(false);
    setFood(generateFood(INITIAL_SNAKE));
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = volume;
      if (isPlaying) {
        audioRef.current.play().catch(e => console.error("Audio playback failed:", e));
      } else {
        audioRef.current.pause();
      }
    }
  }, [isPlaying, currentTrackIndex, volume]);

  const togglePlay = () => setIsPlaying(!isPlaying);
  const nextTrack = () => setCurrentTrackIndex((prev) => (prev + 1) % TRACKS.length);
  const prevTrack = () => setCurrentTrackIndex((prev) => (prev - 1 + TRACKS.length) % TRACKS.length);

  const onAudioTimeUpdate = () => {
    if (audioRef.current) {
      setProgress((audioRef.current.currentTime / (audioRef.current.duration || 1)) * 100);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050510] text-gray-200 font-mono overflow-hidden flex flex-col md:flex-row items-center justify-center p-4 md:p-8 gap-8">
      {/* Background Decor */}
      <div className="pointer-events-none fixed inset-0 z-0 flex items-center justify-center opacity-70">
        <div className="w-[50vw] h-[50vw] bg-cyan-900/10 blur-[120px] rounded-full mix-blend-screen" />
        <div className="w-[40vw] h-[40vw] bg-fuchsia-900/10 blur-[100px] rounded-full mix-blend-screen -ml-32 mt-32" />
      </div>
      
      {/* Scanline Overlay */}
      <div className="pointer-events-none fixed inset-0 z-50 bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.15)_50%),linear-gradient(90deg,rgba(255,0,0,0.03),rgba(0,255,0,0.01),rgba(0,0,255,0.03))] bg-[length:100%_4px,3px_100%] opacity-40 mix-blend-overlay" />

      {/* Main Game UI */}
      <div className="relative z-10 w-full max-w-lg flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between bg-black/60 p-4 border border-cyan-800 rounded-sm shadow-[0_0_15px_rgba(0,255,255,0.1)] backdrop-blur-md">
          <div className="flex flex-col">
            <h1 className="text-2xl font-bold text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.8)] flex items-center gap-2">
              <MonitorPlay className="w-6 h-6" />
              CYBERSNAKE
            </h1>
            <p className="text-[10px] text-cyan-700 uppercase tracking-widest mt-1">Terminal Auth: OK</p>
          </div>
          <div className="text-right">
            <div className="text-sm text-gray-400 drop-shadow-sm">SCORE <span className="text-white text-xl font-bold ml-2 drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]">{score}</span></div>
            <div className="text-xs text-gray-500 mt-1">HIGH  <span className="text-fuchsia-400 text-lg ml-2 drop-shadow-[0_0_5px_rgba(232,121,249,0.5)]">{highScore}</span></div>
          </div>
        </div>

        {/* Game Board */}
        <div className="relative w-full aspect-square bg-black/60 border-2 border-cyan-500/50 shadow-[0_0_30px_rgba(34,211,238,0.15)] rounded-sm overflow-hidden backdrop-blur-md">
          {/* Grid Background */}
          <div 
            className="absolute inset-0 opacity-10"
            style={{ 
              backgroundImage: 'linear-gradient(#0ff 1px, transparent 1px), linear-gradient(90deg, #0ff 1px, transparent 1px)', 
              backgroundSize: `${100/GRID_SIZE}% ${100/GRID_SIZE}%` 
            }}
          />

          {hasStarted && (
            <>
              {/* Food */}
              <div
                className="absolute bg-fuchsia-500 shadow-[0_0_12px_rgba(232,121,249,1)] rounded-full animate-pulse z-10"
                style={{
                  width: `${100 / GRID_SIZE}%`, height: `${100 / GRID_SIZE}%`,
                  left: `${(food.x / GRID_SIZE) * 100}%`, top: `${(food.y / GRID_SIZE) * 100}%`,
                  transform: 'scale(0.8)'
                }}
              />

              {/* Snake */}
              {snake.map((segment, index) => {
                const isHead = index === 0;
                return (
                  <div
                    key={index}
                    className={`absolute ${isHead ? 'bg-cyan-300 z-20' : 'bg-cyan-500 z-10'} rounded-none`}
                    style={{
                      width: `${100 / GRID_SIZE}%`, height: `${100 / GRID_SIZE}%`,
                      left: `${(segment.x / GRID_SIZE) * 100}%`, top: `${(segment.y / GRID_SIZE) * 100}%`,
                      border: '1px solid rgba(0,0,0,0.5)',
                      boxShadow: isHead ? '0 0 15px rgba(103,232,249,0.8)' : '0 0 5px rgba(6,182,212,0.5)',
                      transform: 'scale(0.95)'
                    }}
                  />
                );
              })}
            </>
          )}

          {/* Overlays */}
          {!hasStarted && !gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-30">
              <span className="text-cyan-400 text-xl font-bold drop-shadow-[0_0_8px_rgba(34,211,238,0.8)] mb-4 animate-pulse">PRESS ANY ARROW</span>
              <span className="text-cyan-600/80 text-sm tracking-widest">W A S D  /  SPACE TO PAUSE</span>
            </div>
          )}

          {gameOver && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-md z-30 border-[4px] border-fuchsia-500 shadow-[inset_0_0_80px_rgba(232,121,249,0.4)]">
              <span className="text-fuchsia-500 text-4xl font-bold drop-shadow-[0_0_15px_rgba(232,121,249,1)] mb-2 tracking-wider">SYSTEM_FAIL</span>
              <span className="text-white text-lg mb-8 tracking-widest">SCORE_ {score}</span>
              <button 
                onClick={resetGame}
                className="flex items-center gap-3 px-8 py-3 bg-fuchsia-900/30 border border-fuchsia-500 text-fuchsia-400 hover:bg-fuchsia-500 hover:text-white hover:shadow-[0_0_20px_rgba(232,121,249,0.8)] transition-all uppercase tracking-widest outline-none focus:ring-2 focus:ring-fuchsia-400 focus:ring-offset-2 focus:ring-offset-black"
              >
                <RotateCcw className="w-5 h-5" /> REBOOT
              </button>
            </div>
          )}

          {isPaused && !gameOver && hasStarted && (
            <div className="absolute inset-0 flex items-center justify-center bg-black/50 backdrop-blur-sm z-30">
              <span className="text-yellow-400 text-2xl font-bold drop-shadow-[0_0_8px_rgba(250,204,21,0.8)] tracking-[0.3em]">PAUSED</span>
            </div>
          )}
        </div>
      </div>

      {/* Side Bar (Music Player) */}
      <div className="relative z-10 w-full max-w-sm flex flex-col gap-6">
        
        {/* Music Player Container */}
        <div className={`flex flex-col bg-black/70 p-6 border-b-4 ${currentTrack.border} ${currentTrack.shadow} rounded-sm backdrop-blur-md transition-all duration-500`}>
          <div className="flex items-center justify-between mb-8">
            <span className={`text-xs uppercase tracking-[0.2em] font-bold ${currentTrack.color}`}>Audio Subsystem</span>
            {isPlaying ? (
              <div className="flex gap-1 h-3 items-end">
                {[1.2, 0.8, 1.5, 0.9].map((dur, i) => (
                  <div 
                    key={i} 
                    className={`w-1.5 shrink-0 ${currentTrack.bg} animate-equalizer`} 
                    style={{ animationDuration: `${dur}s` }} 
                  />
                ))}
              </div>
            ) : (
              <div className="flex gap-1 h-3 items-end">
                {[1,2,3,4].map(i => <div key={i} className="w-1.5 h-1.5 bg-gray-700" />)}
              </div>
            )}
          </div>

          {/* Track Info */}
          <div className="mb-8 flex items-start gap-4">
            {/* Pseudo-CD visual */}
            <div className={`w-16 h-16 shrink-0 border border-gray-700 bg-black flex items-center justify-center shadow-inner overflow-hidden relative`}>
               <div className={`absolute inset-2 border ${currentTrack.border} rounded-full opacity-50 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '4s', animationTimingFunction: 'linear' }}></div>
               <div className={`w-3 h-3 rounded-full ${currentTrack.bg} ${isPlaying ? 'animate-pulse' : ''} shadow-[0_0_8px_currentColor]`}></div>
            </div>
            <div className="flex flex-col flex-1 min-w-0">
              <span className={`text-lg font-bold truncate drop-shadow-md tracking-wider ${currentTrack.color}`}>{currentTrack.title}</span>
              <span className="text-sm text-gray-400 mt-1 uppercase tracking-widest">{currentTrack.artist}</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full h-1 bg-gray-800 mb-8 overflow-hidden rounded-none relative">
            <div 
              className={`absolute top-0 left-0 bottom-0 ${currentTrack.bg} transition-all duration-100 linear`} 
              style={{ width: `${progress}%`, boxShadow: `0 0 10px var(--tw-color-opacity, 1)` }} 
            />
          </div>

          {/* Controls */}
          <div className="flex items-center justify-center gap-8 mb-6">
            <button onClick={prevTrack} className="p-2 text-gray-500 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 rounded-sm">
              <SkipBack className="w-6 h-6" />
            </button>
            <button 
              onClick={togglePlay} 
              className={`p-4 rounded-full border-2 ${currentTrack.border} ${currentTrack.color} hover:bg-white/10 transition-colors shadow-[0_0_15px_currentColor] focus:outline-none focus:ring-2 focus:ring-white`}
            >
              {isPlaying ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-1" />}
            </button>
            <button onClick={nextTrack} className="p-2 text-gray-500 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-cyan-500 rounded-sm">
              <SkipForward className="w-6 h-6" />
            </button>
          </div>

          {/* Volume */}
          <div className="flex items-center gap-3 bg-black/40 p-2 rounded-sm border border-gray-800">
            <Volume2 className={`w-4 h-4 ${currentTrack.color}`} />
            <input 
              type="range" 
              min="0" 
              max="1" 
              step="0.01" 
              value={volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              className="w-full h-1 bg-gray-800 appearance-none cursor-pointer"
            />
          </div>
        </div>

        {/* Playlist */}
        <div className="flex flex-col gap-2">
          {TRACKS.map((track, i) => (
            <button
              key={track.id}
              onClick={() => { setCurrentTrackIndex(i); setIsPlaying(true); }}
              className={`flex items-center justify-between p-4 transition-all backdrop-blur-sm border-l-4 group focus:outline-none ${
                i === currentTrackIndex 
                  ? `${track.border} ${track.bgMuted} text-white ${track.shadow}` 
                  : 'border-gray-800 bg-black/40 text-gray-500 hover:text-gray-300 hover:bg-black/60 hover:border-gray-600'
              }`}
            >
              <div className="flex items-center gap-3">
                <ChevronRight className={`w-4 h-4 ${i === currentTrackIndex ? track.color : 'opacity-0 group-hover:opacity-100'} transition-opacity`} />
                <span className="text-sm tracking-wide uppercase font-bold">{track.title}</span>
              </div>
              {i === currentTrackIndex && isPlaying && (
                <span className={`text-[10px] uppercase font-bold tracking-[0.2em] ${track.color} animate-pulse`}>Play</span>
              )}
            </button>
          ))}
        </div>
      </div>
      
      {/* Hidden Audio Element */}
      <audio 
        ref={audioRef} 
        src={currentTrack.url}
        onTimeUpdate={onAudioTimeUpdate}
        onEnded={nextTrack}
        crossOrigin="anonymous"
      />
    </div>
  );
}
