// Cyberpunk Pong 3D - Complete Audio Integration System

// Import all audio modules
// Note: In a real implementation, these would be proper ES6 imports
// import { CyberpunkAudioEngine, SpatialAudioSource } from './cyberpunk_audio_engine.js';
// import { CyberpunkAmbientEngine, UIAudioManager } from './cyberpunk_ambient_audio.js';
// import { AudioVisualSync, AdaptiveAudioController } from './cyberpunk_audio_sync.js';

class CyberpunkPong3DAudio {
  constructor(gameInstance) {
    this.game = gameInstance;
    this.isInitialized = false;
    this.isEnabled = true;
    
    // Core audio systems
    this.engine = null;
    this.ambientEngine = null;
    this.uiAudio = null;
    this.audioVisualSync = null;
    this.adaptiveController = null;
    
    // Audio managers
    this.ballSynthesizer = null;
    this.impactManager = null;
    this.powerUpEffects = null;
    
    // Game object audio tracking
    this.gameObjectAudio = {
      ball: null,
      playerPaddle: null,
      aiPaddle: null,
      powerUps: new Map(),
      particles: new Map()
    };
    
    // Audio state management
    this.audioState = {
      masterVolume: 0.8,
      musicVolume: 0.6,
      sfxVolume: 0.9,
      ambientVolume: 0.7,
      uiVolume: 0.8,
      muted: false
    };
    
    // Performance tracking
    this.performanceStats = {
      activeSources: 0,
      totalSoundsPlayed: 0,
      lastFrameRate: 60,
      audioLatency: 0
    };
    
    this.setupEventListeners();
  }
  
  async initialize() {
    try {
      // Initialize core audio engine
      this.engine = new CyberpunkAudioEngine();
      
      // Wait for audio context to be ready
      if (this.engine.audioContext.state === 'suspended') {
        // Show user prompt for audio activation
        this.showAudioActivationPrompt();
        return false;
      }
      
      await this.initializeAudioSystems();
      await this.loadAudioAssets();
      this.startAudioSystems();
      
      this.isInitialized = true;
      console.log('Cyberpunk Pong 3D Audio System Initialized');
      return true;
      
    } catch (error) {
      console.error('Audio initialization failed:', error);
      this.fallbackToSilentMode();
      return false;
    }
  }
  
  showAudioActivationPrompt() {
    // Create UI prompt for user to enable audio
    const audioPrompt = document.createElement('div');
    audioPrompt.id = 'audio-activation-prompt';
    audioPrompt.style.cssText = `
      position: fixed;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      background: linear-gradient(135deg, #000, #001a33);
      border: 2px solid #00ffff;
      padding: 20px;
      border-radius: 10px;
      color: #00ffff;
      font-family: 'Orbitron', monospace;
      text-align: center;
      z-index: 1000;
      box-shadow: 0 0 20px #00ffff;
    `;
    
    audioPrompt.innerHTML = `
      <h3>🎵 AUDIO SYSTEM ACTIVATION</h3>
      <p>Click to enable immersive 3D audio</p>
      <button id="enable-audio-btn" style="
        background: #00ffff;
        color: #000;
        border: none;
        padding: 10px 20px;
        font-family: 'Orbitron', monospace;
        font-weight: bold;
        border-radius: 5px;
        cursor: pointer;
      ">ACTIVATE AUDIO</button>
    `;
    
    document.body.appendChild(audioPrompt);
    
    document.getElementById('enable-audio-btn').addEventListener('click', async () => {
      await this.engine.audioContext.resume();
      document.body.removeChild(audioPrompt);
      await this.initialize();
    });
  }
  
  async initializeAudioSystems() {
    // Initialize all audio subsystems
    this.ambientEngine = new CyberpunkAmbientEngine(this.engine);
    this.uiAudio = new UIAudioManager(this.engine);
    
    // Initialize specialized audio managers
    this.ballSynthesizer = new BallAudioSynthesizer(this.engine);
    this.impactManager = new ImpactAudioManager(this.engine);
    this.powerUpEffects = new PowerUpAudioEffects(this.engine);
    
    // Initialize sync and adaptive systems
    this.audioVisualSync = new AudioVisualSync(this.engine, this.game?.visualSystem);
    this.adaptiveController = new AdaptiveAudioController(this.engine, this.game);
    
    console.log('Audio subsystems initialized');
  }
  
