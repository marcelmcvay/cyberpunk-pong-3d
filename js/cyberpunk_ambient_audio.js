// Cyberpunk Pong 3D - Ambient Audio System

class CyberpunkAmbientEngine {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.layers = new Map();
    this.isActive = false;
    this.masterAmbientGain = audioEngine.audioContext.createGain();
    this.masterAmbientGain.connect(audioEngine.masterGain);
    this.masterAmbientGain.gain.value = 0.6; // Ambient mix level
    
    this.setupAmbientLayers();
  }
  
  setupAmbientLayers() {
    this.createIndustrialDroneLayer();
    this.createDataStreamLayer();
    this.createHolographicUILayer();
    this.createArenaResonanceLayer();
  }
  
  createIndustrialDroneLayer() {
    const layer = {
      name: 'industrial_drone',
      oscillators: [],
      gainNodes: [],
      active: false
    };
    
    // Create low-frequency drone oscillators
    const frequencies = [55, 110, 165]; // Sub bass, fundamental, harmonic
    const waveforms = ['sine', 'triangle', 'sawtooth'];
    const amplitudes = [0.3, 0.2, 0.15];
    
    frequencies.forEach((freq, index) => {
      const oscillator = this.audioEngine.audioContext.createOscillator();
      const gainNode = this.audioEngine.audioContext.createGain();
      const lfoGain = this.audioEngine.audioContext.createGain();
      const lfo = this.audioEngine.audioContext.createOscillator();
      
      // Configure main oscillator
      oscillator.type = waveforms[index];
      oscillator.frequency.value = freq;
      
      // Configure LFO for slow amplitude modulation
      lfo.type = 'sine';
      lfo.frequency.value = 0.1 + index * 0.05; // Slightly different rates
      lfoGain.gain.value = amplitudes[index] * 0.1; // 10% modulation depth
      
      // Configure gain
      gainNode.gain.value = amplitudes[index];
      
      // Connect LFO to gain modulation
      lfo.connect(lfoGain);
      lfoGain.connect(gainNode.gain);
      
      // Connect main audio path
      oscillator.connect(gainNode);
      gainNode.connect(this.masterAmbientGain);
      
      layer.oscillators.push(oscillator);
      layer.oscillators.push(lfo);
      layer.gainNodes.push(gainNode);
    });
    
    this.layers.set('industrial_drone', layer);
  }
  
  createDataStreamLayer() {
    const layer = {
      name: 'data_streams',
      processors: [],
      gainNode: this.audioEngine.audioContext.createGain(),
      active: false
    };
    
    // Create granular synthesis for data stream sounds
    layer.gainNode.gain.value = 0.25;
    layer.gainNode.connect(this.masterAmbientGain);
    
    // Create multiple grain generators
    for (let i = 0; i < 5; i++) {
      const grainGenerator = this.createGrainGenerator();
      grainGenerator.connect(layer.gainNode);
      layer.processors.push(grainGenerator);
    }
    
    this.layers.set('data_streams', layer);
  }
  
  createGrainGenerator() {
    // Create a granular synthesis grain
    const grainContainer = this.audioEngine.audioContext.createGain();
    grainContainer.gain.value = 0.2;
    
    // Schedule periodic grain generation
    const scheduleGrain = () => {
      const oscillator = this.audioEngine.audioContext.createOscillator();
      const envelope = this.audioEngine.audioContext.createGain();
      const filter = this.audioEngine.audioContext.createBiquadFilter();
      
      // Random frequency in data stream range
      const frequency = 1000 + Math.random() * 2000;
      oscillator.frequency.value = frequency;
      oscillator.type = 'square';
      
      // Configure filter
      filter.type = 'bandpass';
      filter.frequency.value = frequency;
      filter.Q.value = 8;
      
      // Configure envelope
      const now = this.audioEngine.audioContext.currentTime;
      const grainDuration = 0.02 + Math.random() * 0.03; // 20-50ms grains
      
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(0.5, now + grainDuration * 0.1);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + grainDuration);
      
      // Connect and schedule
      oscillator.connect(filter);
      filter.connect(envelope);
      envelope.connect(grainContainer);
      
      oscillator.start(now);
      oscillator.stop(now + grainDuration);
      
      // Schedule next grain
      const nextGrainTime = 0.1 + Math.random() * 0.2; // 100-300ms intervals
      setTimeout(scheduleGrain, nextGrainTime * 1000);
    };
    
    scheduleGrain();
    return grainContainer;
  }
  
  createHolographicUILayer() {
    const layer = {
      name: 'holographic_ui',
      particles: [],
      gainNode: this.audioEngine.audioContext.createGain(),
      active: false
    };
    
    layer.gainNode.gain.value = 0.2;
    layer.gainNode.connect(this.masterAmbientGain);
    
    // Create particle-like UI atmosphere
    this.scheduleUIParticles(layer);
    
    this.layers.set('holographic_ui', layer);
  }
  
  scheduleUIParticles(layer) {
    const createParticle = () => {
      const oscillator = this.audioEngine.audioContext.createOscillator();
      const envelope = this.audioEngine.audioContext.createGain();
      const panner = this.audioEngine.audioContext.createStereoPanner();
      
      // High frequency UI sounds
      oscillator.frequency.value = 2000 + Math.random() * 4000;
      oscillator.type = 'sine';
      
      // Random stereo positioning
      panner.pan.value = (Math.random() - 0.5) * 0.6; // -0.3 to 0.3
      
      // Quick ping envelope
      const now = this.audioEngine.audioContext.currentTime;
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(0.3, now + 0.001);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      
      // Connect
      oscillator.connect(envelope);
      envelope.connect(panner);
      panner.connect(layer.gainNode);
      
      oscillator.start(now);
      oscillator.stop(now + 0.1);
      
      // Schedule next particle
      const nextTime = 2 + Math.random() * 8; // 2-10 second intervals
      setTimeout(createParticle, nextTime * 1000);
    };
    
    createParticle();
  }
  
  createArenaResonanceLayer() {
    const layer = {
      name: 'arena_resonance',
      convolver: this.audioEngine.audioContext.createConvolver(),
      gainNode: this.audioEngine.audioContext.createGain(),
      excitationSource: null,
      active: false
    };
    
    // Create arena impulse response
    this.createArenaImpulseResponse(layer);
    
    layer.gainNode.gain.value = 0.3;
    layer.convolver.connect(layer.gainNode);
    layer.gainNode.connect(this.masterAmbientGain);
    
    this.layers.set('arena_resonance', layer);
  }
  
  createArenaImpulseResponse(layer) {
    // Create impulse response simulating metallic grid arena
    const length = this.audioEngine.audioContext.sampleRate * 3; // 3 seconds
    const impulse = this.audioEngine.audioContext.createBuffer(2, length, this.audioEngine.audioContext.sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      
      for (let i = 0; i < length; i++) {
        // Create metallic resonance with multiple decay rates
        const t = i / this.audioEngine.audioContext.sampleRate;
        
        // Multiple resonant frequencies for metallic character
        const resonance1 = Math.sin(2 * Math.PI * 440 * t) * Math.exp(-t * 2);
        const resonance2 = Math.sin(2 * Math.PI * 880 * t) * Math.exp(-t * 4);
        const resonance3 = Math.sin(2 * Math.PI * 1320 * t) * Math.exp(-t * 6);
        
        // Add some noise for realism
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 8) * 0.1;
        
        channelData[i] = (resonance1 + resonance2 * 0.5 + resonance3 * 0.3 + noise) * 0.2;
      }
    }
    
    layer.convolver.buffer = impulse;
  }
  
  start() {
    if (this.isActive) return;
    
    // Start all oscillator-based layers
    this.layers.forEach(layer => {
      if (layer.oscillators) {
        layer.oscillators.forEach(osc => {
          try {
            osc.start();
          } catch (e) {
            // Oscillator might already be started
          }
        });
        layer.active = true;
      }
    });
    
    this.isActive = true;
  }
  
  stop() {
    if (!this.isActive) return;
    
    this.layers.forEach(layer => {
      if (layer.oscillators) {
        layer.oscillators.forEach(osc => {
          try {
            osc.stop();
          } catch (e) {
            // Oscillator might already be stopped
          }
        });
        layer.active = false;
      }
    });
    
    this.isActive = false;
  }
  
  updateAmbience(gameState) {
    if (!this.isActive) return;
    
    const intensity = this.calculateIntensity(gameState);
    const difficulty = gameState.difficultyLevel || 1;
    
    this.updateDataStreamIntensity(intensity);
    this.updateHolographicUI(gameState);
    this.updateArenaResonance(difficulty);
  }
  
  calculateIntensity(gameState) {
    let intensity = 0;
    
    if (gameState.ball) {
      const velocity = gameState.ball.velocity;
      const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z);
      intensity += Math.min(speed / 15, 1.0) * 0.5;
    }
    
    if (gameState.comboMultiplier) {
      intensity += Math.min(gameState.comboMultiplier / 5, 1.0) * 0.3;
    }
    
    if (gameState.activePowerUps) {
      intensity += gameState.activePowerUps.length * 0.2;
    }
    
    return Math.min(intensity, 1.0);
  }
  
  updateDataStreamIntensity(intensity) {
    const dataLayer = this.layers.get('data_streams');
    if (dataLayer && dataLayer.gainNode) {
      const targetVolume = 0.25 + intensity * 0.2;
      dataLayer.gainNode.gain.setTargetAtTime(
        targetVolume,
        this.audioEngine.audioContext.currentTime,
        0.5
      );
    }
  }
  
  updateHolographicUI(gameState) {
    const uiLayer = this.layers.get('holographic_ui');
    if (uiLayer && uiLayer.gainNode) {
      const powerUpActive = gameState.activePowerUps && gameState.activePowerUps.length > 0;
      const targetVolume = powerUpActive ? 0.4 : 0.2;
      
      uiLayer.gainNode.gain.setTargetAtTime(
        targetVolume,
        this.audioEngine.audioContext.currentTime,
        0.3
      );
    }
  }
  
  updateArenaResonance(difficulty) {
    const arenaLayer = this.layers.get('arena_resonance');
    if (arenaLayer && arenaLayer.gainNode) {
      const targetVolume = 0.2 + (difficulty - 1) * 0.1;
      arenaLayer.gainNode.gain.setTargetAtTime(
        targetVolume,
        this.audioEngine.audioContext.currentTime,
        1.0
      );
    }
  }
  
  setLayerVolume(layerName, volume) {
    const layer = this.layers.get(layerName);
    if (layer && layer.gainNode) {
      layer.gainNode.gain.setTargetAtTime(
        volume,
        this.audioEngine.audioContext.currentTime,
        0.2
      );
    }
  }
  
  triggerArenaResonance(impactPosition, impactIntensity) {
    // Trigger arena resonance from ball impacts
    const arenaLayer = this.layers.get('arena_resonance');
    if (arenaLayer && arenaLayer.convolver) {
      // Create impulse to excite the arena resonance
      const impulseNode = this.audioEngine.audioContext.createBufferSource();
      const impulseGain = this.audioEngine.audioContext.createGain();
      
      // Create short impulse buffer
      const impulseBuffer = this.audioEngine.audioContext.createBuffer(
        1, 
        this.audioEngine.audioContext.sampleRate * 0.001, // 1ms impulse
        this.audioEngine.audioContext.sampleRate
      );
      
      const impulseData = impulseBuffer.getChannelData(0);
      for (let i = 0; i < impulseData.length; i++) {
        impulseData[i] = (Math.random() * 2 - 1) * impactIntensity;
      }
      
      impulseNode.buffer = impulseBuffer;
      impulseGain.gain.value = impactIntensity * 0.5;
      
      impulseNode.connect(impulseGain);
      impulseGain.connect(arenaLayer.convolver);
      
      impulseNode.start();
    }
  }
}

