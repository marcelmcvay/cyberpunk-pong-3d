// Cyberpunk Pong 3D - Audio-Visual Synchronization System

class AudioVisualSync {
  constructor(audioEngine, visualSystem) {
    this.audioEngine = audioEngine;
    this.visualSystem = visualSystem;
    
    // Audio analysis setup
    this.analyser = audioEngine.audioContext.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.8;
    this.freqData = new Uint8Array(this.analyser.frequencyBinCount);
    this.timeData = new Uint8Array(this.analyser.frequencyBinCount);
    
    // Connect to audio chain
    audioEngine.masterGain.connect(this.analyser);
    
    // Frequency band definitions
    this.frequencyBands = this.setupFrequencyBands();
    
    // Beat detection
    this.beatDetection = {
      history: [],
      threshold: 1.3,
      cooldown: 0,
      lastBeat: 0
    };
    
    // Visual parameter smoothing
    this.smoothedValues = new Map();
    this.smoothingFactors = {
      arena_pulse: 0.1,
      grid_intensity: 0.15,
      particle_density: 0.08,
      glow_intensity: 0.12,
      ui_brightness: 0.2,
      sparkle_effects: 0.05
    };
  }
  
  setupFrequencyBands() {
    // Map frequency bins to visual elements
    const sampleRate = this.audioEngine.audioContext.sampleRate;
    const nyquist = sampleRate / 2;
    const binSize = nyquist / this.analyser.frequencyBinCount;
    
    return {
      sub: {
        range: this.frequencyToBin([20, 60], binSize),
        visualTarget: 'arena_pulse',
        sensitivity: 1.2
      },
      bass: {
        range: this.frequencyToBin([60, 250], binSize),
        visualTarget: 'grid_intensity',
        sensitivity: 1.0
      },
      low_mid: {
        range: this.frequencyToBin([250, 1000], binSize),
        visualTarget: 'particle_density',
        sensitivity: 0.8
      },
      mid: {
        range: this.frequencyToBin([1000, 4000], binSize),
        visualTarget: 'glow_intensity',
        sensitivity: 0.9
      },
      high_mid: {
        range: this.frequencyToBin([4000, 8000], binSize),
        visualTarget: 'ui_brightness',
        sensitivity: 1.1
      },
      high: {
        range: this.frequencyToBin([8000, 20000], binSize),
        visualTarget: 'sparkle_effects',
        sensitivity: 1.3
      }
    };
  }
  
  frequencyToBin(freqRange, binSize) {
    return [
      Math.floor(freqRange[0] / binSize),
      Math.floor(freqRange[1] / binSize)
    ];
  }
  
  update() {
    // Get audio data
    this.analyser.getByteFrequencyData(this.freqData);
    this.analyser.getByteTimeDomainData(this.timeData);
    
    // Process frequency bands
    this.processFrequencyBands();
    
    // Detect beats
    const beatIntensity = this.detectBeat();
    if (beatIntensity > 0) {
      this.triggerBeatEffects(beatIntensity);
    }
    
    // Detect audio events
    this.detectAudioEvents();
    
    // Update cooldowns
    this.updateCooldowns();
  }
  
  processFrequencyBands() {
    Object.entries(this.frequencyBands).forEach(([bandName, config]) => {
      const [start, end] = config.range;
      let energy = 0;
      
      // Calculate RMS energy for the band
      for (let i = start; i <= end && i < this.freqData.length; i++) {
        energy += this.freqData[i] * this.freqData[i];
      }
      
      const bandEnergy = Math.sqrt(energy / (end - start + 1)) / 255.0;
      const adjustedEnergy = bandEnergy * config.sensitivity;
      
      // Apply smoothing
      const smoothedValue = this.applySmoothingToParameter(
        config.visualTarget,
        adjustedEnergy
      );
      
      // Send to visual system
      if (this.visualSystem && this.visualSystem.setAudioReactiveParameter) {
        this.visualSystem.setAudioReactiveParameter(config.visualTarget, smoothedValue);
      }
    });
  }
  
