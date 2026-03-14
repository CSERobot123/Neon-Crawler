/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  Skull, 
  Coins, 
  ChevronRight, 
  RotateCcw, 
  Trophy,
  Move,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Volume2,
  VolumeX,
  Play,
  Lock
} from 'lucide-react';

// --- Audio Engine ---

class SoundEngine {
  ctx: AudioContext | null = null;
  enabled: boolean = true;
  humGain: GainNode | null = null;
  isHumming: boolean = false;

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.humGain = this.ctx.createGain();
      this.humGain.connect(this.ctx.destination);
      this.humGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
  }

  startHumming() {
    if (!this.ctx || !this.humGain || this.isHumming) return;
    this.isHumming = true;
    
    const now = this.ctx.currentTime;
    
    // Create a low base hum with multiple oscillators for a rich "neon" feel
    const createOsc = (freq: number, type: OscillatorType, volume: number) => {
      if (!this.ctx || !this.humGain) return;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      
      // Add some slight frequency modulation for a "living" hum
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.setValueAtTime(0.5, now);
      lfoGain.gain.setValueAtTime(2, now);
      lfo.connect(lfoGain);
      lfoGain.connect(osc.frequency);
      lfo.start();

      g.gain.setValueAtTime(volume, now);
      osc.connect(g);
      g.connect(this.humGain);
      osc.start();
    };

    createOsc(55, 'sine', 0.5);   // A1
    createOsc(110, 'sine', 0.3);  // A2
    createOsc(165, 'triangle', 0.2); // E3 (fifth)

    // Add a rhythmic pulse to the hum
    const pulse = this.ctx.createOscillator();
    const pulseGain = this.ctx.createGain();
    pulse.frequency.setValueAtTime(2, now); // 2Hz pulse
    pulseGain.gain.setValueAtTime(0.1, now);
    pulse.connect(pulseGain);
    pulseGain.connect(this.humGain.gain);
    pulse.start();

    this.updateVolume();
  }

  updateVolume() {
    if (!this.ctx || !this.humGain) return;
    const targetVolume = this.enabled ? 0.25 : 0; // Increased from 0.08
    this.humGain.gain.setTargetAtTime(targetVolume, this.ctx.currentTime, 0.5);
  }

  play(type: 'move' | 'gold' | 'orb' | 'enemy' | 'stairs' | 'gameover' | 'lowenergy' | 'levelstart') {
    if (!this.enabled || !this.ctx) return;
    if (this.ctx.state === 'suspended') this.ctx.resume();

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    const now = this.ctx.currentTime;

    switch (type) {
      case 'move':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(150, now);
        osc.frequency.exponentialRampToValueAtTime(50, now + 0.1);
        gain.gain.setValueAtTime(0.3, now); // Increased from 0.1
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'gold':
        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(1760, now + 0.1);
        gain.gain.setValueAtTime(0.2, now); // Increased from 0.05
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      case 'orb':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.3);
        gain.gain.setValueAtTime(0.4, now); // Increased from 0.1
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.3);
        break;
      case 'enemy':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(100, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.2);
        gain.gain.setValueAtTime(0.4, now); // Increased from 0.1
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
      case 'stairs':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.linearRampToValueAtTime(1200, now + 0.8);
        gain.gain.setValueAtTime(0.4, now); // Increased from 0.1
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.8);
        osc.start(now);
        osc.stop(now + 0.8);
        break;
      case 'gameover':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(60, now);
        osc.frequency.linearRampToValueAtTime(20, now + 1.5);
        gain.gain.setValueAtTime(0.6, now); // Increased from 0.2
        gain.gain.linearRampToValueAtTime(0, now + 1.5);
        osc.start(now);
        osc.stop(now + 1.5);
        break;
      case 'lowenergy':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(60, now);
        osc.frequency.exponentialRampToValueAtTime(40, now + 0.1);
        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
        break;
      case 'levelstart':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(220, now);
        osc.frequency.exponentialRampToValueAtTime(440, now + 0.2);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
        break;
    }
  }
}

const soundEngine = new SoundEngine();

// --- Types ---
// ... (rest of the code remains the same, but I'll update the component)

type TileType = 'empty' | 'enemy' | 'orb' | 'gold' | 'stairs';

