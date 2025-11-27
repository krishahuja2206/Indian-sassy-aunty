
import React, { useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import Menu from './components/Menu';
import { GameState, GameStatus, PowerupType } from './types';
import { getAuntyCommentary } from './services/geminiService';
import { SKINS, LOOTBOX_PRICE, POWERUPS, REVIVE_COST_BASE, AUNTY_MAX_HP } from './constants';

const App: React.FC = () => {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    highScore: 0,
    coins: 50,
    status: GameStatus.MENU,
    commentary: "Ready to throw chappals?",
    combo: 0,
    wave: 1,
    hp: AUNTY_MAX_HP,
    maxHp: AUNTY_MAX_HP,
    onlineCount: 420,
    inventory: ['aunty_default', 'chappal_default'],
    selectedAunty: 'aunty_default',
    selectedChappal: 'chappal_default',
    activePowerup: null,
    powerupEndTime: 0
  });

  const isBossLevel = gameState.wave % 10 === 0;

  // Fake user fluctuation
  useEffect(() => {
    const interval = setInterval(() => {
        setGameState(prev => ({
            ...prev,
            onlineCount: Math.max(69, prev.onlineCount + Math.floor(Math.random() * 20 - 10))
        }));
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  // Powerup Timer
  useEffect(() => {
      const interval = setInterval(() => {
          setGameState(prev => {
              if (prev.activePowerup && Date.now() > prev.powerupEndTime) {
                  return { ...prev, activePowerup: null, powerupEndTime: 0 };
              }
              return prev;
          });
      }, 500);
      return () => clearInterval(interval);
  }, []);

  const handleStart = useCallback(async () => {
    setGameState(prev => ({
      ...prev,
      status: GameStatus.PLAYING,
      score: 0,
      combo: 0,
      wave: 1,
      hp: AUNTY_MAX_HP,
      maxHp: AUNTY_MAX_HP,
      commentary: "Aaja Beta!"
    }));
    
    const startMsg = await getAuntyCommentary('start', 0);
    setGameState(prev => ({ ...prev, commentary: startMsg }));
  }, []);

  const handleRevive = useCallback(() => {
      setGameState(prev => {
          const cost = REVIVE_COST_BASE + Math.floor(prev.score / 2);
          if (prev.coins >= cost) {
              return {
                  ...prev,
                  coins: prev.coins - cost,
                  status: GameStatus.PLAYING,
                  hp: AUNTY_MAX_HP, // Restore full health on revive
                  combo: 0,
                  commentary: "SECOND CHANCE! MAARO!"
              };
          }
          return prev;
      });
  }, []);

  const handleGameOver = useCallback(async () => {
    if (gameState.status === GameStatus.GAME_OVER) return; 
    
    const earnedCoins = gameState.score;
    const newHighScore = Math.max(gameState.score, gameState.highScore);
    
    setGameState(prev => ({
      ...prev,
      status: GameStatus.GAME_OVER,
      highScore: newHighScore,
      coins: prev.coins + earnedCoins,
      commentary: "Nikal Lawde."
    }));

    const gameOverMsg = await getAuntyCommentary('gameover', gameState.score);
    setGameState(prev => ({ ...prev, commentary: gameOverMsg }));
  }, [gameState.score, gameState.highScore, gameState.status]);

  const handleHit = useCallback(async (combo: number, isBossKill?: boolean) => {
    setGameState(prev => {
      // COMBO BONUS LOGIC
      // Base points = 10
      // Combo bonus = Combo * 10
      let earnedPoints = 10 + (combo * 10);

      if (isBossKill) earnedPoints += 1000; // Massive bonus for boss

      const newScore = prev.score + earnedPoints;
      
      if (isBossKill) {
           getAuntyCommentary('boss', newScore).then(msg => {
                setGameState(curr => ({ ...curr, commentary: msg }));
           });
      } else if (newScore % 100 === 0 || (combo > 1 && combo % 5 === 0)) {
        const type = combo > 5 ? 'combo' : 'hit';
        getAuntyCommentary(type, newScore).then(msg => {
          setGameState(curr => ({ ...curr, commentary: msg }));
        });
      }
      
      return { ...prev, score: newScore, combo: combo };
    });
  }, []);

  const handleMint = useCallback(() => {
     setGameState(prev => {
         if (prev.coins < LOOTBOX_PRICE) return prev;
         
         const lockedSkins = SKINS.filter(s => !prev.inventory.includes(s.id));
         
         if (lockedSkins.length === 0) {
             return { ...prev, coins: prev.coins - LOOTBOX_PRICE + 50 }; 
         }

         const randomSkin = lockedSkins[Math.floor(Math.random() * lockedSkins.length)];
         return {
             ...prev,
             coins: prev.coins - LOOTBOX_PRICE,
             inventory: [...prev.inventory, randomSkin.id]
         };
     });
  }, []);

  const handleSelectSkin = useCallback((id: string, type: 'aunty' | 'chappal') => {
      setGameState(prev => ({
          ...prev,
          selectedAunty: type === 'aunty' ? id : prev.selectedAunty,
          selectedChappal: type === 'chappal' ? id : prev.selectedChappal
      }));
  }, []);

  const handleUsePowerup = useCallback((type: PowerupType) => {
      setGameState(prev => {
          const def = POWERUPS.find(p => p.id === type);
          if (!def || prev.coins < def.cost) return prev;
          
          let duration = 0;
          if (type === 'RAPID_FIRE') duration = 5000;
          if (type === 'APPA_STUN') duration = 4000;
          if (type === 'BOMB') duration = 500; 

          return {
              ...prev,
              coins: prev.coins - def.cost,
              activePowerup: type,
              powerupEndTime: Date.now() + duration
          };
      });
  }, []);

  return (
    <div className="w-full h-screen bg-slate-900 flex items-center justify-center relative overflow-hidden select-none font-fredoka">
      
      {/* HUD Layer */}
      <div className="absolute top-0 left-0 w-full p-4 pointer-events-none z-10 flex justify-between items-start">
        
        {/* Left Stats: HP & Score */}
        <div className="flex flex-col gap-3 pointer-events-auto">
            {/* Health Bar */}
            <div className="bg-slate-800/90 backdrop-blur-md p-3 rounded-2xl border-2 border-slate-600 shadow-xl w-64">
               <div className="flex justify-between items-center mb-1">
                 <span className="text-xs text-red-400 font-black uppercase tracking-widest">Aunty HP</span>
                 <span className="text-xs text-white font-bold">{gameState.hp}/{gameState.maxHp}</span>
               </div>
               <div className="w-full h-4 bg-black/50 rounded-full overflow-hidden border border-white/10">
                  <div 
                    className={`h-full transition-all duration-300 ${gameState.hp < 30 ? 'bg-red-600 animate-pulse' : 'bg-green-500'}`}
                    style={{ width: `${Math.max(0, (gameState.hp / gameState.maxHp) * 100)}%` }}
                  ></div>
               </div>
            </div>

            {/* Score Box */}
            <div className="bg-white/90 backdrop-blur-md p-4 rounded-2xl shadow-[0_8px_0_rgb(249,115,22)] border-2 border-orange-500 transform transition hover:scale-105 w-fit">
              <p className="text-xs text-orange-800 uppercase font-black tracking-widest">Score</p>
              <p className="text-5xl font-black text-orange-600 leading-none drop-shadow-sm">{gameState.score}</p>
            </div>
            
            {/* Combo Meter */}
            {gameState.combo > 1 && (
                <div className="bg-purple-600 text-white p-2 rounded-xl text-center shadow-lg animate-bounce w-32">
                    <p className="text-xs font-bold uppercase tracking-wider">Combo</p>
                    <p className="text-2xl font-black">{gameState.combo}x 🔥</p>
                </div>
            )}

            <div className="bg-black/50 backdrop-blur-md px-3 py-1 rounded-full text-white flex items-center gap-2 w-fit">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                <span className="text-xs font-bold">{gameState.onlineCount} aunties online</span>
            </div>
        </div>

        {/* Center Wave Indicator */}
        <div className="absolute left-1/2 -translate-x-1/2 top-4 flex flex-col items-center">
             <div className={`px-8 py-3 rounded-full border-4 shadow-xl flex items-center gap-3 ${isBossLevel ? 'bg-red-700 border-red-900 animate-pulse' : 'bg-indigo-600 border-indigo-900'}`}>
                 <span className="text-3xl">{isBossLevel ? '👹' : '🌊'}</span>
                 <div>
                    <p className="text-xs text-white/80 uppercase font-bold tracking-widest leading-none">
                        {isBossLevel ? 'BOSS RAID' : 'INCOMING WAVE'}
                    </p>
                    <p className="text-3xl text-white font-black leading-none tracking-tight">
                        WAVE {gameState.wave}
                    </p>
                 </div>
             </div>
        </div>

        {/* Right Commentary */}
        {gameState.status === GameStatus.PLAYING && gameState.commentary && (
           <div className="bg-yellow-300/90 backdrop-blur-md px-6 py-4 rounded-3xl shadow-[0_6px_0_rgb(202,138,4)] max-w-lg border-4 border-black animate-pulse-slow mt-2 pointer-events-auto">
              <div className="flex items-center gap-4">
                 <span className="text-4xl filter drop-shadow-md">
                     {SKINS.find(s => s.id === gameState.selectedAunty)?.emoji || '👵🏽'}
                 </span>
                 <div>
                    <p className="text-xs font-bold text-yellow-900 uppercase">Aunty says:</p>
                    <p className="text-black font-black text-xl italic leading-tight">"{gameState.commentary}"</p>
                 </div>
              </div>
           </div>
        )}
      </div>

      <div className="relative w-full h-full max-w-[1200px] max-h-[800px] shadow-2xl overflow-hidden rounded-2xl border-8 border-slate-800 bg-black">
        <GameCanvas 
          gameState={gameState} 
          setGameState={setGameState}
          onHit={handleHit}
          onGameOver={handleGameOver}
          onUsePowerup={handleUsePowerup}
        />
        
        <Menu 
          status={gameState.status}
          score={gameState.score}
          highScore={gameState.highScore}
          coins={gameState.coins}
          commentary={gameState.commentary}
          inventory={gameState.inventory}
          selectedAunty={gameState.selectedAunty}
          selectedChappal={gameState.selectedChappal}
          onStart={handleStart}
          onRevive={handleRevive}
          onMint={handleMint}
          onSelectSkin={handleSelectSkin}
        />
      </div>
    </div>
  );
};

export default App;
