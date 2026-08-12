/**
 * Cyberpunk Pong 3D - AI System and Game Components
 * Advanced AI, Power-ups, Particle Systems, and UI Management
 */

// ==================== CYBERPUNK AI ====================
class CyberpunkAI {
    constructor(difficulty = 2) {
        this.difficulty = difficulty;
        this.difficultyNames = ['', 'Script Kiddie', 'Netrunner', 'Cyber-God'];
        
        // AI behavior parameters
        this.reactionTime = this.getReactionTime();
        this.accuracy = this.getAccuracy();
        this.powerUpUsage = this.getPowerUpUsage();
        this.aggression = this.getAggression();
        
        // State tracking
        this.lastBallPosition = createVector(0, 0, 0);
        this.predictedPosition = createVector(0, 0, 0);
        this.playerPatterns = [];
        this.strategyTimer = 0;
        this.currentStrategy = 'defensive';
        
        // Decision making
        this.decisionQueue = [];
        this.lastDecisionTime = 0;
        
        console.log(`🤖 AI initialized: ${this.getDifficultyName()}`);
    }
    
    getDifficultyName() {
        return this.difficultyNames[this.difficulty] || 'Unknown';
    }
    
    setDifficulty(level) {
        this.difficulty = level;
        this.reactionTime = this.getReactionTime();
        this.accuracy = this.getAccuracy();
        this.powerUpUsage = this.getPowerUpUsage();
        this.aggression = this.getAggression();
        
        console.log(`🎚️ AI difficulty changed to: ${this.getDifficultyName()}`);
    }
    
    getReactionTime() {
        switch (this.difficulty) {
            case 1: return 0.4; // 400ms
            case 2: return 0.2; // 200ms  
            case 3: return 0.1; // 100ms
            default: return 0.2;
        }
    }
    
    getAccuracy() {
        switch (this.difficulty) {
            case 1: return 0.6;
            case 2: return 0.8;
            case 3: return 0.95;
            default: return 0.7;
        }
    }
    
    getPowerUpUsage() {
        switch (this.difficulty) {
            case 1: return 0.2;
            case 2: return 0.5;
            case 3: return 0.8;
            default: return 0.4;
        }
    }
    
    getAggression() {
        switch (this.difficulty) {
            case 1: return 0.3;
            case 2: return 0.6;
            case 3: return 0.9;
            default: return 0.5;
        }
    }
    
    update(deltaTime, ball, paddle) {
        this.strategyTimer += deltaTime;
        
        // Update ball tracking
        this.updateBallTracking(ball);
        
        // Make decisions at intervals
        if (millis() - this.lastDecisionTime > this.reactionTime * 1000) {
            this.makeDecision(ball, paddle);
            this.lastDecisionTime = millis();
        }
        
        // Execute current strategy
        this.executeStrategy(ball, paddle, deltaTime);
        
        // Update player pattern learning
        this.updatePlayerPatterns(ball);
    }
    
    updateBallTracking(ball) {
        this.lastBallPosition = ball.position.copy();
        
        // Predict ball position when it reaches paddle
        const timeToReach = Math.abs(ball.position.z - 8) / Math.max(Math.abs(ball.velocity.z), 1);
        
        this.predictedPosition = createVector(
            ball.position.x + ball.velocity.x * timeToReach,
            ball.position.y + ball.velocity.y * timeToReach,
            8
        );
        
        // Add some inaccuracy based on difficulty
        const errorX = (Math.random() - 0.5) * (1 - this.accuracy) * 2;
        const errorY = (Math.random() - 0.5) * (1 - this.accuracy) * 2;
        
        this.predictedPosition.x += errorX;
        this.predictedPosition.y += errorY;
    }
    
    makeDecision(ball, paddle) {
        const ballApproaching = ball.velocity.z > 0 && ball.position.z > 0;
        
        if (ballApproaching) {
            // Ball is coming towards AI
            this.currentStrategy = this.selectReturnStrategy(ball, paddle);
        } else {
            // Ball is going away, prepare for next return
            this.currentStrategy = 'prepare';
        }
        
        // Consider power-up usage
        this.considerPowerUpUsage(ball, paddle);
    }
    