  async loadAudioAssets() {
    // In a real implementation, this would load audio files
    // For the synthesized approach, we prepare synthesis parameters
    
    const audioAssets = {
      // UI sound definitions
      ui: {
        hover: { type: 'synthesis', preset: 'ui_hover' },
        click: { type: 'synthesis', preset: 'ui_click' },
        score: { type: 'synthesis', preset: 'ui_score' },
        warning: { type: 'synthesis', preset: 'ui_warning' }
      },
      
      // Power-up sound definitions
      powerUps: {
        plasmaCharge: { type: 'synthesis', preset: 'plasma_burst' },
        timeDilation: { type: 'synthesis', preset: 'time_warp' },
        multiBall: { type: 'synthesis', preset: 'ball_split' },
        shield: { type: 'synthesis', preset: 'energy_shield' }
      },
      
      // Impact sound definitions
      impacts: {
        paddle_soft: { type: 'synthesis', preset: 'paddle_soft' },
        paddle_hard: { type: 'synthesis', preset: 'paddle_hard' },
        wall_metal: { type: 'synthesis', preset: 'wall_metal' },
        wall_energy: { type: 'synthesis', preset: 'wall_energy' }
      }
    };
    
    // Store audio asset references
    this.audioAssets = audioAssets;
    console.log('Audio assets loaded');
  }
  
  startAudioSystems() {
    // Start ambient audio
    this.ambientEngine.start();
    
    // Start ball movement synthesis
    this.ballSynthesizer.start();
    
    // Apply initial volume settings
    this.applyVolumeSettings();
    
    console.log('Audio systems started');
  }
  
  // Main update loop - call every frame
  update(gameState) {
    if (!this.isInitialized || !this.isEnabled) return;
    
    try {
      // Update listener position based on player perspective
      this.updateListener(gameState);
      
      // Update ball audio
      this.updateBallAudio(gameState);
      
      // Update ambient layers
      this.ambientEngine.updateAmbience(gameState);
      
      // Update audio-visual synchronization
      this.audioVisualSync.update();
      
      // Adaptive performance adjustment
      this.adaptiveController.updateAdaptiveSettings();
      
      // Update performance statistics
      this.updatePerformanceStats();
      
    } catch (error) {
      console.error('Audio update error:', error);
    }
  }
  
  updateListener(gameState) {
    if (!gameState.playerPaddle) return;
    
    const paddle = gameState.playerPaddle;
    const position = paddle.position;
    const rotation = paddle.rotation;
    
    // Calculate forward vector from paddle rotation
    const forward = {
      x: Math.sin(rotation.y || 0),
      y: 0,
      z: -Math.cos(rotation.y || 0)
    };
    
    // Update 3D audio listener
    this.engine.updateListenerPosition(
      position.x || 0,
      position.y || 0,
      position.z || 0,
      forward.x,
      forward.y,
      forward.z
    );
  }
  
  updateBallAudio(gameState) {
    if (!gameState.ball) return;
    
    const ball = gameState.ball;
    
    // Update ball movement synthesis
    this.ballSynthesizer.updateMovement(
      ball.position,
      ball.velocity
    );
    
    // Update ball spatial audio if it exists
    if (this.gameObjectAudio.ball) {
      this.gameObjectAudio.ball.updatePosition(
        ball.position.x,
        ball.position.y,
        ball.position.z
      );
      
      this.gameObjectAudio.ball.updateVelocity(
        ball.velocity.x,
        ball.velocity.y,
        ball.velocity.z
      );
    }
  }
  
  updatePerformanceStats() {
    this.performanceStats.activeSources = this.engine.activeSounds.length;
    this.performanceStats.lastFrameRate = this.game?.getCurrentFrameRate?.() || 60;
    this.performanceStats.audioLatency = this.engine.audioContext.baseLatency || 0;
  }
  
