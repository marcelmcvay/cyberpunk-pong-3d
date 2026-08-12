// Cyberpunk Pong 3D - Spatial Audio Engine Implementation

class CyberpunkAudioEngine {
  constructor() {
    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    this.masterGain = this.audioContext.createGain();
    
    // 3D Spatial Setup
    this.listener = this.audioContext.listener;
    this.masterGain.connect(this.audioContext.destination);
    
    // Audio processing chain
    this.convolver = this.audioContext.createConvolver();
    this.compressor = this.audioContext.createDynamicsCompressor();
    this.masterEQ = this.createEQBank();
    
    // Connect processing chain
    this.masterGain.connect(this.masterEQ.input);
    this.masterEQ.output.connect(this.compressor);
    this.compressor.connect(this.convolver);
    this.convolver.connect(this.audioContext.destination);
    
    this.sounds = {};
    this.spatialSources = new Map();
    this.ambientLayers = [];
    this.activeSounds = [];
    
    this.setupCompressor();
    this.loadConvolutionReverb();
  }
  
  setupCompressor() {
    this.compressor.threshold.setValueAtTime(-18, this.audioContext.currentTime);
    this.compressor.knee.setValueAtTime(8, this.audioContext.currentTime);
    this.compressor.ratio.setValueAtTime(4, this.audioContext.currentTime);
    this.compressor.attack.setValueAtTime(0.003, this.audioContext.currentTime);
    this.compressor.release.setValueAtTime(0.1, this.audioContext.currentTime);
  }
  
  async loadConvolutionReverb() {
    // Create artificial reverb impulse for cyberpunk arena
    const length = this.audioContext.sampleRate * 2; // 2 seconds
    const impulse = this.audioContext.createBuffer(2, length, this.audioContext.sampleRate);
    
    for (let channel = 0; channel < 2; channel++) {
      const channelData = impulse.getChannelData(channel);
      for (let i = 0; i < length; i++) {
        const decay = Math.pow(1 - i / length, 2);
        channelData[i] = (Math.random() * 2 - 1) * decay * 0.3;
      }
    }
    
    this.convolver.buffer = impulse;
  }
  
  // Set listener position (player paddle perspective)
  updateListenerPosition(x, y, z, orientationX, orientationY, orientationZ) {
    if (this.listener.positionX) {
      // Modern API
      this.listener.positionX.setValueAtTime(x, this.audioContext.currentTime);
      this.listener.positionY.setValueAtTime(y, this.audioContext.currentTime);
      this.listener.positionZ.setValueAtTime(z, this.audioContext.currentTime);
      
      this.listener.forwardX.setValueAtTime(orientationX, this.audioContext.currentTime);
      this.listener.forwardY.setValueAtTime(orientationY, this.audioContext.currentTime);
      this.listener.forwardZ.setValueAtTime(orientationZ, this.audioContext.currentTime);
    } else {
      // Legacy API
      this.listener.setPosition(x, y, z);
      this.listener.setOrientation(orientationX, orientationY, orientationZ, 0, 1, 0);
    }
  }
  
  createEQBank() {
    const filters = {
      low: this.audioContext.createBiquadFilter(),
      mid: this.audioContext.createBiquadFilter(),
      high: this.audioContext.createBiquadFilter()
    };
    
    filters.low.type = 'lowshelf';
    filters.low.frequency.value = 200;
    filters.mid.type = 'peaking';
    filters.mid.frequency.value = 1000;
    filters.high.type = 'highshelf';
    filters.high.frequency.value = 3000;
    
    // Chain filters
    filters.low.connect(filters.mid);
    filters.mid.connect(filters.high);
    
    return {
      input: filters.low,
      output: filters.high,
      controls: filters
    };
  }
  
  cullLeastImportantSounds(count) {
    // Remove oldest, lowest priority sounds
    this.activeSounds.sort((a, b) => {
      if (a.priority !== b.priority) return a.priority - b.priority;
      return a.startTime - b.startTime;
    });
    
    for (let i = 0; i < count && i < this.activeSounds.length; i++) {
      this.activeSounds[i].stop();
    }
    
    this.activeSounds = this.activeSounds.slice(count);
  }
}