    selectReturnStrategy(ball, paddle) {
        const strategies = ['center', 'corner', 'angle', 'trick'];
        const weights = this.getStrategyWeights(ball, paddle);
        
        // Weighted random selection
        const random = Math.random();
        let cumulative = 0;
        
        for (let i = 0; i < strategies.length; i++) {
            cumulative += weights[i];
            if (random <= cumulative) {
                return strategies[i];
            }
        }
        
        return 'center'; // Default
    }
    
    getStrategyWeights(ball, paddle) {
        // Base weights by difficulty
        let weights = [0.4, 0.3, 0.2, 0.1]; // [center, corner, angle, trick]
        
        switch (this.difficulty) {
            case 1: // Script Kiddie - mostly center returns
                weights = [0.7, 0.2, 0.1, 0.0];
                break;
            case 2: // Netrunner - balanced approach
                weights = [0.3, 0.3, 0.3, 0.1];
                break;
            case 3: // Cyber-God - aggressive and varied
                weights = [0.2, 0.3, 0.3, 0.2];
                break;
        }
        
        // Modify based on ball velocity and position
        const speed = ball.velocity.mag();
        if (speed > 15) {
            weights[0] += 0.2; // Safer center returns for fast balls
        }
        
        // Apply aggression modifier
        const aggressionBoost = this.aggression * 0.3;
        weights[1] += aggressionBoost; // More corner shots
        weights[2] += aggressionBoost; // More angle shots
        
        // Normalize weights
        const sum = weights.reduce((a, b) => a + b, 0);
        return weights.map(w => w / sum);
    }
    
    executeStrategy(ball, paddle, deltaTime) {
        switch (this.currentStrategy) {
            case 'center':
                this.executeCenterStrategy(ball, paddle);
                break;
            case 'corner':
                this.executeCornerStrategy(ball, paddle);
                break;
            case 'angle':
                this.executeAngleStrategy(ball, paddle);
                break;
            case 'trick':
                this.executeTrickStrategy(ball, paddle);
                break;
            case 'prepare':
                this.executePrepareStrategy(paddle);
                break;
            default:
                this.executeDefensiveStrategy(ball, paddle);
        }
    }
    
    executeCenterStrategy(ball, paddle) {
        // Move to predicted ball position
        const targetX = this.predictedPosition.x;
        const targetY = this.predictedPosition.y;
        
        paddle.setTargetPosition(targetX, targetY, paddle.position.z);
        paddle.spinAmount = 0; // No spin for center returns
    }
    
    executeCornerStrategy(ball, paddle) {
        // Aim for corners of player area
        const corners = [
            createVector(-4, -3, -8),
            createVector(4, -3, -8),
            createVector(-4, 3, -8),
            createVector(4, 3, -8)
        ];
        
        const targetCorner = corners[Math.floor(Math.random() * corners.length)];
        
        // Calculate where to hit ball to reach target corner
        const interceptPos = this.calculateInterceptPosition(ball, targetCorner);
        paddle.setTargetPosition(interceptPos.x, interceptPos.y, paddle.position.z);
        
        // Add some spin for corner shots
        paddle.spinAmount = (Math.random() - 0.5) * 2;
    }
    
    executeAngleStrategy(ball, paddle) {
        // Try to hit at an angle to make return difficult
        const sideMultiplier = ball.position.x > 0 ? -1 : 1;
        const targetX = this.predictedPosition.x + sideMultiplier * 2;
        
        paddle.setTargetPosition(targetX, this.predictedPosition.y, paddle.position.z);
        paddle.spinAmount = sideMultiplier * 1.5;
    }
    
    executeTrickStrategy(ball, paddle) {
        // Advanced trick shots - only for high difficulty
        if (this.difficulty < 3) {
            this.executeCenterStrategy(ball, paddle);
            return;
        }
        
        // Wall bounce shot
        const wallTarget = ball.position.x > 0 ? -5.5 : 5.5;
        const interceptPos = this.calculateWallBounceIntercept(ball, wallTarget);
        
        paddle.setTargetPosition(interceptPos.x, interceptPos.y, paddle.position.z);
        paddle.spinAmount = (Math.random() - 0.5) * 3;
        
        // Charge power shot occasionally
        if (Math.random() < 0.3) {
            paddle.chargePowerShot(0.1);
        }
    }
    
    executePrepareStrategy(paddle) {
        // Return to center and prepare for next ball
        paddle.setTargetPosition(0, 0, paddle.position.z);
        paddle.spinAmount = 0;
    }
    
