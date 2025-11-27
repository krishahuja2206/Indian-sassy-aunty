
import React, { useState } from 'react';
import { GameStatus, Skin } from '../types';
import { SKINS, LOOTBOX_PRICE, REVIVE_COST_BASE } from '../constants';

interface MenuProps {
  status: GameStatus;
  score: number;
  highScore: number;
  coins: number;
  commentary: string;
  inventory: string[];
  selectedAunty: string;
  selectedChappal: string;
  onStart: () => void;
  onRevive: () => void;
  onMint: () => void;
  onSelectSkin: (id: string, type: 'aunty' | 'chappal') => void;
}

const Menu: React.FC<MenuProps> = ({ 
  status, score, highScore, coins, commentary, 
  inventory, selectedAunty, selectedChappal, 
  onStart, onRevive, onMint, onSelectSkin 
}) => {
  if (status === GameStatus.PLAYING) return null;
  const isGameOver = status === GameStatus.GAME_OVER;
  const [tab, setTab] = useState<'play' | 'shop'>('play');

  const reviveCost = REVIVE_COST_BASE + Math.floor(score / 2);

  return (
    <div className="absolute inset-0 flex items-center justify-center bg-black/80 backdrop-blur-md z-50">
      <div className="bg-slate-900 border-4 border-yellow-500 rounded-3xl shadow-2xl max-w-2xl w-full h-[80vh] flex flex-col overflow-hidden animate-bounce-in">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-yellow-600 to-orange-600 p-4 flex justify-between items-center shadow-lg">
           <div className="flex items-center gap-2">
              <span className="text-3xl">👵🏽</span>
              <h1 className="text-2xl font-black text-white italic uppercase tracking-wider">Aunty Royale</h1>
           </div>
           <div className="bg-black/40 px-4 py-2 rounded-full flex items-center gap-2 border border-yellow-300/30">
              <span className="text-xl">💎</span>
              <span className="text-yellow-300 font-bold text-xl">{coins}</span>
           </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-6 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] bg-slate-800">
           
           {tab === 'play' && (
             <div className="flex flex-col items-center justify-center h-full gap-6">
                {isGameOver && (
                  <div className="text-center animate-pulse w-full">
                    <h2 className="text-5xl font-black text-red-500 mb-2">WASTED</h2>
                    <p className="text-gray-300 text-lg">Score: {score} | High: {highScore}</p>
                    <p className="text-yellow-400 italic mt-2 text-sm max-w-md mx-auto">"{commentary}"</p>
                    
                    {/* Revive Option */}
                    <div className="mt-6 flex justify-center">
                        <button
                          onClick={onRevive}
                          disabled={coins < reviveCost}
                          className={`flex items-center gap-2 px-8 py-3 rounded-xl font-bold border-b-4 shadow-lg transition ${
                             coins >= reviveCost 
                             ? 'bg-blue-500 border-blue-700 text-white hover:bg-blue-400' 
                             : 'bg-gray-600 border-gray-800 text-gray-400 cursor-not-allowed'
                          }`}
                        >
                            <span className="text-2xl">❤️</span>
                            <div className="flex flex-col items-start">
                                <span>REVIVE</span>
                                <span className="text-xs">Cost: {reviveCost} 💎</span>
                            </div>
                        </button>
                    </div>
                  </div>
                )}
                
                {!isGameOver && (
                    <div className="bg-slate-700/50 p-6 rounded-2xl border-2 border-slate-600 w-full max-w-sm">
                    <h3 className="text-gray-400 uppercase text-xs font-bold mb-4 tracking-widest text-center">Current Loadout</h3>
                    <div className="flex justify-around items-center">
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-20 h-20 bg-slate-600 rounded-xl flex items-center justify-center text-5xl shadow-inner">
                                {SKINS.find(s => s.id === selectedAunty)?.emoji}
                            </div>
                            <span className="text-white text-xs font-bold">Avatar</span>
                        </div>
                        <div className="text-2xl text-gray-500">+</div>
                        <div className="flex flex-col items-center gap-2">
                            <div className="w-20 h-20 bg-slate-600 rounded-xl flex items-center justify-center text-5xl shadow-inner">
                                {SKINS.find(s => s.id === selectedChappal)?.emoji}
                            </div>
                            <span className="text-white text-xs font-bold">Weapon</span>
                        </div>
                    </div>
                    </div>
                )}

                <button
                  onClick={onStart}
                  className="w-full max-w-sm bg-gradient-to-b from-green-400 to-green-600 border-b-4 border-green-800 text-white font-black py-4 rounded-xl text-3xl shadow-xl transform transition hover:scale-105 active:scale-95 active:border-b-0 active:translate-y-1 mt-4"
                >
                  {isGameOver ? "GIVE UP & RESTART" : "BATTLE!"}
                </button>
             </div>
           )}

           {tab === 'shop' && (
             <div className="grid grid-cols-2 gap-4">
                {/* Gacha Box */}
                <div className="col-span-2 bg-gradient-to-r from-purple-600 to-blue-600 p-6 rounded-2xl border-4 border-yellow-400 relative overflow-hidden group">
                   <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-20 transition"></div>
                   <div className="flex justify-between items-center relative z-10">
                      <div>
                         <h3 className="text-2xl font-black text-white italic">MYSTERY CRATE</h3>
                         <p className="text-blue-100 text-sm">Win Rare & Legendary Skins!</p>
                      </div>
                      <button 
                        onClick={onMint}
                        disabled={coins < LOOTBOX_PRICE}
                        className={`px-6 py-3 rounded-xl font-bold border-b-4 shadow-lg flex flex-col items-center ${coins >= LOOTBOX_PRICE ? 'bg-yellow-400 border-yellow-600 text-yellow-900 hover:bg-yellow-300' : 'bg-gray-500 border-gray-700 text-gray-300 cursor-not-allowed'}`}
                      >
                         <span>MINT NFT</span>
                         <span className="text-xs opacity-75">{LOOTBOX_PRICE} Coins</span>
                      </button>
                   </div>
                </div>

                <h3 className="col-span-2 text-white font-bold mt-4 uppercase tracking-widest border-b border-gray-600 pb-2">Inventory</h3>
                
                {SKINS.map(skin => {
                  const isUnlocked = inventory.includes(skin.id);
                  const isSelected = selectedAunty === skin.id || selectedChappal === skin.id;
                  
                  return (
                    <div 
                      key={skin.id}
                      onClick={() => isUnlocked && onSelectSkin(skin.id, skin.type)}
                      className={`relative p-4 rounded-xl border-2 flex flex-col items-center gap-2 cursor-pointer transition transform hover:scale-105 ${
                        isUnlocked 
                          ? isSelected 
                            ? 'bg-yellow-500/20 border-yellow-400 shadow-[0_0_15px_rgba(250,204,21,0.3)]' 
                            : 'bg-slate-700 border-slate-600 hover:border-slate-400'
                          : 'bg-slate-800 border-slate-700 opacity-60 grayscale'
                      }`}
                    >
                       <div className="text-5xl filter drop-shadow-md">{skin.emoji}</div>
                       <div className="text-center">
                          <p className={`font-bold text-sm ${skin.rarity === 'legendary' ? 'text-purple-400' : skin.rarity === 'rare' ? 'text-blue-400' : 'text-gray-300'}`}>
                            {skin.name}
                          </p>
                          <p className="text-[10px] text-gray-400 italic">{skin.description}</p>
                       </div>
                       {!isUnlocked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-black/40 rounded-xl">
                             <span className="text-2xl">🔒</span>
                          </div>
                       )}
                       {isSelected && (
                         <div className="absolute top-2 right-2 w-3 h-3 bg-green-500 rounded-full shadow-lg animate-pulse"></div>
                       )}
                    </div>
                  );
                })}
             </div>
           )}

        </div>

        {/* Bottom Nav */}
        <div className="bg-slate-900 p-2 flex border-t border-slate-700">
           <button 
             onClick={() => setTab('play')}
             className={`flex-1 py-4 rounded-xl font-bold uppercase tracking-widest transition ${tab === 'play' ? 'bg-slate-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}
           >
             Play
           </button>
           <button 
             onClick={() => setTab('shop')}
             className={`flex-1 py-4 rounded-xl font-bold uppercase tracking-widest transition ${tab === 'shop' ? 'bg-slate-800 text-white' : 'text-gray-500 hover:text-gray-300'}`}
           >
             Shop
           </button>
        </div>

      </div>
    </div>
  );
};

export default Menu;