class SpatialAudioSource {
  constructor(audioEngine, soundBuffer, position = {x: 0, y: 0, z: 0}) {
    this.audioEngine = audioEngine;
    this.position = position;
    this.velocity = {x: 0, y: 0, z: 0};
    this.priority = 0.5; // 0 = lowest, 1 = highest
    this.startTime = audioEngine.audioContext.currentTime;
    
    // Create spatial audio nodes
    this.source = audioEngine.audioContext.createBufferSource();
    this.panner = audioEngine.audioContext.createPanner();
    this.gainNode = audioEngine.audioContext.createGain();
    
    // Configure 3D panner
    this.panner.panningModel = 'HRTF';
    this.panner.distanceModel = 'exponential';
    this.panner.refDistance = 1;
    this.panner.maxDistance = 50;
    this.panner.rolloffFactor = 2;
    this.panner.coneInnerAngle = 360;
    this.panner.coneOuterAngle = 0;
    this.panner.coneOuterGain = 0;
    
    // Connect audio graph
    if (soundBuffer) {
      this.source.buffer = soundBuffer;
      this.source.connect(this.gainNode);
    }
    this.gainNode.connect(this.panner);
    this.panner.connect(audioEngine.masterGain);
    
    this.updatePosition();
    
    // Track in active sounds
    audioEngine.activeSounds.push(this);
  }
  
  updatePosition(x, y, z) {
    if (x !== undefined) {
      this.position.x = x;
      this.position.y = y;
      this.position.z = z;
    }
    
    if (this.panner.positionX) {
      // Modern API
      this.panner.positionX.setValueAtTime(this.position.x, this.audioEngine.audioContext.currentTime);
      this.panner.positionY.setValueAtTime(this.position.y, this.audioEngine.audioContext.currentTime);
      this.panner.positionZ.setValueAtTime(this.position.z, this.audioEngine.audioContext.currentTime);
    } else {
      // Legacy API
      this.panner.setPosition(this.position.x, this.position.y, this.position.z);
    }
  }
  
  updateVelocity(vx, vy, vz) {
    this.velocity = {x: vx, y: vy, z: vz};
    
    if (this.panner.velocityX) {
      this.panner.velocityX.setValueAtTime(vx, this.audioEngine.audioContext.currentTime);
      this.panner.velocityY.setValueAtTime(vy, this.audioEngine.audioContext.currentTime);
      this.panner.velocityZ.setValueAtTime(vz, this.audioEngine.audioContext.currentTime);
    } else if (this.panner.setVelocity) {
      this.panner.setVelocity(vx, vy, vz);
    }
  }
  
  play() {
    this.source.start();
  }
  
  stop() {
    if (this.source) {
      this.source.stop();
      this.source.disconnect();
    }
    
    // Remove from active sounds
    const index = this.audioEngine.activeSounds.indexOf(this);
    if (index > -1) {
      this.audioEngine.activeSounds.splice(index, 1);
    }
  }
  
  setVolume(volume) {
    this.gainNode.gain.setValueAtTime(volume, this.audioEngine.audioContext.currentTime);
  }
  
  setPriority(priority) {
    this.priority = priority;
  }
}

// Ball Movement Audio Synthesizer
class BallAudioSynthesizer {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.isActive = false;
    this.oscillators = [];
    this.noiseGenerator = null;
    this.filterChain = null;
    this.spatialSource = null;
    this.setupSynthesis();
  }
  
  setupSynthesis() {
    // Create movement synthesis chain
    this.noiseGenerator = this.audioEngine.audioContext.createBufferSource();
    this.filterChain = this.audioEngine.audioContext.createBiquadFilter();
    this.envelopeGain = this.audioEngine.audioContext.createGain();
    
    // Configure filter for velocity-based frequency
    this.filterChain.type = 'bandpass';
    this.filterChain.Q.value = 8;
    this.filterChain.frequency.value = 400;
    
    // Create noise buffer
    this.createNoiseBuffer();
    
    // Setup spatial audio source
    this.spatialSource = new SpatialAudioSource(this.audioEngine, null);
    this.spatialSource.setPriority(0.9); // High priority for ball movement
    
    // Connect synthesis chain
    this.noiseGenerator.connect(this.filterChain);
    this.filterChain.connect(this.envelopeGain);
    this.envelopeGain.connect(this.spatialSource.gainNode);
  }
  
  createNoiseBuffer() {
    const bufferSize = this.audioEngine.audioContext.sampleRate * 2; // 2 seconds of noise
    const noiseBuffer = this.audioEngine.audioContext.createBuffer(1, bufferSize, this.audioEngine.audioContext.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    
    this.noiseGenerator.buffer = noiseBuffer;
    this.noiseGenerator.loop = true;
  }
  
  start() {
    if (!this.isActive) {
      this.noiseGenerator.start();
      this.isActive = true;
    }
  }
  
  stop() {
    if (this.isActive) {
      this.noiseGenerator.stop();
      this.isActive = false;
    }
  }
  
  updateMovement(position, velocity) {
    if (!this.isActive) return;
    
    // Update spatial position
    this.spatialSource.updatePosition(position.x, position.y, position.z);
    this.spatialSource.updateVelocity(velocity.x, velocity.y, velocity.z);
    
    // Map velocity to filter frequency (200Hz to 2kHz)
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y + velocity.z * velocity.z);
    const frequency = 200 + Math.min(speed / 10 * 1800, 1800);
    
    this.filterChain.frequency.setTargetAtTime(
      frequency, 
      this.audioEngine.audioContext.currentTime, 
      0.1
    );
    
    // Map velocity to volume
    const volume = Math.min(speed / 15 * 0.3, 0.3);
    this.envelopeGain.gain.setTargetAtTime(
      volume, 
      this.audioEngine.audioContext.currentTime, 
      0.1
    );
  }
}