    executeDefensiveStrategy(ball, paddle) {
        // Emergency defense - get to ball quickly
        paddle.setTargetPosition(this.predictedPosition.x, this.predictedPosition.y, paddle.position.z);
    }
    
    calculateInterceptPosition(ball, targetPoint) {
        // Simple physics calculation to hit ball toward target
        const ballToPaddle = p5.Vector.sub(createVector(0, 0, 8), ball.position);
        const timeToIntercept = ballToPaddle.z / Math.abs(ball.velocity.z);
        
        const interceptX = ball.position.x + ball.velocity.x * timeToIntercept;
        const interceptY = ball.position.y + ball.velocity.y * timeToIntercept;
        
        return createVector(interceptX, interceptY, 8);
    }
    
    calculateWallBounceIntercept(ball, wallX) {
        // Calculate where to hit ball to bounce off wall toward player
        const timeToWall = Math.abs(wallX - ball.position.x) / Math.abs(ball.velocity.x);
        
        const bounceY = ball.position.y + ball.velocity.y * timeToWall;
        const bounceZ = ball.position.z + ball.velocity.z * timeToWall;
        
        // Aim slightly off to create wall bounce
        return createVector(wallX * 0.9, bounceY, bounceZ);
    }
    
    considerPowerUpUsage(ball, paddle) {
        if (Math.random() < this.powerUpUsage) {
            // AI should use power-ups strategically
            // This would connect to the PowerUpManager
            console.log('🤖 AI considering power-up usage');
        }
    }
    
    updatePlayerPatterns(ball) {
        // Track player behavior for adaptive AI
        this.playerPatterns.push({
            ballPosition: ball.position.copy(),
            ballVelocity: ball.velocity.copy(),
            timestamp: millis()
        });
        
        // Keep only recent patterns
        if (this.playerPatterns.length > 50) {
            this.playerPatterns.shift();
        }
        
        // Learn from patterns (simplified)
        if (this.difficulty >= 2 && this.playerPatterns.length > 10) {
            this.adaptStrategy();
        }
    }
    
    adaptStrategy() {
        // Analyze recent player patterns and adjust strategy
        const recentPatterns = this.playerPatterns.slice(-10);
        
        // Calculate player tendencies
        let leftTendency = 0;
        let rightTendency = 0;
        
        for (const pattern of recentPatterns) {
            if (pattern.ballVelocity.x < 0) leftTendency++;
            else rightTendency++;
        }
        
        // Adjust AI behavior to counter player tendencies
        if (leftTendency > rightTendency * 1.5) {
            this.aggression += 0.1; // Player favors left, be more aggressive
        } else if (rightTendency > leftTendency * 1.5) {
            this.aggression += 0.1; // Player favors right, be more aggressive
        }
        
        // Keep aggression in bounds
        this.aggression = constrain(this.aggression, 0.1, 1.0);
    }
}

// ==================== POWER-UP MANAGER ====================
class PowerUpManager {
    constructor() {
        this.activePowerUps = new Map();
        this.availablePowerUps = [
            'plasma_charge', 'multi_ball', 'speed_boost', 'time_dilation',
            'paddle_shield', 'magnetic_paddle', 'gravity_well', 'arena_hack'
        ];
        this.spawnTimer = 0;
        this.spawnInterval = 15; // seconds
        
        this.currentPowerUp = null;
        this.powerUpPosition = createVector(0, 1, 0);
        
        console.log('⚡ Power-up system initialized');
    }
    
    update(deltaTime) {
        this.spawnTimer += deltaTime;
        
        // Spawn new power-ups
        if (this.spawnTimer >= this.spawnInterval && !this.currentPowerUp) {
            this.spawnPowerUp();
            this.spawnTimer = 0;
        }
        
        // Update active power-ups
        this.updateActivePowerUps(deltaTime);
        
        // Animate current power-up
        this.animatePowerUp(deltaTime);
    }
    
    spawnPowerUp() {
        const powerUpType = this.availablePowerUps[Math.floor(Math.random() * this.availablePowerUps.length)];
        
        this.currentPowerUp = {
            type: powerUpType,
            position: createVector(
                (Math.random() - 0.5) * 6, // X position
                1, // Y position (floating)
                (Math.random() - 0.5) * 4  // Z position
            ),
            rotation: 0,
            scale: 1.0,
            glowIntensity: 1.0
        };
        
        console.log(`⚡ Power-up spawned: ${powerUpType}`);
    }
    