  applySmoothingToParameter(paramName, newValue) {
    const smoothingFactor = this.smoothingFactors[paramName] || 0.1;
    const currentValue = this.smoothedValues.get(paramName) || 0;
    
    const smoothedValue = currentValue + (newValue - currentValue) * smoothingFactor;
    this.smoothedValues.set(paramName, smoothedValue);
    
    return smoothedValue;
  }
  
  detectBeat() {
    // Simple onset detection based on spectral flux
    const currentTime = this.audioEngine.audioContext.currentTime;
    
    if (currentTime - this.beatDetection.lastBeat < 0.1) {
      return 0; // Cooldown period
    }
    
    // Calculate current energy in bass frequencies
    const bassEnergy = this.getBandEnergy('bass');
    const lowMidEnergy = this.getBandEnergy('low_mid');
    const totalEnergy = bassEnergy + lowMidEnergy;
    
    // Add to history
    this.beatDetection.history.push({
      time: currentTime,
      energy: totalEnergy
    });
    
    // Keep only recent history (2 seconds)
    this.beatDetection.history = this.beatDetection.history.filter(
      entry => currentTime - entry.time < 2.0
    );
    
    if (this.beatDetection.history.length < 10) {
      return 0; // Not enough history
    }
    
    // Calculate average energy
    const avgEnergy = this.beatDetection.history.reduce(
      (sum, entry) => sum + entry.energy, 0
    ) / this.beatDetection.history.length;
    
    // Check for significant energy increase
    if (totalEnergy > avgEnergy * this.beatDetection.threshold) {
      this.beatDetection.lastBeat = currentTime;
      return Math.min(totalEnergy / avgEnergy, 3.0); // Cap at 3x
    }
    
    return 0;
  }
  
  detectAudioEvents() {
    // Detect various audio events and trigger corresponding visuals
    
    // High-frequency burst detection (impacts, power-ups)
    const highEnergy = this.getBandEnergy('high');
    const highMidEnergy = this.getBandEnergy('high_mid');
    
    if (highEnergy > 0.6 || highMidEnergy > 0.7) {
      this.triggerImpactVisuals(highEnergy + highMidEnergy);
    }
    
    // Sustained low-frequency detection (power-ups, special effects)
    const subEnergy = this.getBandEnergy('sub');
    if (subEnergy > 0.4) {
      this.triggerLowFrequencyVisuals(subEnergy);
    }
    
    // Silence detection (for dramatic pauses)
    const totalEnergy = this.getTotalEnergy();
    if (totalEnergy < 0.05) {
      this.triggerSilenceVisuals();
    }
  }
  
  triggerBeatEffects(intensity) {
    if (this.visualSystem && this.visualSystem.triggerBeatEffect) {
      this.visualSystem.triggerBeatEffect(intensity);
    }
    
    // Additional beat-synchronized effects
    if (this.visualSystem && this.visualSystem.flashGrid) {
      this.visualSystem.flashGrid(intensity * 0.5);
    }
    
    if (this.visualSystem && this.visualSystem.pulseArena) {
      this.visualSystem.pulseArena(intensity);
    }
  }
  
  triggerImpactVisuals(intensity) {
    if (this.visualSystem && this.visualSystem.triggerImpactEffect) {
      this.visualSystem.triggerImpactEffect({
        intensity: intensity,
        type: 'frequency_burst'
      });
    }
  }
  
  triggerLowFrequencyVisuals(intensity) {
    if (this.visualSystem && this.visualSystem.enhanceParticles) {
      this.visualSystem.enhanceParticles(intensity * 1.5);
    }
  }
  
  triggerSilenceVisuals() {
    if (this.visualSystem && this.visualSystem.dimEffects) {
      this.visualSystem.dimEffects(0.3); // Reduce to 30% during silence
    }
  }
  
  getBandEnergy(bandName) {
    const band = this.frequencyBands[bandName];
    if (!band) return 0;
    
    const [start, end] = band.range;
    let energy = 0;
    
    for (let i = start; i <= end && i < this.freqData.length; i++) {
      energy += this.freqData[i] * this.freqData[i];
    }
    
    return Math.sqrt(energy / (end - start + 1)) / 255.0;
  }
  
