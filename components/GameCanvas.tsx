
import React, { useRef, useEffect, useCallback } from 'react';
import { GameState, GameStatus, Aunty, Chappal, Dude, Particle, FloatingText, KillFeedItem, Dust, PowerupType } from '../types';
import { 
  GAME_WIDTH, GAME_HEIGHT, PERSPECTIVE_ORIGIN_Y, AUNTY_SIZE, CHAPPAL_SIZE, DUDE_SIZE, 
  GRAVITY, THROW_SPEED_Z,
  HIT_EMOJIS, PARTICLE_SIZE, COLORS, FAKE_USERNAMES, SKINS, POWERUPS, DUDE_EMOJIS, BOSS_EMOJIS, AUNTY_MAX_HP
} from '../constants';
import { playThrowSound, playHitSound, playExplosionSound, playJumpSound } from '../utils/audio';

interface GameCanvasProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onHit: (combo: number, isBossKill?: boolean) => void;
  onGameOver: () => void;
  onUsePowerup: (type: PowerupType) => void;
}

const getScale = (z: number) => Math.max(0.1, 1 - z * 0.9);
const getScreenY = (z: number) => GAME_HEIGHT - (z * (GAME_HEIGHT - PERSPECTIVE_ORIGIN_Y));

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, setGameState, onHit, onGameOver, onUsePowerup }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  
  // Resolve Skins
  const currentAuntySkin = SKINS.find(s => s.id === gameState.selectedAunty) || SKINS[0];
  const currentChappalSkin = SKINS.find(s => s.id === gameState.selectedChappal) || SKINS.find(s => s.type === 'chappal')!;

  const entitiesRef = useRef<{
    aunty: Aunty;
    chappals: Chappal[];
    dudes: Dude[];
    particles: Particle[];
    floatingTexts: FloatingText[];
    killFeed: KillFeedItem[];
    dust: Dust[];
    frameCount: number;
    lastTime: number;
    shake: number;
    lastComboTime: number;
    bgOffset: number;
    nextGhostTime: number;
    skyColorOffset: number;
    isAppaStunActive: boolean;
    bossActive: boolean;
    damageFlash: number;
    wave: {
      current: number;
      state: 'COOLDOWN' | 'SPAWNING' | 'WAITING_FOR_CLEAR';
      enemiesRemainingToSpawn: number;
      spawnTimer: number;
      cooldownTimer: number;
      totalEnemiesInWave: number;
    };
  }>({
    aunty: { x: GAME_WIDTH / 2, y: GAME_HEIGHT - 50, targetX: GAME_WIDTH / 2 },
    chappals: [],
    dudes: [],
    particles: [],
    floatingTexts: [],
    killFeed: [],
    dust: [],
    frameCount: 0,
    lastTime: 0,
    shake: 0,
    lastComboTime: 0,
    bgOffset: 0,
    nextGhostTime: 0,
    skyColorOffset: 0,
    isAppaStunActive: false,
    bossActive: false,
    damageFlash: 0,
    wave: {
      current: 1,
      state: 'COOLDOWN',
      enemiesRemainingToSpawn: 0,
      spawnTimer: 0,
      cooldownTimer: 180, // 3 seconds start delay
      totalEnemiesInWave: 0
    }
  });

  // Handle Powerup triggers from State changes
  useEffect(() => {
    const state = entitiesRef.current;
    if (gameState.activePowerup === 'BOMB') {
        playExplosionSound();
        state.shake = 20;
        state.dudes.forEach(d => {
            if (d.isBoss) {
                d.hp -= 200; // Bomb hurts boss but doesn't kill instantly
            } else {
                d.hp = 0;
                d.markedForDeletion = true;
            }
            // Particles
            for(let i=0; i<10; i++) {
                state.particles.push({
                  id: Math.random().toString(),
                  x: d.x, y: d.y, z: d.z, scale: d.scale,
                  vx: (Math.random()-0.5)*30, vy: (Math.random()-1)*30,
                  life: 50, maxLife: 50, width: 20, height: 20,
                  color: 'orange', emoji: '💥'
                });
            }
        });
        state.floatingTexts.push({
            id: 'nuke', x: GAME_WIDTH/2, y: GAME_HEIGHT/2, 
            text: "SAB SAAF!", color: 'red', life: 60, maxLife: 60, vy: 0, scale: 2
        });
    }
  }, [gameState.activePowerup]);

  const update = useCallback((time: number) => {
    if (gameState.status !== GameStatus.PLAYING) return;

    const dt = Math.min((time - entitiesRef.current.lastTime) / 16.67, 2); 
    entitiesRef.current.lastTime = time;
    entitiesRef.current.frameCount++;
    
    const state = entitiesRef.current;
    state.bgOffset += 1.5 * dt;
    state.skyColorOffset = (Math.sin(time * 0.0001) + 1) / 2; // Day/Night cycle

    // Shake Decay
    if (state.shake > 0) state.shake *= 0.9;
    if (state.shake < 0.5) state.shake = 0;
    
    // Flash Decay
    if (state.damageFlash > 0) state.damageFlash -= 0.05 * dt;
    
    // Sync wave state with props if needed, but mainly drive from here
    if (state.wave.current !== gameState.wave) {
        state.wave.current = gameState.wave;
        state.wave.state = 'COOLDOWN';
        state.wave.cooldownTimer = 180; // 3 sec cooldown
    }
    
    // --- WAVE ENGINE ---
    const isBossWave = state.wave.current % 10 === 0;
    
    if (state.wave.state === 'COOLDOWN') {
        state.wave.cooldownTimer -= 1 * dt;
        
        // Show wave announce text
        if (state.wave.cooldownTimer === 100) {
             state.floatingTexts.push({
                id: `wave-announce-${state.wave.current}`,
                x: GAME_WIDTH / 2,
                y: GAME_HEIGHT / 2 - 100,
                text: isBossWave ? "BOSS RAID!" : `WAVE ${state.wave.current}`,
                color: isBossWave ? '#ef4444' : '#fff',
                life: 100,
                maxLife: 100,
                vy: 0,
                scale: 3
            });
        }

        if (state.wave.cooldownTimer <= 0) {
            state.wave.state = 'SPAWNING';
            
            // Calculate enemies for this wave
            if (isBossWave) {
                 state.wave.enemiesRemainingToSpawn = 1; // 1 Boss ONLY
            } else {
                 // 5 base + 2 per wave
                 state.wave.enemiesRemainingToSpawn = 5 + (state.wave.current * 2);
            }
            state.wave.totalEnemiesInWave = state.wave.enemiesRemainingToSpawn;
            state.wave.spawnTimer = 0;
        }
    } else if (state.wave.state === 'SPAWNING') {
        
        if (state.wave.enemiesRemainingToSpawn > 0) {
            state.wave.spawnTimer -= 1 * dt;
            
            if (state.wave.spawnTimer <= 0) {
                 // SPAWN LOGIC
                 if (isBossWave) {
                    // Spawn Boss
                    // Boss HP: 2000 Base. Needs to be "More than anything".
                    const bossHP = 2000 + (state.wave.current * 100); 
                    state.dudes.push({
                        id: 'boss-' + Math.random(),
                        x: GAME_WIDTH / 2,
                        y: PERSPECTIVE_ORIGIN_Y,
                        z: 1,
                        width: DUDE_SIZE * 3, // Huge Size
                        height: DUDE_SIZE * 3,
                        scale: getScale(1),
                        color: '#ef4444',
                        emoji: BOSS_EMOJIS[Math.floor(Math.random() * BOSS_EMOJIS.length)],
                        speed: 0.0003 * dt, // Extremely slow but unstoppable
                        hp: bossHP,
                        maxHp: bossHP,
                        wiggleOffset: 0,
                        wiggleSpeed: 0.02,
                        isBoss: true
                    });
                    playJumpSound();
                    state.wave.enemiesRemainingToSpawn--;
                 } else {
                    // Spawn Wave Enemies (Groups)
                    const groupSize = Math.min(state.wave.enemiesRemainingToSpawn, Math.floor(Math.random() * 2) + 1);
                    
                    for(let i=0; i<groupSize; i++) {
                        const typeIdx = Math.floor(Math.random() * DUDE_EMOJIS.length); 
                        const isTank = Math.random() < 0.1;
                        const isFast = !isTank && Math.random() < 0.2;
                        
                        let spawnX = Math.random() * (GAME_WIDTH - 200) + 100;
                        const zOffset = i * 0.05; 
                        const dudeEmoji = DUDE_EMOJIS[typeIdx];
                        // Standard HP is 5 to 20. Aunty Chappal does 5 damage. 1-4 Hits.
                        const hp = isTank ? 15 + Math.floor(state.wave.current/2) : 5 + Math.floor(state.wave.current/5);
                        const size = DUDE_SIZE;
                        const speedBase = 0.0015 + (state.wave.current * 0.0001);
                  
                        state.dudes.push({
                          id: Math.random().toString(),
                          x: spawnX,
                          y: PERSPECTIVE_ORIGIN_Y,
                          z: 1 + zOffset,
                          width: size,
                          height: size,
                          scale: getScale(1),
                          color: '#ff0000',
                          emoji: dudeEmoji,
                          speed: (speedBase + (isFast ? 0.001 : 0)) * dt, 
                          hp: hp,
                          maxHp: hp,
                          wiggleOffset: Math.random() * 100,
                          wiggleSpeed: (0.05 + Math.random() * 0.05),
                          isBoss: false
                        });
                    }
                    state.wave.enemiesRemainingToSpawn -= groupSize;
                    
                    // Set next spawn time (closer together in higher waves)
                    state.wave.spawnTimer = Math.max(20, 100 - (state.wave.current * 2));
                 }
            }
        } else {
            // All spawned, wait for clear
            state.wave.state = 'WAITING_FOR_CLEAR';
        }
    } else if (state.wave.state === 'WAITING_FOR_CLEAR') {
        // If all enemies dead
        if (state.dudes.length === 0) {
            // Wave Complete!
            // Update React state to increment wave
            setGameState(prev => ({ ...prev, wave: prev.wave + 1 }));
            // Local state will update in next frame via prop sync
        }
    }

    // RAPID FIRE LOGIC
    const isRapidFire = gameState.activePowerup === 'RAPID_FIRE';
    if (isRapidFire && state.frameCount % 5 === 0) {
         state.chappals.push({
            id: `rapid-${Math.random()}`,
            x: state.aunty.x + (Math.random()-0.5)*50, 
            y: state.aunty.y - 60, 
            z: 0, 
            vx: (Math.random()-0.5)*2,
            vz: THROW_SPEED_Z * 1.5, 
            width: CHAPPAL_SIZE,
            height: CHAPPAL_SIZE,
            scale: 1,
            color: 'gold',
            emoji: '🔥',
            rotation: 0,
            rotationalSpeed: 30,
            arcHeight: 50,
            vArc: 10,
            trail: [],
            isGhost: false
          });
          playThrowSound();
    }

    // APPA STUN LOGIC
    state.isAppaStunActive = gameState.activePowerup === 'APPA_STUN';

    // Aunty Move
    state.aunty.x += (state.aunty.targetX - state.aunty.x) * 0.15 * dt;
    state.aunty.x = Math.max(AUNTY_SIZE/2, Math.min(GAME_WIDTH - AUNTY_SIZE/2, state.aunty.x));

    // Ghost Helpers
    if (time > state.nextGhostTime && state.dudes.length > 0) {
      const randomDelay = Math.random() * 3000 + 2000; 
      state.nextGhostTime = time + randomDelay;
      const targetDude = state.dudes.find(d => d.z < 0.7); 
      if (targetDude) {
        const startX = Math.random() > 0.5 ? -100 : GAME_WIDTH + 100;
        const helperName = FAKE_USERNAMES[Math.floor(Math.random() * FAKE_USERNAMES.length)];
        
        state.chappals.push({
            id: `ghost-${Math.random()}`,
            x: Math.max(0, Math.min(GAME_WIDTH, startX === -100 ? 50 : GAME_WIDTH-50)),
            y: GAME_HEIGHT - 50,
            z: 0,
            vx: (targetDude.x - (startX === -100 ? 50 : GAME_WIDTH-50)) * 0.035,
            vz: THROW_SPEED_Z * 1.2,
            width: CHAPPAL_SIZE,
            height: CHAPPAL_SIZE,
            scale: 1,
            color: COLORS.ghostChappal,
            emoji: currentChappalSkin.emoji,
            rotation: 0,
            rotationalSpeed: 20,
            arcHeight: 60,
            vArc: 15,
            isGhost: true,
            trail: []
        });
        
        playThrowSound();
        if (Math.random() < 0.3) {
            state.killFeed.push({
                id: Math.random().toString(),
                text: `${helperName} joined!`,
                color: '#4ade80',
                life: 100
            });
        }
      }
    }

    // Spawn Dust
    if (state.frameCount % 10 === 0) {
        state.dust.push({
            id: Math.random().toString(),
            x: Math.random() * GAME_WIDTH,
            y: GAME_HEIGHT - Math.random() * 50,
            size: Math.random() * 20 + 5,
            speed: Math.random() * 2 + 1,
            opacity: Math.random() * 0.5 + 0.1
        });
    }

    // Update Chappals
    state.chappals.forEach(chappal => {
      if (state.frameCount % 2 === 0) {
          chappal.trail.push({x: chappal.x, y: chappal.y});
          if (chappal.trail.length > 8) chappal.trail.shift();
      }

      chappal.z += chappal.vz * dt;
      chappal.x += chappal.vx * dt;
      chappal.arcHeight += chappal.vArc * dt;
      chappal.vArc -= GRAVITY * dt * 2; 

      const groundY = getScreenY(chappal.z);
      chappal.y = groundY - chappal.arcHeight;
      chappal.scale = getScale(chappal.z);
      chappal.rotation += chappal.rotationalSpeed * dt;

      if (chappal.z > 1.2 || chappal.y > GAME_HEIGHT + 100) {
        chappal.markedForDeletion = true;
      }
    });

    // Update Dudes
    state.dudes.forEach(dude => {
      if (!state.isAppaStunActive) {
          dude.z -= dude.speed;
      }
      dude.scale = getScale(dude.z);
      dude.y = getScreenY(dude.z);

      const wiggleAmp = dude.isBoss ? 40 : 20 * (1 - dude.z); 
      dude.x += Math.sin(state.frameCount * dude.wiggleSpeed + dude.wiggleOffset) * (wiggleAmp * 0.05) * dt;

      // Check if reached Aunty (Damage Logic)
      if (dude.z <= 0.01) { 
        dude.markedForDeletion = true;
        
        // Damage Calculation
        const damage = dude.isBoss ? 300 : 20; // Boss hits for 300 HP (More than half health)
        state.shake = 30;
        state.damageFlash = 1;
        
        playHitSound(); // Or a specific "hurt" sound
        
        // Update GameState HP (Need to reflect this in parent)
        setGameState(prev => {
            const newHp = Math.max(0, prev.hp - damage);
            if (newHp <= 0) {
                onGameOver();
            }
            return { ...prev, hp: newHp, combo: 0 }; // Reset combo on hit
        });
        
        // Visual feedback text
        state.floatingTexts.push({
            id: Math.random().toString(),
            x: GAME_WIDTH/2, y: GAME_HEIGHT - 100, 
            text: "-"+damage+" HP", color: 'red', life: 50, maxLife: 50, vy: 2, scale: 1.5
        });
      }
    });

    // Update Particles
    state.particles.forEach(p => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 0.8 * dt;
      p.life -= 1 * dt;
      if (p.life <= 0) p.markedForDeletion = true;
    });

    // Update Dust
    state.dust.forEach(d => {
        d.x -= d.speed * dt;
        d.y += (Math.random() - 0.5) * 0.5;
        if (d.x < -50) d.markedForDeletion = true;
    });

    // Update UI Elements
    state.floatingTexts.forEach(ft => {
      ft.y -= ft.vy * dt;
      ft.life -= 1 * dt;
      ft.scale = Math.min(1.5, ft.scale + 0.02 * dt);
      if (ft.life <= 0) ft.markedForDeletion = true;
    });
    state.floatingTexts = state.floatingTexts.filter(ft => ft.life > 0);
    state.killFeed.forEach(k => k.life -= 1 * dt);
    state.killFeed = state.killFeed.filter(k => k.life > 0);
    state.dust = state.dust.filter(d => !d.markedForDeletion);

    // --- COLLISION DETECTION ---
    state.chappals.forEach(chappal => {
      if (chappal.markedForDeletion) return;
      
      state.dudes.forEach(dude => {
        if (dude.markedForDeletion) return;

        const zDist = Math.abs(chappal.z - dude.z);
        const allowedZError = 0.15 + (dude.z * 0.25); 

        if (zDist < allowedZError) {
          const dx = Math.abs(chappal.x - dude.x);
          const hitRadius = (dude.width * dude.scale) * (dude.isBoss ? 0.8 : 1.25); 

          const headY = dude.y - (dude.height * dude.scale);
          const feetY = dude.y;
          const inVerticalRange = chappal.y > headY - 50 && chappal.y < feetY + 30;

          if (dx < hitRadius && inVerticalRange) {
            chappal.markedForDeletion = true;
            
            // Critical Hit check
            const isCrit = Math.random() < 0.2;
            const baseDmg = 5; // POWERFUL AUNTY
            const dmg = isCrit ? baseDmg * 2 : baseDmg;
            dude.hp -= dmg;
            
            playHitSound();

            if (!chappal.isGhost) state.shake = 6; 

            // Spawn particles
            for(let i=0; i<6; i++) {
               state.particles.push({
                 id: Math.random().toString(),
                 x: dude.x,
                 y: dude.y - (dude.height*dude.scale)/2,
                 z: dude.z,
                 scale: dude.scale,
                 vx: (Math.random() - 0.5) * 20,
                 vy: (Math.random() - 1) * 20,
                 life: 30 + Math.random() * 20,
                 maxLife: 50,
                 width: PARTICLE_SIZE,
                 height: PARTICLE_SIZE,
                 color: '#fff',
                 emoji: HIT_EMOJIS[Math.floor(Math.random() * HIT_EMOJIS.length)]
               });
            }

            if (dude.hp <= 0) {
              dude.markedForDeletion = true;
              
              if (chappal.isGhost) {
                  state.floatingTexts.push({
                    id: Math.random().toString(),
                    x: dude.x,
                    y: dude.y - dude.height * dude.scale,
                    text: "Chup Bey!",
                    color: '#4ade80',
                    life: 40, maxLife: 40, vy: 2, scale: 0.8
                  });
              } else {
                  const popTexts = ["CHOMU", "BHAK", "NIKAL", "KHOPDI TOD", "GAYA", "KHATAM"];
                  state.floatingTexts.push({
                    id: Math.random().toString(),
                    x: dude.x,
                    y: dude.y - dude.height * dude.scale,
                    text: dude.isBoss ? "BOSS KHATAM!" : (isCrit ? "ZOR SE!" : popTexts[Math.floor(Math.random() * popTexts.length)]),
                    color: dude.isBoss ? '#ff0000' : (isCrit ? '#ef4444' : '#fbbf24'),
                    life: 40, maxLife: 40, vy: 2, scale: isCrit ? 1.5 : 1
                  });

                  const now = Date.now();
                  let newCombo = gameState.combo;
                  if (now - state.lastComboTime < 1800) { 
                     newCombo += 1;
                  } else {
                     newCombo = 1;
                  }
                  state.lastComboTime = now;
                  
                  // Score Popups (Combo Bonus Visualization)
                  const bonusPoints = 10 + (newCombo * 10);
                  state.floatingTexts.push({
                    id: Math.random().toString(),
                    x: dude.x + 50,
                    y: dude.y - dude.height * dude.scale - 20,
                    text: `+${bonusPoints}`,
                    color: '#fbbf24',
                    life: 30, maxLife: 30, vy: 4, scale: 0.6
                  });

                  onHit(newCombo, dude.isBoss); 
              }
            } else {
               // Hit feedback but not dead
               state.floatingTexts.push({
                id: Math.random().toString(),
                x: dude.x,
                y: dude.y - dude.height * dude.scale,
                text: `${dude.hp}`,
                color: '#fff',
                life: 20, maxLife: 20, vy: 2, scale: 0.8
              });
            }
          }
        }
      });
    });

    state.chappals = state.chappals.filter(e => !e.markedForDeletion);
    state.dudes = state.dudes.filter(e => !e.markedForDeletion);
    state.particles = state.particles.filter(e => !e.markedForDeletion);

  }, [gameState.status, gameState.wave, onHit, onGameOver, gameState.score, gameState.combo, currentChappalSkin, gameState.activePowerup, setGameState]);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    const shakeX = (Math.random() - 0.5) * entitiesRef.current.shake;
    const shakeY = (Math.random() - 0.5) * entitiesRef.current.shake;
    ctx.translate(shakeX, shakeY);

    ctx.clearRect(-20, -20, GAME_WIDTH + 40, GAME_HEIGHT + 40);

    // --- DRAW DYNAMIC BACKGROUND ---
    const state = entitiesRef.current;
    
    // Sky color transition
    const skyR = Math.floor(26 + (state.skyColorOffset * 20));
    const skyG = Math.floor(16 + (state.skyColorOffset * 10));
    const skyB = Math.floor(60 + (state.skyColorOffset * 60));
    
    const gradient = ctx.createLinearGradient(0, 0, 0, PERSPECTIVE_ORIGIN_Y);
    gradient.addColorStop(0, `rgb(${skyR}, ${skyG}, ${skyB})`); 
    gradient.addColorStop(1, '#4c1d95'); 
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, GAME_WIDTH, PERSPECTIVE_ORIGIN_Y);

    const sunY = PERSPECTIVE_ORIGIN_Y - 100;
    const sunRadius = 140;
    
    ctx.shadowColor = '#f472b6';
    ctx.shadowBlur = 40;
    const sunGrad = ctx.createLinearGradient(0, sunY - sunRadius, 0, sunY + sunRadius);
    sunGrad.addColorStop(0, '#fbbf24');
    sunGrad.addColorStop(1, '#db2777');
    ctx.fillStyle = sunGrad;
    ctx.beginPath();
    ctx.arc(GAME_WIDTH / 2, sunY, sunRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Grid Floor
    const streetGrad = ctx.createLinearGradient(0, PERSPECTIVE_ORIGIN_Y, 0, GAME_HEIGHT);
    streetGrad.addColorStop(0, '#2e1065'); 
    streetGrad.addColorStop(1, '#020617'); 
    ctx.fillStyle = streetGrad;
    ctx.fillRect(0, PERSPECTIVE_ORIGIN_Y, GAME_WIDTH, GAME_HEIGHT);

    // Perspective Lines
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2;
    ctx.shadowBlur = 10;
    ctx.shadowColor = '#d8b4fe';
    const centerX = GAME_WIDTH / 2;
    ctx.beginPath();
    for (let i = -10; i <= 10; i++) {
        ctx.moveTo(centerX + i * 60, PERSPECTIVE_ORIGIN_Y);
        const xBottom = centerX + (i * 60) * 12; 
        ctx.lineTo(xBottom, GAME_HEIGHT);
    }
    ctx.stroke();

    for (let z = 0; z < 20; z++) {
        const depth = (z * 0.05 + (entitiesRef.current.bgOffset * 0.0005)) % 1;
        if (depth < 0.01) continue;
        const lineY = getScreenY(depth);
        ctx.globalAlpha = 1 - depth; 
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, lineY);
        ctx.lineTo(GAME_WIDTH, lineY);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    // --- DRAW ENTITIES ---
    const renderList = [
      ...state.dudes.map(d => ({ type: 'dude', ...d })),
      ...state.chappals.map(c => ({ type: 'chappal', ...c })),
      ...state.particles.map(p => ({ type: 'particle', ...p })),
      { type: 'aunty', ...state.aunty, z: 0, scale: 1 } 
    ];

    renderList.sort((a, b) => (b.z || 0) - (a.z || 0));

    // Draw Dust at bottom layer
    state.dust.forEach(d => {
        ctx.fillStyle = `rgba(150, 150, 150, ${d.opacity})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size, 0, Math.PI * 2);
        ctx.fill();
    });

    renderList.forEach(obj => {
      const scale = obj.scale || (obj.type === 'aunty' ? 1 : 1);
      
      if (obj.type === 'dude') {
        const d = obj as Dude;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.beginPath();
        ctx.ellipse(d.x, d.y, (d.width*scale)/2.5, (d.width*scale)/6, 0, 0, Math.PI*2);
        ctx.fill();

        ctx.font = `${d.width * scale}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.rotate(Math.sin(state.frameCount * 0.1) * 0.05);
        ctx.fillText(d.emoji, 0, 0);
        ctx.restore();

        // HP Bar
        if (d.maxHp > 1) {
            const barW = (d.isBoss ? 150 : 60) * scale;
            const barH = (d.isBoss ? 15 : 8) * scale;
            const barY = d.y - (d.width*scale) - (d.isBoss ? 40 : 10)*scale;
            ctx.fillStyle = '#333';
            ctx.fillRect(d.x - barW/2 - 1, barY - 1, barW + 2, barH + 2);
            ctx.fillStyle = d.isBoss ? '#ef4444' : '#22c55e';
            ctx.fillRect(d.x - barW/2, barY, barW * (d.hp/d.maxHp), barH);
            
            if (d.isBoss) {
                ctx.font = `bold ${14*scale}px sans-serif`;
                ctx.fillStyle = 'white';
                ctx.textAlign = 'center';
                ctx.fillText("BADMASH BOSS", d.x, barY - 5);
                ctx.font = `bold ${10*scale}px sans-serif`;
                ctx.fillText(`${d.hp}/${d.maxHp}`, d.x, barY + 30);
            }
        }

      } else if (obj.type === 'aunty') {
        const a = obj as Aunty;
        // Shadow
        ctx.fillStyle = 'rgba(0,0,0,0.7)';
        ctx.beginPath();
        ctx.ellipse(a.x, a.y + 5, AUNTY_SIZE/1.8, AUNTY_SIZE/5, 0, 0, Math.PI*2);
        ctx.fill();

        ctx.font = `${AUNTY_SIZE}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.save();
        ctx.translate(a.x, a.y);
        const waddle = Math.sin(state.frameCount * 0.2) * 0.05;
        ctx.rotate(waddle);
        ctx.fillText(currentAuntySkin.emoji, 0, 0); 
        
        ctx.font = 'bold 16px "Fredoka", sans-serif';
        ctx.fillStyle = 'white';
        ctx.strokeStyle = 'black';
        ctx.lineWidth = 3;
        const name = `You (${currentAuntySkin.name})`;
        ctx.strokeText(name, 0, -AUNTY_SIZE - 10);
        ctx.fillText(name, 0, -AUNTY_SIZE - 10);

        ctx.restore();

      } else if (obj.type === 'chappal') {
        const c = obj as Chappal;

        if (c.trail.length > 1) {
            ctx.beginPath();
            ctx.moveTo(c.trail[0].x, c.trail[0].y);
            for(let i=1; i<c.trail.length; i++) {
                ctx.lineTo(c.trail[i].x, c.trail[i].y);
            }
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = CHAPPAL_SIZE * scale * 0.5;
            ctx.strokeStyle = c.isGhost ? 'rgba(74, 222, 128, 0.4)' : 'rgba(249, 115, 22, 0.4)';
            ctx.stroke();
        }

        ctx.font = `${CHAPPAL_SIZE * scale}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.rotate(c.rotation);
        
        if (c.isGhost) {
            ctx.shadowColor = '#4ade80';
            ctx.shadowBlur = 10;
        } else {
            ctx.shadowColor = 'rgba(0,0,0,0.5)';
            ctx.shadowBlur = 5;
        }
        
        ctx.fillText(c.emoji, 0, 0);
        ctx.restore();
        ctx.shadowBlur = 0;

      } else if (obj.type === 'particle') {
        const p = obj as Particle;
        ctx.font = `${PARTICLE_SIZE * 3 * (p.scale || 1)}px serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.globalAlpha = p.life / p.maxLife;
        ctx.fillText(p.emoji, p.x, p.y);
        ctx.globalAlpha = 1;
      }
    });

    // Appa Stun Overlay
    if (state.isAppaStunActive) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        ctx.font = '200px serif';
        ctx.textAlign = 'center';
        ctx.fillText("👨🏻 RUKO!", GAME_WIDTH/2, GAME_HEIGHT/2);
    }
    
    // Damage Flash Overlay
    if (state.damageFlash > 0) {
        ctx.fillStyle = `rgba(255, 0, 0, ${state.damageFlash * 0.3})`;
        ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
    }

    // Boss Warning Overlay
    if (state.wave.current % 10 === 0 && state.wave.state !== 'COOLDOWN' && !state.isAppaStunActive) {
         if (state.frameCount % 60 < 30) {
             ctx.strokeStyle = 'red';
             ctx.lineWidth = 10;
             ctx.strokeRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
             
             ctx.font = 'bold 80px "Fredoka", sans-serif';
             ctx.textAlign = 'center';
             ctx.fillStyle = 'red';
             ctx.strokeStyle = 'white';
             ctx.strokeText("⚠️ BADMASH ENTRY ⚠️", GAME_WIDTH/2, 200);
             ctx.fillText("⚠️ BADMASH ENTRY ⚠️", GAME_WIDTH/2, 200);
         }
    }

    // HUD: Kill Feed
    const startY = 160;
    state.killFeed.forEach((item, index) => {
        ctx.fillStyle = 'rgba(0,0,0,0.5)';
        ctx.roundRect(10, startY + index * 30, 220, 25, 4);
        ctx.fill();
        ctx.fillStyle = item.color;
        ctx.font = 'bold 12px "Fredoka", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(item.text, 20, startY + index * 30 + 17);
    });

    // Powerups Buttons Overlay (Only in play mode)
    if (gameState.status === GameStatus.PLAYING) {
        const powerupY = GAME_HEIGHT - 80;
        const centerX = GAME_WIDTH / 2;
        POWERUPS.forEach((p, idx) => {
             const x = centerX - 150 + idx * 100;
             const canAfford = gameState.coins >= p.cost;
             
             // Draw Button
             ctx.fillStyle = canAfford ? 'rgba(0,0,0,0.7)' : 'rgba(0,0,0,0.3)';
             ctx.strokeStyle = canAfford ? '#fbbf24' : '#555';
             ctx.lineWidth = 3;
             ctx.beginPath();
             ctx.roundRect(x, powerupY, 80, 70, 10);
             ctx.fill();
             ctx.stroke();

             ctx.font = '30px serif';
             ctx.textAlign = 'center';
             ctx.fillText(p.icon, x + 40, powerupY + 35);

             ctx.font = 'bold 12px "Fredoka", sans-serif';
             ctx.fillStyle = canAfford ? '#fbbf24' : '#999';
             ctx.fillText(p.cost.toString(), x + 40, powerupY + 60);

             // Click detection helper area
        });
    }

    // Floating Text
    state.floatingTexts.forEach(ft => {
      ctx.save();
      ctx.translate(ft.x, ft.y);
      const scale = Math.max(0, ft.scale);
      ctx.scale(scale, scale);
      ctx.fillStyle = ft.color;
      ctx.strokeStyle = 'black';
      ctx.lineWidth = 4;
      ctx.font = '900 28px "Fredoka", sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeText(ft.text, 0, 0);
      ctx.fillText(ft.text, 0, 0);
      ctx.restore();
    });

    ctx.restore(); 

  }, [currentAuntySkin, currentChappalSkin, gameState.coins, gameState.status, gameState.activePowerup, gameState.wave]);

  const loop = useCallback((time: number) => {
    update(time);
    draw();
    requestRef.current = requestAnimationFrame(loop);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(requestRef.current);
  }, [loop]);

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState.status !== GameStatus.PLAYING) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const x = (e.clientX - rect.left) * scaleX;
    entitiesRef.current.aunty.targetX = x;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (gameState.status !== GameStatus.PLAYING) return;
    const canvas = canvasRef.current;
    if(!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const scaleX = GAME_WIDTH / rect.width;
    const scaleY = GAME_HEIGHT / rect.height;
    const clickX = (e.clientX - rect.left) * scaleX;
    const clickY = (e.clientY - rect.top) * scaleY;

    // Check Powerup Click
    const powerupY = GAME_HEIGHT - 80;
    const centerX = GAME_WIDTH / 2;
    let clickedPowerup = false;
    
    POWERUPS.forEach((p, idx) => {
         const x = centerX - 150 + idx * 100;
         if (clickX > x && clickX < x + 80 && clickY > powerupY && clickY < powerupY + 70) {
             onUsePowerup(p.id);
             clickedPowerup = true;
         }
    });

    if (clickedPowerup) return;

    // Regular Throw
    const state = entitiesRef.current;
    const dx = clickX - state.aunty.x;
    const vx = dx * 0.055; 

    state.chappals.push({
      id: Math.random().toString(),
      x: state.aunty.x, 
      y: state.aunty.y - 60, 
      z: 0, 
      vx: vx,
      vz: THROW_SPEED_Z, 
      width: CHAPPAL_SIZE,
      height: CHAPPAL_SIZE,
      scale: 1,
      color: 'brown',
      emoji: currentChappalSkin.emoji,
      rotation: 0,
      rotationalSpeed: 15,
      arcHeight: 60,
      vArc: 14,
      trail: [],
      isGhost: false
    });
    
    playThrowSound();
  };
  
  // New Game Reset Logic
  useEffect(() => {
    if (gameState.status === GameStatus.PLAYING && gameState.score === 0 && gameState.wave === 1) {
         // Full reset
         entitiesRef.current.dudes = [];
         entitiesRef.current.chappals = [];
         entitiesRef.current.particles = [];
         entitiesRef.current.floatingTexts = [];
         entitiesRef.current.killFeed = [];
         entitiesRef.current.shake = 0;
         entitiesRef.current.lastComboTime = 0;
         entitiesRef.current.wave = {
             current: 1,
             state: 'COOLDOWN',
             enemiesRemainingToSpawn: 0,
             spawnTimer: 0,
             cooldownTimer: 100,
             totalEnemiesInWave: 0
         };
    } else if (gameState.status === GameStatus.PLAYING) {
        // Just resumed/revived, clear nearby enemies but keep score
        entitiesRef.current.dudes = entitiesRef.current.dudes.filter(d => d.z > 0.5); 
    }
  }, [gameState.status, gameState.score, gameState.wave]);

  return (
    <canvas
      ref={canvasRef}
      width={GAME_WIDTH}
      height={GAME_HEIGHT}
      className="w-full h-full object-contain cursor-crosshair touch-none rounded-lg"
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
    />
  );
};

export default GameCanvas;