    animatePowerUp(deltaTime) {
        if (!this.currentPowerUp) return;
        
        // Rotate power-up
        this.currentPowerUp.rotation += deltaTime * 2;
        
        // Floating animation
        this.currentPowerUp.position.y = 1 + Math.sin(millis() * 0.003) * 0.3;
        
        // Pulsing glow
        this.currentPowerUp.glowIntensity = 1 + Math.sin(millis() * 0.005) * 0.5;
        
        // Scale animation
        this.currentPowerUp.scale = 1 + Math.sin(millis() * 0.004) * 0.1;
    }
    
    checkBallCollection(ball) {
        if (!this.currentPowerUp) return false;
        
        const distance = p5.Vector.dist(ball.position, this.currentPowerUp.position);
        
        if (distance < 0.8) {
            this.collectPowerUp(this.currentPowerUp.type, 'ball');
            return true;
        }
        
        return false;
    }
    
    checkPaddleCollection(paddle) {
        if (!this.currentPowerUp || paddle.type !== 'player') return false;
        
        const distance = p5.Vector.dist(paddle.position, this.currentPowerUp.position);
        
        if (distance < 1.5) {
            this.storePowerUp(this.currentPowerUp.type);
            return true;
        }
        
        return false;
    }
    
    collectPowerUp(type, collector) {
        console.log(`⚡ Power-up collected: ${type} by ${collector}`);
        
        if (collector === 'ball') {
            this.activatePowerUpImmediate(type);
        } else {
            this.storePowerUp(type);
        }
        
        this.currentPowerUp = null;
        
        // Emit collection event
        if (window.gameEvents) {
            window.gameEvents.emit('powerup.collected', {
                type: type,
                collector: collector,
                position: this.currentPowerUp ? this.currentPowerUp.position : null
            });
        }
    }
    
    storePowerUp(type) {
        // Store power-up for manual activation
        this.storedPowerUp = type;
        console.log(`⚡ Power-up stored: ${type}`);
    }
    
    activatePowerUpImmediate(type) {
        this.activatePowerUp(type);
    }
    
    activatePowerUp(type, game = null) {
        const duration = this.getPowerUpDuration(type);
        
        this.activePowerUps.set(type, {
            timeRemaining: duration,
            intensity: 1.0
        });
        
        // Apply power-up effects
        this.applyPowerUpEffects(type, game);
        
        console.log(`⚡ Power-up activated: ${type} for ${duration}s`);
    }
    
    getPowerUpDuration(type) {
        const durations = {
            'plasma_charge': 5,
            'multi_ball': 10,
            'speed_boost': 6,
            'time_dilation': 3,
            'paddle_shield': 8,
            'magnetic_paddle': 7,
            'gravity_well': 8,
            'arena_hack': 6
        };
        
        return durations[type] || 5;
    }
    
    applyPowerUpEffects(type, game) {
        if (!game) return;
        
        switch (type) {
            case 'plasma_charge':
                if (game.ball) {
                    game.ball.addPowerEffect('plasma_charge', this.getPowerUpDuration(type));
                }
                break;
                
            case 'speed_boost':
                if (game.ball) {
                    game.ball.addPowerEffect('speed_boost', this.getPowerUpDuration(type));
                }
                break;
                
            case 'time_dilation':
                if (game.ball) {
                    game.ball.addPowerEffect('time_dilation', this.getPowerUpDuration(type));
                }
                break;
                
            case 'paddle_shield':
                if (game.playerPaddle) {
                    game.playerPaddle.sizeMultiplier = 1.5;
                    setTimeout(() => {
                        game.playerPaddle.sizeMultiplier = 1.0;
                    }, this.getPowerUpDuration(type) * 1000);
                }
                break;
                
            case 'magnetic_paddle':
                if (game.playerPaddle) {
                    game.playerPaddle.magneticRadius = 2.0;
                    setTimeout(() => {
                        game.playerPaddle.magneticRadius = 0;
                    }, this.getPowerUpDuration(type) * 1000);
                }
                break;
        }
    }
    