interface Tile {
  type: TileType;
  id: string;
}

interface Position {
  x: number;
  y: number;
}

interface GameStats {
  highScore: number;
  totalPoints: number;
  maxLevel: number;
  totalGold: number;
  totalEnemiesHit: number;
  totalSteps: number;
  gamesPlayed: number;
}

const DEFAULT_STATS: GameStats = {
  highScore: 0,
  totalPoints: 0,
  maxLevel: 1,
  totalGold: 0,
  totalEnemiesHit: 0,
  totalSteps: 0,
  gamesPlayed: 0,
};

// --- Constants ---

const BASE_GRID_SIZE = 6;
const INITIAL_STEPS_BASE = 15;
const ORB_BONUS = 5;
const ENEMY_PENALTY = 2;
const GOLD_VALUE = 10;
const MAX_LEVEL = 40;

// --- Utilities ---

const getRandomInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const getGridSize = (level: number) => Math.min(12, 5 + Math.floor(level / 4));

const generateLevel = (level: number): Tile[][] => {
  const gridSize = getGridSize(level);
  const grid: Tile[][] = [];
  for (let y = 0; y < gridSize; y++) {
    grid[y] = [];
    for (let x = 0; x < gridSize; x++) {
      grid[y][x] = { type: 'empty', id: `${x}-${y}-${Date.now()}-${Math.random()}` };
    }
  }

  // Place Stairs (far from 0,0)
  let stairsX, stairsY;
  do {
    stairsX = getRandomInt(0, gridSize - 1);
    stairsY = getRandomInt(0, gridSize - 1);
  } while (stairsX + stairsY < Math.floor(gridSize * 1.2)); // Ensure it's not too close to start
  grid[stairsY][stairsX].type = 'stairs';

  // Fill with items/enemies
  // Difficulty scales with level
  const enemyChance = Math.min(0.60, 0.10 + (level * 0.015));
  const orbChance = Math.max(0.03, 0.18 - (level * 0.005));
  const goldChance = Math.max(0.04, 0.20 - (level * 0.005));

  for (let y = 0; y < gridSize; y++) {
    for (let x = 0; x < gridSize; x++) {
      if ((x === 0 && y === 0) || grid[y][x].type === 'stairs') continue;

      const rand = Math.random();
      if (rand < enemyChance) grid[y][x].type = 'enemy';
      else if (rand < enemyChance + orbChance) grid[y][x].type = 'orb';
      else if (rand < enemyChance + orbChance + goldChance) grid[y][x].type = 'gold';
    }
  }

  return grid;
};

// --- Components ---