  // === GAME EVENT HANDLERS ===
  
  onBallPaddleCollision(ballState, paddleState, impactData) {
    if (!this.isInitialized) return;
    
    try {
      // Play impact sound
      this.impactManager.playImpact(
        'paddle',
        ballState.position,
        impactData.velocity,
        impactData.angle
      );
      
      // Trigger arena resonance
      this.ambientEngine.triggerArenaResonance(
        ballState.position,
        impactData.intensity || 0.5
      );
      
      // Add power-up specific effects
      if (ballState.activePowerUps) {
        ballState.activePowerUps.forEach(powerUp => {
          this.addPowerUpImpactEffect(powerUp, ballState.position, impactData);
        });
      }
      
      this.performanceStats.totalSoundsPlayed++;
      
    } catch (error) {
      console.error('Ball-paddle collision audio error:', error);
    }
  }
  
  onBallWallCollision(ballState, wallData, impactData) {
    if (!this.isInitialized) return;
    
    try {
      // Determine wall material for appropriate sound
      const wallType = wallData.material || 'metal';
      
      this.impactManager.playImpact(
        'wall',
        ballState.position,
        impactData.velocity,
        impactData.angle
      );
      
      // Strong arena resonance for wall hits
      this.ambientEngine.triggerArenaResonance(
        ballState.position,
        impactData.intensity * 1.2
      );
      
      this.performanceStats.totalSoundsPlayed++;
      
    } catch (error) {
      console.error('Ball-wall collision audio error:', error);
    }
  }
  
  onPowerUpActivation(type, position, intensity = 1.0) {
    if (!this.isInitialized) return;
    
    try {
      // Play power-up activation sound
      const spatialSource = this.powerUpEffects.activatePowerUp(type, position);
      
      // Store reference for ongoing effects
      if (spatialSource) {
        this.gameObjectAudio.powerUps.set(type, spatialSource);
      }
      
      // Apply global audio effects for certain power-ups
      switch (type) {
        case 'timeDilation':
          this.powerUpEffects.activateTimeDilation();
          break;
          
        case 'plasmaCharge':
          this.activatePlasmaChargeAudio(position);
          break;
          
        case 'multiBall':
          this.activateMultiBallAudio(position);
          break;
      }
      
      // Update visual sync
      this.audioVisualSync.mapPowerUpToVisuals(type, intensity);
      
      this.performanceStats.totalSoundsPlayed++;
      
    } catch (error) {
      console.error('Power-up activation audio error:', error);
    }
  }
  
  onPowerUpDeactivation(type) {
    if (!this.isInitialized) return;
    
    try {
      // Stop ongoing power-up effects
      const spatialSource = this.gameObjectAudio.powerUps.get(type);
      if (spatialSource) {
        spatialSource.stop();
        this.gameObjectAudio.powerUps.delete(type);
      }
      
      // Remove global effects
      switch (type) {
        case 'timeDilation':
          this.powerUpEffects.deactivateTimeDilation();
          break;
      }
      
    } catch (error) {
      console.error('Power-up deactivation audio error:', error);
    }
  }
  
  onScoreEvent(scoreData) {
    if (!this.isInitialized) return;
    
    try {
      // Play score sound with intensity based on points
      this.uiAudio.playScoreSound(scoreData.points, scoreData.multiplier);
      
      // Play combo sound if applicable
      if (scoreData.combo && scoreData.combo > 1) {
        this.uiAudio.playComboSound(scoreData.combo);
      }
      
      this.performanceStats.totalSoundsPlayed++;
      
    } catch (error) {
      console.error('Score event audio error:', error);
    }
  }
  
  onUIInteraction(interactionType, element) {
    if (!this.isInitialized) return;
    
    try {
      switch (interactionType) {
        case 'hover':
          this.uiAudio.playHoverSound();
          break;
          
        case 'click':
          this.uiAudio.playClickSound();
          break;
          
        case 'warning':
          this.uiAudio.playWarningSound();
          break;
      }
      
      this.performanceStats.totalSoundsPlayed++;
      
    } catch (error) {
      console.error('UI interaction audio error:', error);
    }
  }
  