    updateActivePowerUps(deltaTime) {
        for (const [type, powerUp] of this.activePowerUps) {
            powerUp.timeRemaining -= deltaTime;
            powerUp.intensity = powerUp.timeRemaining / this.getPowerUpDuration(type);
            
            if (powerUp.timeRemaining <= 0) {
                this.deactivatePowerUp(type);
            }
        }
    }
    
    deactivatePowerUp(type) {
        this.activePowerUps.delete(type);
        console.log(`⚡ Power-up expired: ${type}`);
    }
    
    isActive(type) {
        return this.activePowerUps.has(type);
    }
    
    getActivePowerUp() {
        return this.storedPowerUp || null;
    }
    
    clearActivePowerUps() {
        this.activePowerUps.clear();
        this.storedPowerUp = null;
    }
    
    render() {
        if (!this.currentPowerUp) return;
        
        const powerUp = this.currentPowerUp;
        
        push();
        translate(powerUp.position.x, powerUp.position.y, powerUp.position.z);
        
        // Rotation animation
        rotateY(powerUp.rotation);
        rotateX(powerUp.rotation * 0.7);
        
        // Scale animation
        scale(powerUp.scale);
        
        // Glow effect
        const glowColor = this.getPowerUpColor(powerUp.type);
        fill(glowColor.r, glowColor.g, glowColor.b, 200);
        stroke(glowColor.r, glowColor.g, glowColor.b);
        strokeWeight(0.05);
        
        // Draw power-up icon (simplified as a box for now)
        box(0.6);
        
        // Particle effect around power-up
        this.renderPowerUpParticles(powerUp);
        
        pop();
    }
    
    getPowerUpColor(type) {
        const colors = {
            'plasma_charge': { r: 0, g: 255, b: 255 },
            'multi_ball': { r: 255, g: 255, b: 0 },
            'speed_boost': { r: 255, g: 0, b: 0 },
            'time_dilation': { r: 128, g: 0, b: 255 },
            'paddle_shield': { r: 0, g: 255, b: 0 },
            'magnetic_paddle': { r: 255, g: 128, b: 0 },
            'gravity_well': { r: 128, g: 128, b: 255 },
            'arena_hack': { r: 255, g: 0, b: 255 }
        };
        
        return colors[type] || { r: 255, g: 255, b: 255 };
    }
    
    renderPowerUpParticles(powerUp) {
        // Simple particle ring around power-up
        const particleCount = 8;
        const radius = 1;
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (i / particleCount) * TWO_PI + millis() * 0.002;
            const x = Math.cos(angle) * radius;
            const z = Math.sin(angle) * radius;
            
            push();
            translate(x, 0, z);
            
            const glowColor = this.getPowerUpColor(powerUp.type);
            fill(glowColor.r, glowColor.g, glowColor.b, 100);
            noStroke();
            
            sphere(0.1);
            pop();
        }
    }
}

// ==================== PARTICLE SYSTEM MANAGER ====================
class ParticleSystemManager {
    constructor() {
        this.systems = new Map();
        this.globalParticleCount = 0;
        this.maxGlobalParticles = 2000;
        
        this.initializeSystems();
        console.log('✨ Particle systems initialized');
    }
    
    initializeSystems() {
        this.systems.set('ballTrail', new BallTrailSystem());
        this.systems.set('impacts', new ImpactParticleSystem());
        this.systems.set('wallEffects', new WallEffectSystem());
        this.systems.set('powerUpEffects', new PowerUpParticleSystem());
    }
    
    update(deltaTime) {
        this.globalParticleCount = 0;
        
        for (const [name, system] of this.systems) {
            system.update(deltaTime);
            this.globalParticleCount += system.getParticleCount();
        }
        
        // Apply LOD if too many particles
        if (this.globalParticleCount > this.maxGlobalParticles) {
            this.applyLOD();
        }
    }
    
    render() {
        for (const system of this.systems.values()) {
            system.render();
        }
    }
    
    createImpactEffect(position, intensity) {
        this.systems.get('impacts').createImpact(position, intensity);
    }
    
    createWallImpact(position, normal) {
        this.systems.get('wallEffects').createWallHit(position, normal);
    }
    
    createCollectionEffect(data) {
        this.systems.get('powerUpEffects').createCollection(data);
    }
    