  getTotalEnergy() {
    let energy = 0;
    
    for (let i = 0; i < this.freqData.length; i++) {
      energy += this.freqData[i] * this.freqData[i];
    }
    
    return Math.sqrt(energy / this.freqData.length) / 255.0;
  }
  
  updateCooldowns() {
    const deltaTime = 1 / 60; // Assuming 60 FPS
    this.beatDetection.cooldown = Math.max(0, this.beatDetection.cooldown - deltaTime);
  }
  
  // Reactive audio parameter mapping for specific game events
  mapBallSpeedToAudio(ballSpeed) {
    // Map ball speed to frequency sweeping in movement sounds
    const normalizedSpeed = Math.min(ballSpeed / 20, 1.0);
    
    if (this.visualSystem && this.visualSystem.setBallTrailIntensity) {
      this.visualSystem.setBallTrailIntensity(normalizedSpeed);
    }
    
    return normalizedSpeed;
  }
  
  mapPowerUpToVisuals(powerUpType, intensity) {
    const visualMappings = {
      plasmaCharge: {
        color: [0, 200, 255], // Cyan
        sparkleMultiplier: 2.0,
        glowIntensity: 1.5
      },
      timeDilation: {
        color: [120, 0, 200], // Purple
        timeDistortion: 0.7,
        colorShift: -30 // Hue shift
      },
      multiBall: {
        color: [255, 255, 0], // Yellow
        particleMultiplier: 3.0,
        energyBoost: 1.8
      }
    };
    
    const mapping = visualMappings[powerUpType];
    if (mapping && this.visualSystem) {
      if (this.visualSystem.setPowerUpVisuals) {
        this.visualSystem.setPowerUpVisuals(powerUpType, mapping, intensity);
      }
    }
  }
  
  // Real-time audio spectrum visualization
  getSpectrumData() {
    return {
      frequencyData: Array.from(this.freqData),
      timeData: Array.from(this.timeData),
      bands: Object.entries(this.frequencyBands).reduce((acc, [name, config]) => {
        acc[name] = this.getBandEnergy(name);
        return acc;
      }, {}),
      totalEnergy: this.getTotalEnergy()
    };
  }
  
  // Audio-driven animation timing
  getBeatPhase() {
    // Calculate current phase in beat cycle (0-1)
    const currentTime = this.audioEngine.audioContext.currentTime;
    const timeSinceLastBeat = currentTime - this.beatDetection.lastBeat;
    const estimatedBPM = this.estimateBPM();
    
    if (estimatedBPM > 0) {
      const beatInterval = 60 / estimatedBPM;
      return (timeSinceLastBeat % beatInterval) / beatInterval;
    }
    
    return 0;
  }
  
  estimateBPM() {
    // Simple BPM estimation from beat history
    if (this.beatDetection.history.length < 3) return 0;
    
    const recentBeats = this.beatDetection.history.slice(-8); // Last 8 beats
    const intervals = [];
    
    for (let i = 1; i < recentBeats.length; i++) {
      const interval = recentBeats[i].time - recentBeats[i - 1].time;
      if (interval > 0.3 && interval < 2.0) { // Reasonable beat intervals
        intervals.push(interval);
      }
    }
    
    if (intervals.length === 0) return 0;
    
    const avgInterval = intervals.reduce((a, b) => a + b) / intervals.length;
    return 60 / avgInterval;
  }
  
  // Advanced spectral analysis
  getSpectralFeatures() {
    // Calculate spectral centroid (brightness measure)
    let weightedSum = 0;
    let magnitude = 0;
    
    for (let i = 0; i < this.freqData.length; i++) {
      weightedSum += i * this.freqData[i];
      magnitude += this.freqData[i];
    }
    
    const spectralCentroid = magnitude > 0 ? weightedSum / magnitude : 0;
    
    // Calculate spectral rolloff (90% of energy point)
    let energySum = 0;
    const totalEnergy = this.freqData.reduce((sum, val) => sum + val, 0);
    let rolloffPoint = 0;
    
    for (let i = 0; i < this.freqData.length; i++) {
      energySum += this.freqData[i];
      if (energySum >= totalEnergy * 0.9) {
        rolloffPoint = i;
        break;
      }
    }
    
    return {
      spectralCentroid: spectralCentroid / this.freqData.length,
      spectralRolloff: rolloffPoint / this.freqData.length,
      brightness: spectralCentroid / this.freqData.length,
      energy: this.getTotalEnergy()
    };
  }
}