  onDifficultyChange(newLevel, oldLevel) {
    if (!this.isInitialized) return;
    
    try {
      // Adjust ambient intensity for difficulty
      this.ambientEngine.setLayerVolume(
        'industrial_drone',
        0.4 + (newLevel - 1) * 0.1
      );
      
      // Adjust adaptive controller for new difficulty
      this.adaptiveController.setDifficultyLevel(newLevel);
      
    } catch (error) {
      console.error('Difficulty change audio error:', error);
    }
  }
  
  // === SPECIALIZED POWER-UP AUDIO ===
  
  activatePlasmaChargeAudio(position) {
    // Continuous electrical crackling for plasma charge
    const crackling = this.powerUpEffects.activatePlasmaCharge(position);
    
    // Store for position updates
    this.gameObjectAudio.powerUps.set('plasmaCharge_loop', crackling);
    
    return crackling;
  }
  
  activateMultiBallAudio(position) {
    // Create harmonic sequence for multi-ball
    const frequencies = [440, 554.37, 659.25]; // A4, C#5, E5
    const spatialSources = [];
    
    frequencies.forEach((freq, index) => {
      const source = new SpatialAudioSource(this.engine, null, position);
      
      // Create oscillator for this ball's tone
      const oscillator = this.engine.audioContext.createOscillator();
      const envelope = this.engine.audioContext.createGain();
      
      oscillator.frequency.value = freq;
      oscillator.type = 'sine';
      
      envelope.gain.setValueAtTime(0.3, this.engine.audioContext.currentTime);
      
      oscillator.connect(envelope);
      envelope.connect(source.gainNode);
      
      oscillator.start();
      
      spatialSources.push({ source, oscillator, envelope });
    });
    
    this.gameObjectAudio.powerUps.set('multiBall_tones', spatialSources);
    
    return spatialSources;
  }
  
  addPowerUpImpactEffect(powerUpType, position, impactData) {
    switch (powerUpType) {
      case 'plasmaCharge':
        // Electric burst on impact
        this.powerUpEffects.activatePlasmaCharge(position);
        break;
        
      case 'timeDilation':
        // Temporal distortion effect
        this.addTemporalDistortionEffect(impactData.intensity);
        break;
    }
  }
  
  addTemporalDistortionEffect(intensity) {
    // Brief pitch-drop effect
    const duration = 0.2;
    const currentTime = this.engine.audioContext.currentTime;
    
    // Temporarily reduce pitch of all audio
    this.engine.masterGain.gain.setTargetAtTime(
      0.8,
      currentTime,
      0.05
    );
    
    this.engine.masterGain.gain.setTargetAtTime(
      1.0,
      currentTime + duration,
      0.1
    );
  }
  
  // === VOLUME AND SETTINGS CONTROL ===
  
  setMasterVolume(volume) {
    this.audioState.masterVolume = Math.max(0, Math.min(1, volume));
    this.applyVolumeSettings();
  }
  
  setSFXVolume(volume) {
    this.audioState.sfxVolume = Math.max(0, Math.min(1, volume));
    this.applyVolumeSettings();
  }
  
  setAmbientVolume(volume) {
    this.audioState.ambientVolume = Math.max(0, Math.min(1, volume));
    this.applyVolumeSettings();
  }
  
  setUIVolume(volume) {
    this.audioState.uiVolume = Math.max(0, Math.min(1, volume));
    this.applyVolumeSettings();
  }
  
  applyVolumeSettings() {
    if (!this.isInitialized) return;
    
    const masterVolume = this.audioState.muted ? 0 : this.audioState.masterVolume;
    
    // Apply master volume
    this.engine.masterGain.gain.setTargetAtTime(
      masterVolume,
      this.engine.audioContext.currentTime,
      0.1
    );
    
    // Apply specific volumes to subsystems
    if (this.ambientEngine?.masterAmbientGain) {
      this.ambientEngine.masterAmbientGain.gain.setTargetAtTime(
        masterVolume * this.audioState.ambientVolume,
        this.engine.audioContext.currentTime,
        0.1
      );
    }
    
    if (this.uiAudio?.uiGain) {
      this.uiAudio.uiGain.gain.setTargetAtTime(
        masterVolume * this.audioState.uiVolume,
        this.engine.audioContext.currentTime,
        0.1
      );
    }
  }
  