    renderBallTrail(ball) {
        this.systems.get('ballTrail').renderTrail(ball);
    }
    
    applyLOD() {
        // Reduce particle counts in all systems
        for (const system of this.systems.values()) {
            system.reduceLOD();
        }
    }
}

// ==================== UI MANAGER ====================
class CyberpunkUI {
    constructor() {
        this.elements = this.getUIElements();
        this.screenShakeIntensity = 0;
        this.screenShakeDecay = 5;
        this.flashIntensity = 0;
        this.flashDecay = 3;
        
        this.messageQueue = [];
        
        console.log('🖥️  UI system initialized');
    }
    
    getUIElements() {
        return {
            scoreContainer: document.querySelector('.score-container'),
            powerUpContainer: document.querySelector('.powerup-container'),
            statusMessage: document.querySelector('.status-message'),
            fpsCounter: document.getElementById('fps-value'),
            qualityIndicator: document.getElementById('quality-level'),
            difficultySelector: document.querySelector('.difficulty-selector')
        };
    }
    
    update(gameState) {
        this.updateScore(gameState.score, gameState.combo);
        this.updateScreenEffects();
        this.processMessageQueue();
    }
    
    updateScore(score, combo) {
        const playerScore = this.elements.scoreContainer?.querySelector('.player-score .score-value');
        const aiScore = this.elements.scoreContainer?.querySelector('.ai-score .score-value');
        const comboDisplay = this.elements.scoreContainer?.querySelector('.combo-multiplier');
        
        if (playerScore) playerScore.textContent = score.player.toLocaleString();
        if (aiScore) aiScore.textContent = score.ai.toLocaleString();
        
        if (comboDisplay && combo > 1) {
            comboDisplay.textContent = `x${combo.toFixed(1)}`;
            comboDisplay.style.opacity = '1';
        } else if (comboDisplay) {
            comboDisplay.style.opacity = '0';
        }
    }
    
    showMessage(text, color = '#00ffff', duration = 3000) {
        this.messageQueue.push({ text, color, duration, startTime: millis() });
    }
    
    processMessageQueue() {
        const currentTime = millis();
        
        // Remove expired messages
        this.messageQueue = this.messageQueue.filter(msg => {
            return currentTime - msg.startTime < msg.duration;
        });
        
        // Display current message
        const statusElement = this.elements.statusMessage;
        if (statusElement && this.messageQueue.length > 0) {
            const currentMessage = this.messageQueue[0];
            statusElement.textContent = currentMessage.text;
            statusElement.style.color = currentMessage.color;
            statusElement.style.opacity = '1';
        } else if (statusElement) {
            statusElement.style.opacity = '0';
        }
    }
    
    showScorePopup(points, combo) {
        const text = combo > 1 ? `${points.toFixed(0)} x${combo.toFixed(1)}` : `+${points.toFixed(0)}`;
        this.showMessage(text, '#ffff00', 2000);
    }
    
    showPowerUpActivation(powerUp) {
        const powerUpNames = {
            'plasma_charge': 'PLASMA CHARGE',
            'multi_ball': 'MULTI-BALL',
            'speed_boost': 'SPEED BOOST',
            'time_dilation': 'TIME DILATION',
            'paddle_shield': 'PADDLE SHIELD',
            'magnetic_paddle': 'MAGNETIC FIELD',
            'gravity_well': 'GRAVITY WELL',
            'arena_hack': 'ARENA HACK'
        };
        
        const name = powerUpNames[powerUp] || powerUp.toUpperCase();
        this.showMessage(`${name} ACTIVATED`, '#ff00ff', 2000);
    }
    
    addScreenShake(intensity) {
        this.screenShakeIntensity = Math.max(this.screenShakeIntensity, intensity);
    }
    
    screenFlash(intensity, color = '#ffffff') {
        this.flashIntensity = Math.max(this.flashIntensity, intensity);
        this.flashColor = color;
    }
    