// UI Audio Manager
class UIAudioManager {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.uiGain = audioEngine.audioContext.createGain();
    this.uiGain.connect(audioEngine.masterGain);
    this.uiGain.gain.value = 0.7; // UI audio level
  }
  
  playHoverSound() {
    const oscillator = this.audioEngine.audioContext.createOscillator();
    const envelope = this.audioEngine.audioContext.createGain();
    const filter = this.audioEngine.audioContext.createBiquadFilter();
    
    // Configure harmonic ping
    oscillator.frequency.value = 800;
    oscillator.type = 'sine';
    
    filter.type = 'bandpass';
    filter.frequency.value = 800;
    filter.Q.value = 4;
    
    // Quick envelope
    const now = this.audioEngine.audioContext.currentTime;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(0.3, now + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    
    // Connect and play
    oscillator.connect(filter);
    filter.connect(envelope);
    envelope.connect(this.uiGain);
    
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }
  
  playClickSound() {
    const oscillator = this.audioEngine.audioContext.createOscillator();
    const envelope = this.audioEngine.audioContext.createGain();
    const bitcrusher = this.audioEngine.audioContext.createWaveShaper();
    
    // Digital blip
    oscillator.frequency.value = 1200;
    oscillator.type = 'square';
    
    // Create bitcrush curve
    const samples = 512;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i - samples / 2) / (samples / 2);
      curve[i] = Math.sign(x) * Math.pow(Math.abs(x), 0.8) * 0.8;
    }
    bitcrusher.curve = curve;
    
    // Sharp decay envelope
    const now = this.audioEngine.audioContext.currentTime;
    envelope.gain.setValueAtTime(0, now);
    envelope.gain.linearRampToValueAtTime(0.5, now + 0.001);
    envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    
    // Connect and play
    oscillator.connect(bitcrusher);
    bitcrusher.connect(envelope);
    envelope.connect(this.uiGain);
    
    oscillator.start(now);
    oscillator.stop(now + 0.05);
  }
  
  playScoreSound(points, multiplier = 1) {
    // Success chime - major triad
    const frequencies = [523.25, 659.25, 783.99]; // C5, E5, G5
    const now = this.audioEngine.audioContext.currentTime;
    
    frequencies.forEach((freq, index) => {
      const oscillator = this.audioEngine.audioContext.createOscillator();
      const envelope = this.audioEngine.audioContext.createGain();
      
      oscillator.frequency.value = freq * multiplier; // Pitch higher for higher multipliers
      oscillator.type = 'sine';
      
      // Bell-like envelope
      envelope.gain.setValueAtTime(0, now);
      envelope.gain.linearRampToValueAtTime(0.3, now + 0.01);
      envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
      
      oscillator.connect(envelope);
      envelope.connect(this.uiGain);
      
      oscillator.start(now + index * 0.02); // Slight stagger
      oscillator.stop(now + 0.5);
    });
  }
  
  playComboSound(comboLevel) {
    // Ascending sequence for combos
    const baseFreq = 440; // A4
    const steps = Math.min(comboLevel, 8); // Max 8 steps
    
    for (let i = 0; i < steps; i++) {
      setTimeout(() => {
        const oscillator = this.audioEngine.audioContext.createOscillator();
        const envelope = this.audioEngine.audioContext.createGain();
        
        // Ascending chromatic scale
        const freq = baseFreq * Math.pow(2, i / 12);
        oscillator.frequency.value = freq;
        oscillator.type = 'triangle';
        
        const now = this.audioEngine.audioContext.currentTime;
        envelope.gain.setValueAtTime(0, now);
        envelope.gain.linearRampToValueAtTime(0.2, now + 0.005);
        envelope.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
        
        oscillator.connect(envelope);
        envelope.connect(this.uiGain);
        
        oscillator.start(now);
        oscillator.stop(now + 0.1);
      }, i * 50); // 50ms between notes
    }
  }
  
  playWarningSound() {
    // Alert sequence
    const pattern = [
      { frequency: 880, duration: 0.1 },   // A5
      { silence: 0.05 },
      { frequency: 880, duration: 0.1 },   // A5
      { silence: 0.05 },
      { frequency: 1108.73, duration: 0.2 } // C#6
    ];
    
    let currentTime = this.audioEngine.audioContext.currentTime;
    
    pattern.forEach(step => {
      if (step.frequency) {
        const oscillator = this.audioEngine.audioContext.createOscillator();
        const envelope = this.audioEngine.audioContext.createGain();
        
        oscillator.frequency.value = step.frequency;
        oscillator.type = 'square';
        
        envelope.gain.setValueAtTime(0.4, currentTime);
        envelope.gain.setValueAtTime(0, currentTime + step.duration);
        
        oscillator.connect(envelope);
        envelope.connect(this.uiGain);
        
        oscillator.start(currentTime);
        oscillator.stop(currentTime + step.duration);
      }
      
      currentTime += step.duration || step.silence;
    });
  }
}

// Export classes
if (typeof module !== 'undefined') {
  module.exports = { CyberpunkAmbientEngine, UIAudioManager };
}