// Adaptive Audio Controller for performance optimization
class AdaptiveAudioController {
  constructor(audioEngine, gameState) {
    this.audioEngine = audioEngine;
    this.gameState = gameState;
    
    this.performanceMetrics = {
      frameRate: 60,
      audioLatency: 0,
      cpuUsage: 0,
      memoryUsage: 0
    };
    
    this.audioSettings = {
      quality: 'high', // high, medium, low
      spatialResolution: 'full', // full, reduced, basic
      effectComplexity: 'complex', // complex, standard, simple
      polyphony: 32, // max concurrent sounds
      processingSampleRate: this.audioEngine.audioContext.sampleRate
    };
    
    this.adaptationHistory = [];
    this.lastAdaptation = 0;
  }
  
  updateAdaptiveSettings() {
    const currentTime = performance.now();
    
    // Only adapt every 2 seconds to avoid thrashing
    if (currentTime - this.lastAdaptation < 2000) return;
    
    this.updatePerformanceMetrics();
    this.analyzePerformanceTrends();
    this.adaptAudioSettings();
    
    this.lastAdaptation = currentTime;
  }
  
  updatePerformanceMetrics() {
    // Estimate frame rate from game state
    if (this.gameState && this.gameState.getCurrentFrameRate) {
      this.performanceMetrics.frameRate = this.gameState.getCurrentFrameRate();
    }
    
    // Estimate audio latency
    if (this.audioEngine.audioContext.baseLatency !== undefined) {
      this.performanceMetrics.audioLatency = this.audioEngine.audioContext.baseLatency;
    }
    
    // Estimate memory usage from active sounds
    this.performanceMetrics.memoryUsage = this.audioEngine.activeSounds.length;
    
    // Record metrics
    this.adaptationHistory.push({
      time: performance.now(),
      metrics: { ...this.performanceMetrics }
    });
    
    // Keep only recent history (30 seconds)
    this.adaptationHistory = this.adaptationHistory.filter(
      entry => performance.now() - entry.time < 30000
    );
  }
  
  analyzePerformanceTrends() {
    if (this.adaptationHistory.length < 5) return;
    
    // Calculate average frame rate over recent history
    const recentMetrics = this.adaptationHistory.slice(-5);
    const avgFrameRate = recentMetrics.reduce(
      (sum, entry) => sum + entry.metrics.frameRate, 0
    ) / recentMetrics.length;
    
    this.performanceMetrics.frameRate = avgFrameRate;
  }
  
  adaptAudioSettings() {
    const frameRate = this.performanceMetrics.frameRate;
    const memoryUsage = this.performanceMetrics.memoryUsage;
    
    // Adapt based on frame rate
    if (frameRate < 50) {
      this.downgradeAudioQuality();
    } else if (frameRate > 58 && this.audioSettings.quality !== 'high') {
      this.upgradeAudioQuality();
    }
    
    // Adapt polyphony based on memory usage
    if (memoryUsage > 24) {
      this.reducePolyphony();
    } else if (memoryUsage < 16 && this.audioSettings.polyphony < 32) {
      this.increasePolyphony();
    }
    
    // Adapt to game state
    this.adaptToGameplay();
  }
  
  downgradeAudioQuality() {
    switch (this.audioSettings.quality) {
      case 'high':
        this.audioSettings.quality = 'medium';
        this.audioSettings.spatialResolution = 'reduced';
        this.audioSettings.effectComplexity = 'standard';
        console.log('Audio quality: HIGH → MEDIUM');
        break;
        
      case 'medium':
        this.audioSettings.quality = 'low';
        this.audioSettings.spatialResolution = 'basic';
        this.audioSettings.effectComplexity = 'simple';
        this.audioSettings.polyphony = 16;
        console.log('Audio quality: MEDIUM → LOW');
        break;
    }
    
    this.applyQualitySettings();
  }
  