// Impact Audio Manager
class ImpactAudioManager {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.synthPresets = new Map();
    this.setupImpactSynthesis();
  }
  
  setupImpactSynthesis() {
    // Paddle impact synthesis
    this.synthPresets.set('paddle', {
      oscillators: [
        { frequency: 400, waveform: 'sine', amplitude: 0.8 },
        { frequency: 800, waveform: 'square', amplitude: 0.5 },
        { frequency: 1200, waveform: 'triangle', amplitude: 0.3 },
        { frequency: 2400, waveform: 'sawtooth', amplitude: 0.2 }
      ],
      envelope: { attack: 0.001, decay: 0.1, sustain: 0.0, release: 0.3 },
      effects: {
        bitcrush: 0.1,
        distortion: 0.15
      }
    });
    
    // Wall impact synthesis
    this.synthPresets.set('wall', {
      oscillators: [
        { frequency: 200, waveform: 'sine', amplitude: 0.6 },
        { frequency: 600, waveform: 'triangle', amplitude: 0.4 },
        { frequency: 1800, waveform: 'square', amplitude: 0.2 }
      ],
      envelope: { attack: 0.002, decay: 0.05, sustain: 0.1, release: 1.0 },
      effects: {
        reverb: 0.8,
        delay: { time: 0.15, feedback: 0.4 }
      }
    });
  }
  
  playImpact(type, position, velocity, impactAngle) {
    const preset = this.synthPresets.get(type);
    if (!preset) return null;
    
    // Calculate impact intensity
    const intensity = Math.min(velocity / 10, 1.0);
    const angleFactor = Math.abs(Math.sin(impactAngle));
    
    // Create spatial audio source for this impact
    const spatialImpact = new SpatialAudioSource(this.audioEngine, null, position);
    spatialImpact.setPriority(0.8); // High priority for impacts
    
    // Synthesize impact sound
    this.synthesizeImpact(preset, spatialImpact, intensity * angleFactor);
    
    return spatialImpact;
  }
  
  synthesizeImpact(preset, spatialSource, intensity) {
    const currentTime = this.audioEngine.audioContext.currentTime;
    const duration = preset.envelope.attack + preset.envelope.decay + preset.envelope.release;
    
    preset.oscillators.forEach((oscConfig, index) => {
      // Create oscillator and envelope
      const oscillator = this.audioEngine.audioContext.createOscillator();
      const envelope = this.audioEngine.audioContext.createGain();
      
      oscillator.type = oscConfig.waveform;
      oscillator.frequency.value = oscConfig.frequency;
      
      // Configure envelope
      const amplitude = oscConfig.amplitude * intensity;
      envelope.gain.setValueAtTime(0, currentTime);
      envelope.gain.linearRampToValueAtTime(amplitude, currentTime + preset.envelope.attack);
      envelope.gain.exponentialRampToValueAtTime(amplitude * 0.3, currentTime + preset.envelope.attack + preset.envelope.decay);
      envelope.gain.exponentialRampToValueAtTime(0.001, currentTime + duration);
      
      // Connect and start
      oscillator.connect(envelope);
      envelope.connect(spatialSource.gainNode);
      
      oscillator.start(currentTime);
      oscillator.stop(currentTime + duration);
    });
  }
}

// Power-Up Audio Effects
class PowerUpAudioEffects {
  constructor(audioEngine) {
    this.audioEngine = audioEngine;
    this.activeEffects = new Map();
  }
  
  activatePlasmaCharge(position) {
    // Electrical burst sound
    const spatialSource = new SpatialAudioSource(this.audioEngine, null, position);
    spatialSource.setPriority(0.9);
    
    // Create electrical noise burst
    const noiseBuffer = this.createElectricalNoise();
    const source = this.audioEngine.audioContext.createBufferSource();
    source.buffer = noiseBuffer;
    
    // Apply electrical processing
    const filter = this.audioEngine.audioContext.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 4000;
    filter.Q.value = 12;
    
    const envelope = this.audioEngine.audioContext.createGain();
    envelope.gain.setValueAtTime(0, this.audioEngine.audioContext.currentTime);
    envelope.gain.exponentialRampToValueAtTime(0.5, this.audioEngine.audioContext.currentTime + 0.01);
    envelope.gain.exponentialRampToValueAtTime(0.001, this.audioEngine.audioContext.currentTime + 0.3);
    
    // Connect chain
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(spatialSource.gainNode);
    
    source.start();
    source.stop(this.audioEngine.audioContext.currentTime + 0.3);
    
    return spatialSource;
  }
  