export default function App() {
  const [grid, setGrid] = useState<Tile[][]>([]);
  const [playerPos, setPlayerPos] = useState<Position>({ x: 0, y: 0 });
  const [steps, setSteps] = useState(INITIAL_STEPS_BASE);
  const [score, setScore] = useState(0);
  const [level, setLevel] = useState(1);
  const [revealed, setRevealed] = useState<boolean[][]>([]);
  const [gameOver, setGameOver] = useState(false);
  const [victory, setVictory] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [isMuted, setIsMuted] = useState(false);
  const [stats, setStats] = useState<GameStats>(() => {
    const saved = localStorage.getItem('neon_crawler_stats');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_STATS, ...parsed };
      } catch (e) {
        return DEFAULT_STATS;
      }
    }
    return DEFAULT_STATS;
  });

  // Session performance metrics
  const [sessionStats, setSessionStats] = useState({
    goldCollected: 0,
    enemiesHit: 0,
    stepsTaken: 0
  });

  useEffect(() => {
    localStorage.setItem('neon_crawler_stats', JSON.stringify(stats));
  }, [stats]);

  const currentGridSize = getGridSize(level);

  // Initialize sound engine on first user interaction
  const handleFirstInteraction = useCallback(() => {
    soundEngine.init();
    soundEngine.startHumming();
    window.removeEventListener('keydown', handleFirstInteraction);
    window.removeEventListener('mousedown', handleFirstInteraction);
    window.removeEventListener('touchstart', handleFirstInteraction);
  }, []);

  useEffect(() => {
    window.addEventListener('keydown', handleFirstInteraction);
    window.addEventListener('mousedown', handleFirstInteraction);
    window.addEventListener('touchstart', handleFirstInteraction);
    return () => {
      window.removeEventListener('keydown', handleFirstInteraction);
      window.removeEventListener('mousedown', handleFirstInteraction);
      window.removeEventListener('touchstart', handleFirstInteraction);
    };
  }, [handleFirstInteraction]);

  useEffect(() => {
    soundEngine.enabled = !isMuted;
    soundEngine.updateVolume();
  }, [isMuted]);

  const revealAdjacent = (px: number, py: number, currentRevealed: boolean[][]) => {
    const gridSize = currentRevealed.length;
    const directions = [
      { dx: 0, dy: 1 }, { dx: 0, dy: -1 },
      { dx: 1, dy: 0 }, { dx: -1, dy: 0 },
      { dx: 1, dy: 1 }, { dx: 1, dy: -1 },
      { dx: -1, dy: 1 }, { dx: -1, dy: -1 }
    ];
    directions.forEach(({ dx, dy }) => {
      const nx = px + dx;
      const ny = py + dy;
      if (nx >= 0 && nx < gridSize && ny >= 0 && ny < gridSize) {
        currentRevealed[ny][nx] = true;
      }
    });
  };

  // Initialize game
  const initGame = useCallback((startLevel: number = 1) => {
    const newGrid = generateLevel(startLevel);
    const gridSize = getGridSize(startLevel);
    setGrid(newGrid);
    setPlayerPos({ x: 0, y: 0 });
    setSteps(INITIAL_STEPS_BASE + Math.floor(startLevel / 2));
    setScore(0);
    setLevel(startLevel);
    setGameOver(false);
    setVictory(false);
    setGameStarted(true);
    setSessionStats({ goldCollected: 0, enemiesHit: 0, stepsTaken: 0 });
    
    const initialRevealed = Array(gridSize).fill(null).map(() => Array(gridSize).fill(false));
    initialRevealed[0][0] = true;
    // Reveal adjacent to start
    revealAdjacent(0, 0, initialRevealed);
    setRevealed(initialRevealed);
    soundEngine.play('levelstart');

    setStats(prev => ({ ...prev, gamesPlayed: prev.gamesPlayed + 1 }));
  }, []);

  const resetToMenu = () => {
    setGameStarted(false);
    setGameOver(false);
    setVictory(false);
  };

  useEffect(() => {
    // Don't auto-start game anymore
  }, [initGame]);

  const movePlayer = useCallback((dx: number, dy: number) => {
    if (gameOver || victory || successMessage) return;

    const newX = playerPos.x + dx;
    const newY = playerPos.y + dy;

    if (newX < 0 || newX >= currentGridSize || newY < 0 || newY >= currentGridSize) return;

    const targetTile = grid[newY][newX];
    let stepCost = 1;
    let bonusSteps = 0;
    let bonusScore = 0;
    let nextLevel = false;

    if (targetTile.type === 'enemy') {
      stepCost = ENEMY_PENALTY;
      setShake(prev => prev + 1);
      setFlash('red');
      soundEngine.play('enemy');
      setSessionStats(s => ({ ...s, enemiesHit: s.enemiesHit + 1 }));
    } else if (targetTile.type === 'orb') {
      bonusSteps = ORB_BONUS;
      setFlash('cyan');
      soundEngine.play('orb');
    } else if (targetTile.type === 'gold') {
      bonusScore = GOLD_VALUE;
      setFlash('yellow');
      soundEngine.play('gold');
      setSessionStats(s => ({ ...s, goldCollected: s.goldCollected + 1 }));
    } else if (targetTile.type === 'stairs') {
      nextLevel = true;
      soundEngine.play('stairs');
    } else {
      soundEngine.play('move');
    }

    const newSteps = steps - stepCost + bonusSteps;
    
    if (nextLevel) {
      const completedLvl = level;
      setSuccessMessage(`Congratulations! Floor ${completedLvl} Successfully Completed!`);
      
      // Unlock next level immediately
      setStats(prev => ({
        ...prev,
        maxLevel: Math.max(prev.maxLevel, completedLvl + 1)
      }));

      setTimeout(() => {
        setSuccessMessage(null);
        if (level === MAX_LEVEL) {
          setVictory(true);
          const finalScore = score + bonusScore + (newSteps * 10);
          setScore(finalScore);
          setStats(prev => ({
            ...prev,
            highScore: Math.max(prev.highScore, finalScore),
            totalPoints: prev.totalPoints + finalScore,
            maxLevel: Math.max(prev.maxLevel, level),
            totalGold: prev.totalGold + sessionStats.goldCollected,
            totalEnemiesHit: prev.totalEnemiesHit + sessionStats.enemiesHit,
            totalSteps: prev.totalSteps + sessionStats.stepsTaken
          }));
          return;
        }

        const nextLvl = level + 1;
        const nextGridSize = getGridSize(nextLvl);
        setLevel(nextLvl);
        // Give more steps for larger grids
        setSteps(INITIAL_STEPS_BASE + Math.floor(nextLvl / 2));
        const newGrid = generateLevel(nextLvl);
        setGrid(newGrid);
        setPlayerPos({ x: 0, y: 0 });
        const initialRevealed = Array(nextGridSize).fill(null).map(() => Array(nextGridSize).fill(false));
        initialRevealed[0][0] = true;
        revealAdjacent(0, 0, initialRevealed);
        setRevealed(initialRevealed);
        soundEngine.play('levelstart');
      }, 2000);
      return;
    }

    if (newSteps <= 3 && newSteps > 0) {
      soundEngine.play('lowenergy');
    }

    if (newSteps <= 0) {
      setSteps(0);
      setGameOver(true);
      setShake(prev => prev + 5);
      soundEngine.play('gameover');
      
      // Update global stats
      setStats(prev => ({
        ...prev,
        highScore: Math.max(prev.highScore, score),
        totalPoints: prev.totalPoints + score,
        maxLevel: Math.max(prev.maxLevel, level),
        totalGold: prev.totalGold + sessionStats.goldCollected,
        totalEnemiesHit: prev.totalEnemiesHit + sessionStats.enemiesHit,
        totalSteps: prev.totalSteps + sessionStats.stepsTaken
      }));
      return;
    }

    setSteps(newSteps);
    setScore(prev => prev + bonusScore);
    setPlayerPos({ x: newX, y: newY });
    setSessionStats(s => ({ ...s, stepsTaken: s.stepsTaken + 1 }));

    // Update revealed
    const newRevealed = [...revealed.map(row => [...row])];
    newRevealed[newY][newX] = true;
    revealAdjacent(newX, newY, newRevealed);
    setRevealed(newRevealed);

    // Clear tile if it was an item
    if (targetTile.type === 'orb' || targetTile.type === 'gold' || targetTile.type === 'enemy') {
      const newGrid = [...grid.map(row => [...row])];
      newGrid[newY][newX] = { ...newGrid[newY][newX], type: 'empty' };
      setGrid(newGrid);
    }

    // Reset flash
    setTimeout(() => setFlash(null), 200);
  }, [gameOver, victory, successMessage, playerPos, currentGridSize, grid, steps, level, revealed]);

  // Keyboard support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!gameStarted || gameOver || victory || successMessage) return;
      switch (e.key) {
        case 'ArrowUp': movePlayer(0, -1); break;
        case 'ArrowDown': movePlayer(0, 1); break;
        case 'ArrowLeft': movePlayer(-1, 0); break;
        case 'ArrowRight': movePlayer(1, 0); break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameStarted, gameOver, victory, successMessage, movePlayer]);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center justify-center p-4 font-sans overflow-hidden">
      {/* Background Flash Effect */}
      <AnimatePresence>
        {flash && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.15 }}
            exit={{ opacity: 0 }}
            className={`fixed inset-0 pointer-events-none z-0 ${
              flash === 'red' ? 'bg-red-500' : 
              flash === 'cyan' ? 'bg-cyan-500' : 
              flash === 'yellow' ? 'bg-yellow-500' : ''
            }`}
          />
        )}
      </AnimatePresence>

      {/* Success Message Overlay */}
      <AnimatePresence>
        {successMessage && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none"
          >
            <div className="bg-emerald-500 text-black px-8 py-4 rounded-2xl font-black uppercase tracking-[0.2em] shadow-[0_0_50px_rgba(16,185,129,0.5)] border-4 border-white/20">
              {successMessage}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!gameStarted ? (
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-md text-center z-10"
        >
          <div className="mb-12">
            <motion.div
              animate={{ scale: [1, 1.05, 1] }}
              transition={{ duration: 4, repeat: Infinity }}
              className="inline-block mb-4"
            >
              <h1 className="text-6xl font-black tracking-tighter text-white uppercase italic leading-none">
                Neon <br />
                <span className="text-emerald-500">Crawler</span>
              </h1>
            </motion.div>
            <p className="text-zinc-500 font-mono text-xs uppercase tracking-[0.4em]">Survival Roguelike</p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-8 gap-y-6 mb-12">
            <div className="text-center">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-600 mb-1">High Score</div>
              <div className="text-xl font-black text-emerald-400">{stats.highScore}</div>
            </div>
            <div className="hidden sm:block w-px h-8 bg-zinc-800" />
            <div className="text-center">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-600 mb-1">Total Points</div>
              <div className="text-xl font-black text-emerald-400">{(stats.totalPoints || 0).toLocaleString()}</div>
            </div>
            <div className="hidden sm:block w-px h-8 bg-zinc-800" />
            <div className="text-center">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-600 mb-1">Max Floor</div>
              <div className="text-xl font-black text-emerald-400">{stats.maxLevel}</div>
            </div>
            <div className="hidden sm:block w-px h-8 bg-zinc-800" />
            <div className="text-center">
              <div className="text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-600 mb-1">Total Gold</div>
              <div className="text-xl font-black text-emerald-400">{stats.totalGold}</div>
            </div>
          </div>

          <div className="space-y-8 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
            {[
              { title: 'Easy', range: [1, 10], color: 'text-emerald-400', bg: 'hover:border-emerald-500' },
              { title: 'Medium', range: [11, 20], color: 'text-yellow-400', bg: 'hover:border-yellow-500' },
              { title: 'Hard', range: [21, 30], color: 'text-orange-400', bg: 'hover:border-orange-500' },
              { title: 'Nightmare', range: [31, 40], color: 'text-red-400', bg: 'hover:border-red-500' }
            ].map((category) => (
              <div key={category.title} className="space-y-3">
                <h3 className={`text-xs font-mono uppercase tracking-widest text-left ${category.color}`}>
                  {category.title} Floors
                </h3>
                <div className="grid grid-cols-4 gap-2">
                  {Array.from({ length: category.range[1] - category.range[0] + 1 }, (_, i) => category.range[0] + i).map((lvl) => {
                    const isLocked = lvl > stats.maxLevel;
                    return (
                      <button
                        key={lvl}
                        disabled={isLocked}
                        onClick={() => initGame(lvl)}
                        className={`group relative bg-zinc-900/50 border border-zinc-800/50 p-3 rounded-xl ${isLocked ? 'opacity-40 grayscale cursor-not-allowed' : category.bg} transition-all overflow-hidden`}
                      >
                        <div className="relative z-10">
                          <div className="text-[10px] font-mono text-zinc-600 mb-0.5">F</div>
                          <div className={`text-lg font-black ${isLocked ? 'text-zinc-600' : 'text-white'}`}>
                            {lvl.toString().padStart(2, '0')}
                          </div>
                          {isLocked && (
                            <div className="absolute inset-0 flex items-center justify-center bg-zinc-950/20 backdrop-blur-[1px] rounded-lg">
                              <Lock className="w-3.5 h-3.5 text-zinc-500" />
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
            
            <button
              onClick={() => initGame(1)}
              className="w-full mt-4 bg-white text-black py-4 rounded-2xl font-black uppercase tracking-widest text-sm hover:bg-emerald-400 transition-colors flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Quick Start
            </button>
          </div>

          <div className="mt-12 pt-8 border-t border-zinc-900/50 grid grid-cols-2 gap-4">
            <div className="text-left">
              <div className="text-[8px] font-mono uppercase tracking-widest text-zinc-600 mb-1">Total Enemies Hit</div>
              <div className="text-sm font-bold text-zinc-400">{stats.totalEnemiesHit}</div>
            </div>
            <div className="text-left">
              <div className="text-[8px] font-mono uppercase tracking-widest text-zinc-600 mb-1">Total Steps Taken</div>
              <div className="text-sm font-bold text-zinc-400">{stats.totalSteps.toLocaleString()}</div>
            </div>
          </div>

          <div className="mt-8 opacity-30 flex items-center justify-center gap-4">
             <div className="flex items-center gap-1"><Skull className="w-3 h-3" /><span className="text-[8px] font-mono">DANGER</span></div>
             <div className="flex items-center gap-1"><Zap className="w-3 h-3" /><span className="text-[8px] font-mono">ENERGY</span></div>
             <div className="flex items-center gap-1"><Coins className="w-3 h-3" /><span className="text-[8px] font-mono">LOOT</span></div>
          </div>
        </motion.div>
      ) : (
        <>
          {/* Progress Bar */}
          <div className="w-full max-w-md h-1 bg-zinc-900 rounded-full overflow-hidden mb-4">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: `${(level / MAX_LEVEL) * 100}%` }}
              className="h-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
            />
          </div>

          {/* Header / Stats */}
      <div className="w-full max-w-md mb-8 flex justify-between items-end">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <h1 className="text-3xl font-black tracking-tighter text-white uppercase italic">
              Neon <span className="text-emerald-500">Crawler</span>
            </h1>
            <button 
              onClick={() => setIsMuted(!isMuted)}
              className="p-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-colors"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <button 
              onClick={resetToMenu}
              className="p-1.5 bg-zinc-900 border border-zinc-800 rounded-lg text-zinc-500 hover:text-white transition-colors flex items-center gap-1 group"
              title="Back to Menu"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
              <span className="text-[10px] font-mono uppercase tracking-tighter hidden sm:inline">Menu</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-[10px] font-mono uppercase tracking-widest">
            <span className="text-zinc-400">Floor {level.toString().padStart(2, '0')}</span>
            <span className="text-zinc-400">Score {score.toString().padStart(4, '0')}</span>
            <span className="text-emerald-500/60">Best {stats.highScore}</span>
            <span className="text-yellow-500/60 flex items-center gap-1">
              <Coins className="w-3 h-3" /> {stats.totalGold + sessionStats.goldCollected}
            </span>
          </div>
        </div>
        
        <div className="flex flex-col items-end">
          <div className="flex items-center gap-2 mb-1 relative">
            <Zap className={`w-5 h-5 ${steps <= 3 ? 'text-red-500 animate-pulse' : 'text-emerald-400'}`} />
            <span className={`text-4xl font-black italic ${steps <= 3 ? 'text-red-500' : 'text-emerald-400'}`}>
              {steps}
            </span>
            {steps === 0 && (
              <span className="absolute -bottom-4 right-0 text-[8px] font-mono text-red-500 animate-pulse">GAME OVER</span>
            )}
          </div>
          <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">Energy Remaining</span>
        </div>
      </div>

      {/* Game Grid */}
      <motion.div 
        animate={{ x: shake ? [0, -10, 10, -10, 10, 0] : 0 }}
        transition={{ duration: 0.2 }}
        className="relative bg-zinc-900 p-2 rounded-2xl border border-zinc-800 shadow-2xl"
      >
        <div 
          className="grid gap-1" 
          style={{ gridTemplateColumns: `repeat(${currentGridSize}, minmax(0, 1fr))` }}
        >
          {grid.map((row, y) => 
            row.map((tile, x) => {
              const isPlayer = playerPos.x === x && playerPos.y === y;
              const isRevealed = revealed[y]?.[x];
              const isAdjacent = Math.abs(x - playerPos.x) + Math.abs(y - playerPos.y) === 1;
              
              return (
                <motion.div
                  key={tile.id}
                  onClick={() => {
                    if (isAdjacent) {
                      movePlayer(x - playerPos.x, y - playerPos.y);
                    }
                  }}
                  whileTap={isAdjacent ? { scale: 0.9 } : {}}
                  className={`
                    w-12 h-12 sm:w-16 sm:h-16 rounded-lg flex items-center justify-center transition-all duration-300 relative
                    ${isRevealed ? 'bg-zinc-800/50' : 'bg-zinc-950'}
                    ${isPlayer ? 'ring-2 ring-emerald-500 shadow-[0_0_15px_rgba(16,185,129,0.5)] z-10' : 'border border-zinc-800/50'}
                    ${isAdjacent && !gameOver && !victory ? 'cursor-pointer hover:bg-zinc-800 ring-1 ring-white/5' : ''}
                  `}
                >
                  {isAdjacent && !gameOver && !victory && (
                    <div className="absolute inset-0 bg-emerald-500/5 rounded-lg animate-pulse pointer-events-none" />
                  )}
                  {isPlayer ? (
                    <motion.div 
                      layoutId="player"
                      className="text-emerald-500"
                    >
                      <Move className="w-6 h-6 sm:w-8 sm:h-8" />
                    </motion.div>
                  ) : isRevealed ? (
                    <div className="flex items-center justify-center">
                      {tile.type === 'enemy' && (
                        <Skull className="w-5 h-5 sm:w-7 sm:h-7 text-red-500 drop-shadow-[0_0_5px_rgba(239,68,68,0.8)]" />
                      )}
                      {tile.type === 'orb' && (
                        <Zap className="w-5 h-5 sm:w-7 sm:h-7 text-cyan-400 drop-shadow-[0_0_5px_rgba(34,211,238,0.8)]" />
                      )}
                      {tile.type === 'gold' && (
                        <Coins className="w-5 h-5 sm:w-7 sm:h-7 text-yellow-400 drop-shadow-[0_0_5px_rgba(250,204,21,0.8)]" />
                      )}
                      {tile.type === 'stairs' && (
                        <ChevronRight className="w-6 h-6 sm:w-8 sm:h-8 text-white animate-bounce" />
                      )}
                    </div>
                  ) : (
                    <div className="w-1 h-1 bg-zinc-800 rounded-full opacity-20" />
                  )}
                </motion.div>
              );
            })
          )}
        </div>

        {/* Game Over Overlay */}
        <AnimatePresence>
          {gameOver && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-20 bg-zinc-950/90 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-6 text-center"
            >
              <Skull className="w-16 h-16 text-red-500 mb-4" />
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white mb-2">Game is over</h2>
              <p className="text-zinc-400 mb-6 font-mono text-sm">You ran out of energy on Floor {level}.</p>
              
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 w-full mb-6 grid grid-cols-3 gap-2">
                <div className="text-center">
                  <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Score</div>
                  <div className="text-xl font-bold text-white">{score}</div>
                </div>
                <div className="text-center border-x border-zinc-800">
                  <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Gold</div>
                  <div className="text-xl font-bold text-yellow-400">{sessionStats.goldCollected}</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Steps</div>
                  <div className="text-xl font-bold text-cyan-400">{sessionStats.stepsTaken}</div>
                </div>
              </div>

              <button 
                onClick={() => initGame(1)}
                className="group flex items-center gap-2 bg-white text-black px-8 py-3 rounded-full font-bold uppercase tracking-widest text-sm hover:bg-emerald-400 transition-colors"
              >
                <RotateCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                Try Again
              </button>
              <button 
                onClick={resetToMenu}
                className="mt-4 text-zinc-500 hover:text-white text-[10px] font-mono uppercase tracking-widest transition-colors"
              >
                Back to Menu
              </button>
            </motion.div>
          )}

          {victory && (
            <motion.div 
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="absolute inset-0 z-20 bg-emerald-950/90 backdrop-blur-sm rounded-2xl flex flex-col items-center justify-center p-6 text-center"
            >
              <Trophy className="w-16 h-16 text-yellow-400 mb-4 animate-bounce" />
              <h2 className="text-3xl font-black italic uppercase tracking-tighter text-white mb-2">Grand Crawler</h2>
              <p className="text-emerald-200 mb-6 font-mono text-sm">You conquered all {MAX_LEVEL} floors!</p>
              
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 w-full mb-6 grid grid-cols-3 gap-2">
                <div className="text-center">
                  <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Score</div>
                  <div className="text-xl font-bold text-yellow-400">{score}</div>
                </div>
                <div className="text-center border-x border-zinc-800">
                  <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Gold</div>
                  <div className="text-xl font-bold text-yellow-400">{sessionStats.goldCollected}</div>
                </div>
                <div className="text-center">
                  <div className="text-[10px] uppercase tracking-widest text-zinc-500 mb-1">Steps</div>
                  <div className="text-xl font-bold text-cyan-400">{sessionStats.stepsTaken}</div>
                </div>
              </div>

              <button 
                onClick={() => initGame(1)}
                className="group flex items-center gap-2 bg-white text-black px-8 py-3 rounded-full font-bold uppercase tracking-widest text-sm hover:bg-emerald-400 transition-colors"
              >
                <RotateCcw className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
                Ascend Again
              </button>
              <button 
                onClick={resetToMenu}
                className="mt-4 text-emerald-500/50 hover:text-emerald-400 text-[10px] font-mono uppercase tracking-widest transition-colors"
              >
                Back to Menu
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

          {/* Mobile D-Pad */}
          <div className="mt-8 grid grid-cols-3 gap-2 sm:hidden">
            <div />
            <button 
              onClick={() => movePlayer(0, -1)}
              className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 transition-colors"
            >
              <ArrowUp className="w-6 h-6 text-zinc-400" />
            </button>
            <div />
            <button 
              onClick={() => movePlayer(-1, 0)}
              className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 transition-colors"
            >
              <ArrowLeft className="w-6 h-6 text-zinc-400" />
            </button>
            <button 
              onClick={() => movePlayer(0, 1)}
              className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 transition-colors"
            >
              <ArrowDown className="w-6 h-6 text-zinc-400" />
            </button>
            <button 
              onClick={() => movePlayer(1, 0)}
              className="w-14 h-14 bg-zinc-900 border border-zinc-800 rounded-xl flex items-center justify-center active:bg-emerald-500/20 active:border-emerald-500/50 transition-colors"
            >
              <ArrowRight className="w-6 h-6 text-zinc-400" />
            </button>
          </div>

          {/* Controls Help */}
          <div className="mt-12 max-w-md w-full">
            <div className="flex justify-between items-center px-4 py-3 bg-zinc-900/50 border border-zinc-800 rounded-xl">
              <div className="flex gap-2">
                <button 
                  onClick={() => movePlayer(0, -1)}
                  className="p-1.5 bg-zinc-800 rounded text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
                >
                  <ArrowUp className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => movePlayer(0, 1)}
                  className="p-1.5 bg-zinc-800 rounded text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
                >
                  <ArrowDown className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => movePlayer(-1, 0)}
                  className="p-1.5 bg-zinc-800 rounded text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button 
                  onClick={() => movePlayer(1, 0)}
                  className="p-1.5 bg-zinc-800 rounded text-zinc-400 hover:text-white hover:bg-zinc-700 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
              <button 
                onClick={() => setShake(prev => prev + 1)}
                className="text-[10px] font-mono uppercase tracking-widest text-zinc-500 hover:text-emerald-400 transition-colors cursor-help"
              >
                Use Arrows or Tap to Move
              </button>
            </div>
            
            <div className="grid grid-cols-3 gap-4 mt-4">
              <div className="flex flex-col items-center gap-1">
                <div className="w-8 h-8 rounded bg-red-500/10 border border-red-500/30 flex items-center justify-center">
                  <Skull className="w-4 h-4 text-red-500" />
                </div>
                <span className="text-[8px] font-mono uppercase text-zinc-500">-2 Steps</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-8 h-8 rounded bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
                  <Zap className="w-4 h-4 text-cyan-400" />
                </div>
                <span className="text-[8px] font-mono uppercase text-zinc-500">+5 Steps</span>
              </div>
              <div className="flex flex-col items-center gap-1">
                <div className="w-8 h-8 rounded bg-yellow-500/10 border border-yellow-500/30 flex items-center justify-center">
                  <Coins className="w-4 h-4 text-yellow-400" />
                </div>
                <span className="text-[8px] font-mono uppercase text-zinc-500">+10 Score</span>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Footer */}
      <div className="mt-auto pt-8 pb-4 opacity-30 flex items-center gap-2">
        <Trophy className="w-4 h-4" />
        <span className="text-[10px] font-mono uppercase tracking-[0.3em]">Descending into the void</span>
      </div>
    </div>
  );
}