    updateScreenEffects() {
        // Update screen shake
        if (this.screenShakeIntensity > 0) {
            const shakeX = (Math.random() - 0.5) * this.screenShakeIntensity * 10;
            const shakeY = (Math.random() - 0.5) * this.screenShakeIntensity * 10;
            
            document.body.style.transform = `translate(${shakeX}px, ${shakeY}px)`;
            
            this.screenShakeIntensity -= this.screenShakeDecay * (1/60); // Assume 60fps
            
            if (this.screenShakeIntensity <= 0) {
                document.body.style.transform = 'translate(0px, 0px)';
                this.screenShakeIntensity = 0;
            }
        }
        
        // Update screen flash
        if (this.flashIntensity > 0) {
            const overlay = document.querySelector('.flash-overlay') || this.createFlashOverlay();
            overlay.style.opacity = this.flashIntensity;
            overlay.style.backgroundColor = this.flashColor || '#ffffff';
            
            this.flashIntensity -= this.flashDecay * (1/60);
            
            if (this.flashIntensity <= 0) {
                overlay.style.opacity = '0';
                this.flashIntensity = 0;
            }
        }
    }
    
    createFlashOverlay() {
        const overlay = document.createElement('div');
        overlay.className = 'flash-overlay';
        overlay.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 999;
            opacity: 0;
            mix-blend-mode: screen;
            transition: opacity 0.1s ease-out;
        `;
        
        document.body.appendChild(overlay);
        return overlay;
    }
    
    handleResize() {
        // Update UI layout for new screen size
        console.log('🖥️  UI resized');
    }
}

// ==================== SHADER MANAGER ====================
class ShaderManager {
    constructor(gl) {
        this.gl = gl;
        this.shaders = new Map();
        this.currentShader = null;
        
        console.log('🎨 Shader manager initialized');
    }
    
    async loadShader(name, vertexPath, fragmentPath) {
        try {
            const vertexSource = vertexPath ? await this.loadShaderFile(vertexPath) : this.getDefaultVertexShader();
            const fragmentSource = await this.loadShaderFile(fragmentPath);
            
            const program = this.createShaderProgram(vertexSource, fragmentSource);
            
            this.shaders.set(name, {
                program: program,
                uniforms: this.getUniformLocations(program),
                attributes: this.getAttributeLocations(program)
            });
            
            console.log(`🎨 Shader loaded: ${name}`);
            return true;
        } catch (error) {
            console.error(`❌ Failed to load shader ${name}:`, error);
            return false;
        }
    }
    
    async loadShaderFile(path) {
        const response = await fetch(path);
        if (!response.ok) {
            throw new Error(`Failed to load shader file: ${path}`);
        }
        return await response.text();
    }
    
    createShaderProgram(vertexSource, fragmentSource) {
        const vertexShader = this.compileShader(this.gl.VERTEX_SHADER, vertexSource);
        const fragmentShader = this.compileShader(this.gl.FRAGMENT_SHADER, fragmentSource);
        
        const program = this.gl.createProgram();
        this.gl.attachShader(program, vertexShader);
        this.gl.attachShader(program, fragmentShader);
        this.gl.linkProgram(program);
        
        if (!this.gl.getProgramParameter(program, this.gl.LINK_STATUS)) {
            throw new Error('Shader program failed to link: ' + this.gl.getProgramInfoLog(program));
        }
        
        return program;
    }
    
    compileShader(type, source) {
        const shader = this.gl.createShader(type);
        this.gl.shaderSource(shader, source);
        this.gl.compileShader(shader);
        
        if (!this.gl.getShaderParameter(shader, this.gl.COMPILE_STATUS)) {
            throw new Error('Shader compilation error: ' + this.gl.getShaderInfoLog(shader));
        }
        
        return shader;
    }
    
    getUniformLocations(program) {
        // This would typically introspect the program for uniforms
        // For now, return a placeholder
        return {};
    }
    
    getAttributeLocations(program) {
        // This would typically introspect the program for attributes
        return {};
    }
    
    useShader(name, uniforms = {}) {
        const shader = this.shaders.get(name);
        if (!shader) {
            console.warn(`⚠️  Shader not found: ${name}`);
            return false;
        }
        
        this.gl.useProgram(shader.program);
        this.currentShader = shader;
        
        // Set uniforms
        for (const [uniformName, value] of Object.entries(uniforms)) {
            this.setUniform(uniformName, value);
        }
        
        return true;
    }
    
    setUniform(name, value) {
        if (!this.currentShader) return;
        
        const location = this.currentShader.uniforms[name];
        if (location === undefined) return;
        
        // Set uniform based on value type
        if (typeof value === 'number') {
            this.gl.uniform1f(location, value);
        } else if (Array.isArray(value)) {
            if (value.length === 2) {
                this.gl.uniform2fv(location, value);
            } else if (value.length === 3) {
                this.gl.uniform3fv(location, value);
            } else if (value.length === 4) {
                this.gl.uniform4fv(location, value);
            }
        }
    }
    
    hasShader(name) {
        return this.shaders.has(name);
    }
    
    getDefaultVertexShader() {
        return `
            attribute vec3 aPosition;
            uniform mat4 uProjectionMatrix;
            uniform mat4 uModelViewMatrix;
            
            void main() {
                gl_Position = uProjectionMatrix * uModelViewMatrix * vec4(aPosition, 1.0);
            }
        `;
    }
}

// ==================== PERFORMANCE MANAGER ====================
class PerformanceManager {
    constructor() {
        this.frameHistory = [];
        this.currentQuality = 'high';
        this.lastAdjustment = 0;
        this.adjustmentDelay = 2000;
        
        this.qualitySettings = {
            high: { particleCount: 1.0, shaderComplexity: 'full' },
            medium: { particleCount: 0.7, shaderComplexity: 'reduced' },
            low: { particleCount: 0.4, shaderComplexity: 'basic' }
        };
        
        console.log('⚡ Performance manager initialized');
    }
    
    monitor(frameRate) {
        this.frameHistory.push(frameRate);
        if (this.frameHistory.length > 60) {
            this.frameHistory.shift();
        }
        
        const avgFrameRate = this.frameHistory.reduce((a, b) => a + b) / this.frameHistory.length;
        const now = Date.now();
        
        if (now - this.lastAdjustment > this.adjustmentDelay) {
            this.adjustQuality(avgFrameRate);
            this.lastAdjustment = now;
        }
    }
    
    adjustQuality(frameRate) {
        if (frameRate < 45 && this.currentQuality !== 'low') {
            this.currentQuality = this.currentQuality === 'high' ? 'medium' : 'low';
            this.applyQualitySettings();
            console.log(`⚡ Quality reduced to: ${this.currentQuality}`);
        } else if (frameRate > 55 && this.currentQuality !== 'high') {
            this.currentQuality = this.currentQuality === 'low' ? 'medium' : 'high';
            this.applyQualitySettings();
            console.log(`⚡ Quality increased to: ${this.currentQuality}`);
        }
    }
    
    applyQualitySettings() {
        const settings = this.qualitySettings[this.currentQuality];
        
        // Apply settings to various systems
        // This would be connected to actual rendering systems
        console.log('⚡ Applied quality settings:', settings);
    }
}

// Simple particle system stubs
class BallTrailSystem {
    constructor() { this.particles = []; }
    update(deltaTime) { /* Update trail particles */ }
    render() { /* Render trail */ }
    renderTrail(ball) { /* Render ball trail */ }
    getParticleCount() { return this.particles.length; }
    reduceLOD() { /* Reduce particle count */ }
}

class ImpactParticleSystem {
    constructor() { this.particles = []; }
    update(deltaTime) { /* Update impact particles */ }
    render() { /* Render impacts */ }
    createImpact(position, intensity) { /* Create impact effect */ }
    getParticleCount() { return this.particles.length; }
    reduceLOD() { /* Reduce particle count */ }
}

class WallEffectSystem {
    constructor() { this.particles = []; }
    update(deltaTime) { /* Update wall particles */ }
    render() { /* Render wall effects */ }
    createWallHit(position, normal) { /* Create wall hit effect */ }
    getParticleCount() { return this.particles.length; }
    reduceLOD() { /* Reduce particle count */ }
}

class PowerUpParticleSystem {
    constructor() { this.particles = []; }
    update(deltaTime) { /* Update powerup particles */ }
    render() { /* Render powerup effects */ }
    createCollection(data) { /* Create collection effect */ }
    getParticleCount() { return this.particles.length; }
    reduceLOD() { /* Reduce particle count */ }
}

// Export classes
if (typeof window !== 'undefined') {
    window.CyberpunkAI = CyberpunkAI;
    window.PowerUpManager = PowerUpManager;
    window.ParticleSystemManager = ParticleSystemManager;
    window.CyberpunkUI = CyberpunkUI;
    window.ShaderManager = ShaderManager;
    window.PerformanceManager = PerformanceManager;
}