  activateTimeDilation() {
    // Apply global audio processing for time dilation
    const pitchShift = this.audioEngine.audioContext.createScriptProcessor(4096, 2, 2);
    
    // This would normally use a more sophisticated pitch shifting algorithm
    // For simplicity, we'll apply a low-pass filter and reduce gain
    const lowpass = this.audioEngine.audioContext.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.value = 1000;
    lowpass.Q.value = 0.8;
    
    // Store original connections to restore later
    this.activeEffects.set('timeDilation', {
      filter: lowpass,
      originalVolume: this.audioEngine.masterGain.gain.value
    });
    
    // Apply time dilation effects
    this.audioEngine.masterGain.connect(lowpass);
    lowpass.connect(this.audioEngine.audioContext.destination);
    this.audioEngine.masterGain.gain.setValueAtTime(0.7, this.audioEngine.audioContext.currentTime);
  }
  
  deactivateTimeDilation() {
    const effect = this.activeEffects.get('timeDilation');
    if (effect) {
      // Restore normal audio processing
      effect.filter.disconnect();
      this.audioEngine.masterGain.gain.setValueAtTime(effect.originalVolume, this.audioEngine.audioContext.currentTime);
      this.activeEffects.delete('timeDilation');
    }
  }
  
  createElectricalNoise() {
    const bufferSize = this.audioEngine.audioContext.sampleRate * 0.3; // 300ms
    const buffer = this.audioEngine.audioContext.createBuffer(1, bufferSize, this.audioEngine.audioContext.sampleRate);
    const output = buffer.getChannelData(0);
    
    for (let i = 0; i < bufferSize; i++) {
      // Create crackling electrical noise
      const crackle = Math.random() > 0.95 ? (Math.random() * 2 - 1) * 0.8 : 0;
      const hiss = (Math.random() * 2 - 1) * 0.1;
      output[i] = crackle + hiss;
    }
    
    return buffer;
  }
}

// Main audio manager
class CyberpunkPongAudio {
  constructor() {
    this.engine = new CyberpunkAudioEngine();
    this.ballSynthesizer = new BallAudioSynthesizer(this.engine);
    this.impactManager = new ImpactAudioManager(this.engine);
    this.powerUpEffects = new PowerUpAudioEffects(this.engine);
    
    this.isInitialized = false;
  }
  
  async initialize() {
    // Resume audio context (required by browser policies)
    if (this.engine.audioContext.state === 'suspended') {
      await this.engine.audioContext.resume();
    }
    
    this.ballSynthesizer.start();
    this.isInitialized = true;
  }
  
  update(gameState) {
    if (!this.isInitialized) return;
    
    // Update listener position (player paddle perspective)
    const paddlePos = gameState.playerPaddle.position;
    const paddleRot = gameState.playerPaddle.rotation;
    
    this.engine.updateListenerPosition(
      paddlePos.x, paddlePos.y, paddlePos.z,
      Math.sin(paddleRot.y), 0, -Math.cos(paddleRot.y)
    );
    
    // Update ball audio
    this.ballSynthesizer.updateMovement(
      gameState.ball.position,
      gameState.ball.velocity
    );
  }
  
  // Event handlers
  onBallPaddleCollision(ballState, paddleState, impactData) {
    this.impactManager.playImpact(
      'paddle',
      ballState.position,
      impactData.velocity,
      impactData.angle
    );
  }
  
  onBallWallCollision(ballState, wallData, impactData) {
    this.impactManager.playImpact(
      'wall',
      ballState.position,
      impactData.velocity,
      impactData.angle
    );
  }
  
  onPowerUpActivation(type, position) {
    switch (type) {
      case 'plasmaCharge':
        this.powerUpEffects.activatePlasmaCharge(position);
        break;
      case 'timeDilation':
        this.powerUpEffects.activateTimeDilation();
        break;
    }
  }
  
  onPowerUpDeactivation(type) {
    switch (type) {
      case 'timeDilation':
        this.powerUpEffects.deactivateTimeDilation();
        break;
    }
  }
}

// Export for use in game
if (typeof module !== 'undefined') {
  module.exports = { CyberpunkPongAudio, CyberpunkAudioEngine, SpatialAudioSource };
}