  toggleMute() {
    this.audioState.muted = !this.audioState.muted;
    this.applyVolumeSettings();
    return this.audioState.muted;
  }
  
  // === DEBUG AND MONITORING ===
  
  getAudioDebugInfo() {
    return {
      initialized: this.isInitialized,
      enabled: this.isEnabled,
      audioContext: {
        state: this.engine?.audioContext?.state,
        sampleRate: this.engine?.audioContext?.sampleRate,
        baseLatency: this.engine?.audioContext?.baseLatency
      },
      performance: this.performanceStats,
      audioState: this.audioState,
      adaptiveSettings: this.adaptiveController?.getPerformanceReport(),
      spectrumData: this.audioVisualSync?.getSpectrumData()
    };
  }
  
  enableDebugMode() {
    // Add visual spectrum analyzer
    this.createSpectrumVisualization();
    
    // Log performance metrics
    setInterval(() => {
      console.log('Audio Performance:', this.getAudioDebugInfo().performance);
    }, 5000);
  }
  
  createSpectrumVisualization() {
    // Create canvas for spectrum visualization
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 200;
    canvas.style.cssText = `
      position: fixed;
      bottom: 10px;
      right: 10px;
      z-index: 1000;
      border: 1px solid #00ffff;
      background: rgba(0,0,0,0.8);
    `;
    
    document.body.appendChild(canvas);
    const ctx = canvas.getContext('2d');
    
    // Render spectrum in real-time
    const renderSpectrum = () => {
      if (this.audioVisualSync) {
        const spectrum = this.audioVisualSync.getSpectrumData();
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#00ffff';
        
        const barWidth = canvas.width / spectrum.frequencyData.length;
        
        spectrum.frequencyData.forEach((value, index) => {
          const height = (value / 255) * canvas.height;
          ctx.fillRect(index * barWidth, canvas.height - height, barWidth, height);
        });
      }
      
      requestAnimationFrame(renderSpectrum);
    };
    
    renderSpectrum();
  }
  
  // === CLEANUP ===
  
  destroy() {
    if (!this.isInitialized) return;
    
    try {
      // Stop all audio systems
      this.ambientEngine?.stop();
      this.ballSynthesizer?.stop();
      
      // Stop all active sounds
      this.engine.activeSounds.forEach(sound => {
        try {
          sound.stop();
        } catch (e) {
          // Ignore errors during cleanup
        }
      });
      
      // Close audio context
      this.engine.audioContext.close();
      
      this.isInitialized = false;
      console.log('Cyberpunk Pong 3D Audio System Destroyed');
      
    } catch (error) {
      console.error('Audio destruction error:', error);
    }
  }
  
  fallbackToSilentMode() {
    this.isEnabled = false;
    console.log('Audio system disabled - running in silent mode');
  }
  
  setupEventListeners() {
    // Listen for page visibility changes
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.setMasterVolume(0.1); // Reduce volume when tab hidden
      } else {
        this.setMasterVolume(this.audioState.masterVolume);
      }
    });
    
    // Handle audio context interruptions
    if (this.engine?.audioContext) {
      this.engine.audioContext.addEventListener('statechange', () => {
        if (this.engine.audioContext.state === 'suspended') {
          console.log('Audio context suspended');
        } else if (this.engine.audioContext.state === 'running') {
          console.log('Audio context resumed');
        }
      });
    }
  }
}

// Export main audio system
if (typeof module !== 'undefined') {
  module.exports = CyberpunkPong3DAudio;
}

// Global initialization helper
window.initializeCyberpunkAudio = function(gameInstance) {
  return new CyberpunkPong3DAudio(gameInstance);
};