  upgradeAudioQuality() {
    switch (this.audioSettings.quality) {
      case 'low':
        this.audioSettings.quality = 'medium';
        this.audioSettings.spatialResolution = 'reduced';
        this.audioSettings.effectComplexity = 'standard';
        this.audioSettings.polyphony = 24;
        console.log('Audio quality: LOW → MEDIUM');
        break;
        
      case 'medium':
        this.audioSettings.quality = 'high';
        this.audioSettings.spatialResolution = 'full';
        this.audioSettings.effectComplexity = 'complex';
        this.audioSettings.polyphony = 32;
        console.log('Audio quality: MEDIUM → HIGH');
        break;
    }
    
    this.applyQualitySettings();
  }
  
  applyQualitySettings() {
    // Adjust master EQ based on quality
    const eq = this.audioEngine.masterEQ.controls;
    
    switch (this.audioSettings.quality) {
      case 'high':
        eq.low.gain.value = 0;
        eq.mid.gain.value = 0;
        eq.high.gain.value = 0;
        break;
        
      case 'medium':
        eq.low.gain.value = -2; // Slightly reduce bass for clarity
        eq.mid.gain.value = 1;  // Boost mids for intelligibility
        eq.high.gain.value = 0;
        break;
        
      case 'low':
        eq.low.gain.value = -6; // Significantly reduce bass
        eq.mid.gain.value = 3;  // Boost mids more
        eq.high.gain.value = -3; // Reduce highs to save processing
        break;
    }
    
    // Adjust compressor settings
    switch (this.audioSettings.quality) {
      case 'high':
        this.audioEngine.compressor.threshold.value = -18;
        this.audioEngine.compressor.ratio.value = 4;
        break;
        
      case 'medium':
        this.audioEngine.compressor.threshold.value = -12;
        this.audioEngine.compressor.ratio.value = 6;
        break;
        
      case 'low':
        this.audioEngine.compressor.threshold.value = -8;
        this.audioEngine.compressor.ratio.value = 8;
        break;
    }
  }
  
  reducePolyphony() {
    this.audioSettings.polyphony = Math.max(8, this.audioSettings.polyphony - 4);
    this.cullExcessSounds();
  }
  
  increasePolyphony() {
    this.audioSettings.polyphony = Math.min(32, this.audioSettings.polyphony + 4);
  }
  
  cullExcessSounds() {
    const excess = this.audioEngine.activeSounds.length - this.audioSettings.polyphony;
    if (excess > 0) {
      this.audioEngine.cullLeastImportantSounds(excess);
    }
  }
  
  adaptToGameplay() {
    if (!this.gameState) return;
    
    const intensity = this.gameState.getIntensity ? this.gameState.getIntensity() : 0.5;
    const difficulty = this.gameState.difficultyLevel || 1;
    
    // Adjust mix based on intensity
    if (intensity > 0.8) {
      // High intensity - emphasize important sounds
      this.audioEngine.masterEQ.controls.mid.gain.value = 3;
      this.audioEngine.compressor.threshold.value = -12;
    } else {
      // Normal intensity
      this.audioEngine.masterEQ.controls.mid.gain.value = 0;
      this.audioEngine.compressor.threshold.value = -18;
    }
    
    // Adjust reverb based on difficulty
    const reverbAmount = 0.2 + (difficulty - 1) * 0.1;
    this.setGlobalReverbAmount(reverbAmount);
  }
  
  setGlobalReverbAmount(amount) {
    // This would adjust the convolution reverb mix
    // Implementation depends on how reverb is routed in the audio engine
    if (this.audioEngine.convolver) {
      // Simplified implementation - in practice this would need proper wet/dry mixing
      this.audioEngine.convolver.normalize = amount > 0.5;
    }
  }
  
  getPerformanceReport() {
    return {
      currentSettings: { ...this.audioSettings },
      performanceMetrics: { ...this.performanceMetrics },
      activeSounds: this.audioEngine.activeSounds.length,
      adaptationHistory: this.adaptationHistory.slice(-10) // Last 10 adaptations
    };
  }
}

// Export classes
if (typeof module !== 'undefined') {
  module.exports = { AudioVisualSync, AdaptiveAudioController };
}