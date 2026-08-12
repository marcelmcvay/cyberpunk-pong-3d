/**
 * Cyberpunk Pong 3D - Main Game Engine
 * Implements complete 3D cyberpunk pong with WebGL shaders and spatial audio
 */

class CyberpunkPongEngine {
    constructor() {
        // Core systems
        this.p5Instance = null;
        this.canvas = null;
        this.gl = null;
        
        // Game state
        this.gameState = {
            phase: 'loading', // loading, menu, playing, paused, gameOver
            difficulty: 1,
            score: { player: 0, ai: 0 },
            combo: 1.0,
            consecutiveHits: 0,
            gameTime: 0,
            roundTime: 0
        };
        
        // 3D Objects
        this.ball = null;
        this.playerPaddle = null;
        this.aiPaddle = null;
        this.arena = null;
        
        // Systems
        this.physics = null;
        this.audioEngine = null;
        this.shaderManager = null;
        this.particleSystem = null;
        this.ui = null;
        this.performance = null;
        this.powerUpManager = null;
        this.ai = null;
        
        // Input handling
        this.input = {
            mouse: { x: 0, y: 0, pressed: false },
            keys: new Set(),
            wheel: 0,
            lastUpdate: 0
        };
        
        // Performance tracking
        this.frameRate = 60;
        this.frameHistory = [];
        
        this.init();
    }
    
    async init() {
        console.log('🚀 Initializing Cyberpunk Pong 3D Engine...');
        
        try {
            // Update loading progress
            this.updateLoadingProgress(10, 'Initializing core systems...');
            
            // Initialize p5.js with WebGL
            await this.initializeP5();
            this.updateLoadingProgress(20, 'Setting up WebGL context...');
            
            // Initialize all systems
            await this.initializeSystems();
            this.updateLoadingProgress(40, 'Loading shaders...');
            
            // Load assets
            await this.loadAssets();
            this.updateLoadingProgress(60, 'Creating 3D objects...');
            
            // Create game objects
            this.createGameObjects();
            this.updateLoadingProgress(80, 'Initializing AI neural network...');
            
            // Initialize AI
            this.initializeAI();
            this.updateLoadingProgress(95, 'Finalizing systems...');
            
            // Setup event listeners
            this.setupEventListeners();
            
            // Start the game loop
            this.updateLoadingProgress(100, 'Launch sequence complete!');
            setTimeout(() => this.startGame(), 1000);
            
        } catch (error) {
            console.error('❌ Engine initialization failed:', error);
            this.showError('Failed to initialize game engine: ' + error.message);
        }
    }
    
    initializeP5() {
        return new Promise((resolve) => {
            console.log('🎨 Initializing p5.js canvas...');
            
            // Use instance mode to avoid global function issues
            if (typeof createCanvas === 'undefined' && typeof p5 === 'function') {
                console.log('💡 Creating p5 instance to access createCanvas...');
                
                // Create a p5 instance to get access to createCanvas and other functions
                const tempSketch = (p) => {
                    p.setup = () => {
                        // Transfer canvas creation to our engine
                        const canvas = p.createCanvas(window.innerWidth, window.innerHeight, p.WEBGL);
                        canvas.parent(document.body);
                        canvas.id('game-canvas');
                        
                        this.p5Instance = p;
                        this.canvas = canvas.canvas;
                        this.gl = this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');
                        
                        if (!this.gl) {
                            throw new Error('WebGL not supported');
                        }
                        
                        // Enable WebGL features
                        this.gl.enable(this.gl.DEPTH_TEST);
                        this.gl.enable(this.gl.BLEND);
                        this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
                        
                        // Expose p5.js functions globally for compatibility
                        const exposeFunction = (name, func) => {
                            if (typeof func === 'function') {
                                window[name] = func.bind(p);
                            }
                        };
                        
                        // Core functions needed by the game
                        exposeFunction('createVector', p.createVector);
                        exposeFunction('map', p.map);
                        exposeFunction('lerp', p.lerp);
                        exposeFunction('noise', p.noise);
                        exposeFunction('random', p.random);
                        exposeFunction('sin', p.sin);
                        exposeFunction('cos', p.cos);
                        exposeFunction('dist', p.dist);
                        exposeFunction('constrain', p.constrain);
                        
                        // Expose p5.Vector if available
                        if (p.constructor && p.constructor.Vector) {
                            window.p5 = { Vector: p.constructor.Vector };
                        }
                        
                        // Set up p5.js callbacks
                        p.draw = () => this.gameLoop();
                        p.windowResized = () => this.handleResize();
                        
                        console.log('✅ p5.js instance created successfully');
                        resolve();
                    };
                };
                
                new p5(tempSketch);
                return;
            }
            
            // Fallback to global mode if available
            window.setup = () => {
                const canvas = createCanvas(window.innerWidth, window.innerHeight, WEBGL);
                canvas.parent(document.body);
                canvas.id('game-canvas');
                
                this.p5Instance = window;
                this.canvas = canvas.canvas;
                this.gl = this.canvas.getContext('webgl') || this.canvas.getContext('experimental-webgl');
                
                if (!this.gl) {
                    throw new Error('WebGL not supported');
                }
                
                // Enable WebGL features
                this.gl.enable(this.gl.DEPTH_TEST);
                this.gl.enable(this.gl.BLEND);
                this.gl.blendFunc(this.gl.SRC_ALPHA, this.gl.ONE_MINUS_SRC_ALPHA);
                
                resolve();
            };
            
            window.draw = () => this.gameLoop();
            window.windowResized = () => this.handleResize();
        });
    }
    
    async initializeSystems() {
        // Initialize all game systems
        this.physics = new PhysicsEngine();
        this.audioEngine = new CyberpunkPongAudio();
        this.shaderManager = new ShaderManager(this.gl);
        this.particleSystem = new ParticleSystemManager();
        this.ui = new CyberpunkUI();
        this.performance = new PerformanceManager();
        this.powerUpManager = new PowerUpManager();
        
        // Initialize audio
        await this.audioEngine.initialize();
        console.log('🎵 Audio system initialized');
    }
    
    async loadAssets() {
        // Load shaders
        const shaderPromises = [
            this.shaderManager.loadShader('arena', 'shaders/arena_vertex.glsl', 'shaders/arena_fragment.glsl'),
            this.shaderManager.loadShader('particle', 'shaders/particle_vertex.glsl', 'shaders/particle_fragment.glsl'),
            this.shaderManager.loadShader('postprocess', null, 'shaders/postprocess_fragment.glsl')
        ];
        
        await Promise.all(shaderPromises);
        console.log('🎨 Shaders loaded successfully');
    }
    
    createGameObjects() {
        // Create ball
        this.ball = new Ball({
            position: createVector(0, 0, 0),
            radius: 0.2,
            material: 'energyBall'
        });
        
        // Create player paddle (behind camera)
        this.playerPaddle = new Paddle({
            position: createVector(0, 0, -8),
            size: createVector(1.2, 2.4, 0.2),
            type: 'player',
            material: 'holoPaddle'
        });
        
        // Create AI paddle (far end)
        this.aiPaddle = new Paddle({
            position: createVector(0, 0, 8),
            size: createVector(1.2, 2.4, 0.2),
            type: 'ai',
            material: 'holoPaddle'
        });
        
        // Create arena
        this.arena = new Arena({
            size: createVector(12, 8, 16),
            material: 'arenaFloor'
        });
        
        console.log('🎮 Game objects created');
    }
    
    initializeAI() {
        this.ai = new CyberpunkAI(this.gameState.difficulty);
        console.log(`🤖 AI initialized - Difficulty: ${this.ai.getDifficultyName()}`);
    }
    
    setupEventListeners() {
        // Mouse input
        document.addEventListener('mousemove', (e) => {
            this.input.mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
            this.input.mouse.y = -((e.clientY / window.innerHeight) * 2 - 1);
        });
        
        document.addEventListener('mousedown', (e) => {
            this.input.mouse.pressed = true;
        });
        
        document.addEventListener('mouseup', (e) => {
            this.input.mouse.pressed = false;
        });
        
        // Wheel input for paddle spin
        document.addEventListener('wheel', (e) => {
            this.input.wheel = e.deltaY * 0.001;
        });
        
        // Keyboard input
        document.addEventListener('keydown', (e) => {
            this.input.keys.add(e.code);
            
            // Handle immediate actions
            if (e.code === 'Space') {
                e.preventDefault();
                this.activatePowerUp();
            }
        });
        
        document.addEventListener('keyup', (e) => {
            this.input.keys.delete(e.code);
        });
        
        // Difficulty selection
        document.querySelectorAll('.difficulty-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const level = parseInt(e.currentTarget.dataset.level);
                this.setDifficulty(level);
                this.startNewGame();
            });
        });
        
        // Audio controls
        document.getElementById('audio-toggle').addEventListener('click', () => {
            this.audioEngine.toggleMute();
        });
        
        document.getElementById('master-volume').addEventListener('input', (e) => {
            this.audioEngine.setVolume(e.target.value / 100);
        });
        
        console.log('🎯 Event listeners registered');
    }
    
    gameLoop() {
        const currentTime = millis();
        const deltaTime = (currentTime - (this.lastFrameTime || currentTime)) / 1000;
        this.lastFrameTime = currentTime;
        
        // Update performance monitoring
        this.updatePerformanceTracking();
        
        // Update based on game state
        switch (this.gameState.phase) {
            case 'playing':
                this.updateGameplay(deltaTime);
                break;
            case 'menu':
                this.updateMenu(deltaTime);
                break;
            case 'paused':
                this.updatePause(deltaTime);
                break;
        }
        
        // Always update audio and UI
        this.audioEngine.update(deltaTime, this.gameState);
        this.ui.update(this.gameState);
        
        // Render the frame
        this.render(deltaTime);
    }
    
    updateGameplay(deltaTime) {
        this.gameState.gameTime += deltaTime;
        
        // Update input
        this.updateInput(deltaTime);
        
        // Update physics
        this.physics.update(deltaTime);
        
        // Update ball
        this.ball.update(deltaTime);
        
        // Update paddles
        this.playerPaddle.update(deltaTime);
        this.aiPaddle.update(deltaTime);
        
        // Update AI
        this.ai.update(deltaTime, this.ball, this.aiPaddle);
        
        // Update power-ups
        this.powerUpManager.update(deltaTime);
        
        // Update particles
        this.particleSystem.update(deltaTime);
        
        // Check collisions
        this.checkCollisions();
        
        // Check win conditions
        this.checkWinConditions();
        
        // Update shader uniforms
        this.updateShaderUniforms(deltaTime);
    }
    
    updateInput(deltaTime) {
        // Update player paddle based on mouse input
        const mouseWorldPos = this.screenToWorldPos(this.input.mouse.x, this.input.mouse.y);
        this.playerPaddle.setTargetPosition(mouseWorldPos.x, mouseWorldPos.y);
        
        // Apply paddle spin from wheel input
        if (this.input.wheel !== 0) {
            this.playerPaddle.addSpin(this.input.wheel);
            this.input.wheel = 0;
        }
        
        // Handle power shot
        if (this.input.mouse.pressed) {
            this.playerPaddle.chargePowerShot(deltaTime);
        } else {
            this.playerPaddle.releasePowerShot();
        }
    }
    
    checkCollisions() {
        // Ball-Paddle collisions
        if (this.ball.checkCollision(this.playerPaddle)) {
            this.handlePaddleCollision(this.playerPaddle, 'player');
        }
        
        if (this.ball.checkCollision(this.aiPaddle)) {
            this.handlePaddleCollision(this.aiPaddle, 'ai');
        }
        
        // Ball-Arena collisions
        const arenaCollision = this.arena.checkBallCollision(this.ball);
        if (arenaCollision) {
            this.handleArenaCollision(arenaCollision);
        }
        
        // Ball out of bounds
        if (this.ball.position.z < -10) {
            this.handleScore('ai');
        } else if (this.ball.position.z > 10) {
            this.handleScore('player');
        }
    }
    
    handlePaddleCollision(paddle, player) {
        // Calculate collision response
        const collisionData = this.physics.calculatePaddleCollision(this.ball, paddle);
        
        // Apply physics response
        this.ball.velocity = collisionData.newVelocity;
        this.ball.spin = collisionData.newSpin;
        
        // Create visual effects
        this.particleSystem.createImpactEffect(collisionData.contactPoint, collisionData.intensity);
        
        // Play audio
        this.audioEngine.playPaddleHit(collisionData.intensity, player);
        
        // Update score and combo
        if (player === 'player') {
            this.updatePlayerScore(collisionData);
        }
        
        // Screen shake effect
        this.ui.addScreenShake(collisionData.intensity * 0.1);
        
        console.log(`🏓 Paddle collision - ${player}, velocity: ${this.ball.velocity.mag().toFixed(2)}`);
    }
    
    handleArenaCollision(collision) {
        // Reflect ball off arena wall
        this.ball.velocity.reflect(collision.normal);
        this.ball.velocity.mult(0.95); // Energy loss
        
        // Create wall impact effect
        this.particleSystem.createWallImpact(collision.point, collision.normal);
        
        // Play wall hit sound
        this.audioEngine.playWallHit(this.ball.velocity.mag());
        
        // Light up arena panel
        this.arena.activatePanel(collision.panelId);
    }
    
    handleScore(scorer) {
        this.gameState.score[scorer]++;
        
        if (scorer === 'player') {
            this.audioEngine.playScorePositive();
            this.ui.showMessage('SCORE!', '#00ffff');
        } else {
            this.audioEngine.playScoreNegative();
            this.ui.showMessage('AI SCORES', '#ff0040');
            this.gameState.combo = 1.0;
            this.gameState.consecutiveHits = 0;
        }
        
        // Reset ball
        this.resetBall();
        
        console.log(`🏆 Score - Player: ${this.gameState.score.player}, AI: ${this.gameState.score.ai}`);
    }
    
    updatePlayerScore(collisionData) {
        let basePoints = 10;
        let bonusPoints = 0;
        
        // Velocity bonus
        bonusPoints += Math.min(collisionData.velocity * 0.5, 20);
        
        // Precision bonus
        if (collisionData.precision > 0.8) {
            bonusPoints += 50;
        }
        
        // Style bonus
        if (collisionData.spinIntensity > 0.5) {
            bonusPoints += 25;
        }
        
        // Apply combo multiplier
        const totalPoints = (basePoints + bonusPoints) * this.gameState.combo;
        
        // Update combo
        this.gameState.consecutiveHits++;
        this.gameState.combo = 1.0 + (this.gameState.consecutiveHits * 0.1);
        
        // Add to score
        this.gameState.score.player += Math.floor(totalPoints);
        
        // Show score popup
        this.ui.showScorePopup(totalPoints, this.gameState.combo);
    }
    
    resetBall() {
        this.ball.position = createVector(0, 0, 0);
        this.ball.velocity = createVector(
            (Math.random() - 0.5) * 2,
            (Math.random() - 0.5) * 2,
            Math.random() > 0.5 ? 5 : -5
        );
        this.ball.spin = createVector(0, 0, 0);
        
        // Reset power-ups
        this.powerUpManager.clearActivePowerUps();
    }
    
    activatePowerUp() {
        const activePowerUp = this.powerUpManager.getActivePowerUp();
        if (activePowerUp) {
            this.powerUpManager.activatePowerUp(activePowerUp, this);
            this.ui.showPowerUpActivation(activePowerUp);
        }
    }
    
    render(deltaTime) {
        // Clear the screen with cyberpunk background
        background(0, 5, 20);
        
        // Update camera for first-person view
        this.updateCamera();
        
        // Render arena with cyberpunk shader
        this.renderArena();
        
        // Render game objects
        this.renderBall();
        this.renderPaddles();
        
        // Render particle effects
        this.particleSystem.render();
        
        // Render power-ups
        this.powerUpManager.render();
        
        // Render trajectory prediction
        this.renderTrajectoryPrediction();
        
        // Apply post-processing effects
        this.applyPostProcessing();
    }
    
    updateCamera() {
        // First-person view from behind player paddle
        const paddlePos = this.playerPaddle.position;
        camera(
            paddlePos.x, paddlePos.y, paddlePos.z - 2, // Camera position
            0, 0, 0, // Look at center
            0, 1, 0  // Up vector
        );
    }
    
    renderArena() {
        push();
        this.shaderManager.useShader('arena', {
            uTime: this.gameState.gameTime,
            uBallPosition: [this.ball.position.x, this.ball.position.y, this.ball.position.z],
            uBallVelocity: this.ball.velocity.mag(),
            uGlowColor: [0.0, 1.0, 1.0],
            uSecondaryColor: [1.0, 0.0, 1.0],
            uGlitchIntensity: this.powerUpManager.isActive('arena_hack') ? 0.3 : 0.1
        });
        
        this.arena.render();
        pop();
    }
    
    renderBall() {
        push();
        translate(this.ball.position.x, this.ball.position.y, this.ball.position.z);
        
        // Apply energy ball material
        fill(0, 255, 255);
        emissiveMaterial(0, 255, 255);
        
        // Add glow effect based on velocity
        const glowIntensity = map(this.ball.velocity.mag(), 0, 20, 0.5, 2.0);
        stroke(0, 255, 255, glowIntensity * 255);
        strokeWeight(0.1);
        
        sphere(this.ball.radius);
        pop();
        
        // Render ball trail
        this.particleSystem.renderBallTrail(this.ball);
    }
    
    renderPaddles() {
        // Player paddle (semi-transparent, behind camera)
        push();
        translate(this.playerPaddle.position.x, this.playerPaddle.position.y, this.playerPaddle.position.z);
        
        fill(0, 255, 255, 100);
        stroke(0, 255, 255);
        strokeWeight(0.05);
        box(this.playerPaddle.size.x, this.playerPaddle.size.y, this.playerPaddle.size.z);
        pop();
        
        // AI paddle (visible in distance)
        push();
        translate(this.aiPaddle.position.x, this.aiPaddle.position.y, this.aiPaddle.position.z);
        
        fill(255, 0, 255, 150);
        stroke(255, 0, 255);
        strokeWeight(0.05);
        box(this.aiPaddle.size.x, this.aiPaddle.size.y, this.aiPaddle.size.z);
        pop();
    }
    
    renderTrajectoryPrediction() {
        if (this.gameState.difficulty <= 2) {
            const prediction = this.physics.predictTrajectory(this.ball, 3);
            
            stroke(255, 255, 0, 100);
            strokeWeight(0.02);
            noFill();
            
            beginShape();
            for (let i = 0; i < prediction.length; i++) {
                const point = prediction[i];
                vertex(point.x, point.y, point.z);
            }
            endShape();
        }
    }
    
    applyPostProcessing() {
        // Apply cyberpunk post-processing effects
        if (this.shaderManager.hasShader('postprocess')) {
            this.shaderManager.useShader('postprocess', {
                uTime: this.gameState.gameTime,
                uGlitchIntensity: this.powerUpManager.isActive('emp_burst') ? 0.5 : 0.1,
                uChromaticAberration: this.ball.velocity.mag() / 20,
                uVignette: 0.3
            });
        }
    }
    
    updatePerformanceTracking() {
        this.frameHistory.push(frameRate());
        if (this.frameHistory.length > 60) {
            this.frameHistory.shift();
        }
        
        const avgFrameRate = this.frameHistory.reduce((a, b) => a + b) / this.frameHistory.length;
        this.performance.monitor(avgFrameRate);
        
        // Update UI
        document.getElementById('fps-value').textContent = Math.round(avgFrameRate);
        document.getElementById('quality-level').textContent = this.performance.currentQuality.toUpperCase();
    }
    
    updateLoadingProgress(percent, message) {
        const progressBar = document.getElementById('loading-progress');
        const tipElement = document.getElementById('loading-tip');
        
        if (progressBar) {
            progressBar.style.width = percent + '%';
        }
        
        if (tipElement) {
            tipElement.textContent = message;
        }
    }
    
    startGame() {
        // Hide loading screen
        document.getElementById('loading-screen').classList.add('hidden');
        
        // Show difficulty selection
        this.gameState.phase = 'menu';
        document.getElementById('game-ui').classList.remove('hidden');
        
        console.log('🎮 Game ready - Select difficulty to start!');
    }
    
    setDifficulty(level) {
        this.gameState.difficulty = level;
        this.ai.setDifficulty(level);
        
        // Hide difficulty selector
        document.querySelector('.difficulty-selector').classList.add('hidden');
        
        console.log(`⚡ Difficulty set to level ${level}`);
    }
    
    startNewGame() {
        this.gameState.phase = 'playing';
        this.gameState.score = { player: 0, ai: 0 };
        this.gameState.combo = 1.0;
        this.gameState.consecutiveHits = 0;
        this.gameState.gameTime = 0;
        
        this.resetBall();
        
        // Start background music
        this.audioEngine.startGameplayMusic();
        
        console.log('🚀 New game started!');
    }
    
    checkWinConditions() {
        const winScore = 11;
        
        if (this.gameState.score.player >= winScore) {
            this.endGame('player');
        } else if (this.gameState.score.ai >= winScore) {
            this.endGame('ai');
        }
    }
    
    endGame(winner) {
        this.gameState.phase = 'gameOver';
        
        if (winner === 'player') {
            this.ui.showMessage('VICTORY!', '#00ffff');
            this.audioEngine.playVictory();
        } else {
            this.ui.showMessage('DEFEAT', '#ff0040');
            this.audioEngine.playDefeat();
        }
        
        // Show restart option
        setTimeout(() => {
            document.querySelector('.difficulty-selector').classList.remove('hidden');
        }, 3000);
        
        console.log(`🏆 Game Over - Winner: ${winner}`);
    }
    
    handleResize() {
        resizeCanvas(window.innerWidth, window.innerHeight);
        this.ui.handleResize();
    }
    
    screenToWorldPos(screenX, screenY) {
        // Convert screen coordinates to world space on paddle plane
        const worldX = screenX * 4; // Scale to arena size
        const worldY = screenY * 3;
        
        return createVector(worldX, worldY, this.playerPaddle.position.z);
    }
    
    showError(message) {
        console.error('💥 Engine Error:', message);
        document.getElementById('loading-tip').textContent = message;
        document.getElementById('loading-tip').style.color = '#ff0040';
    }
}

// Initialize the game when page loads
window.addEventListener('load', () => {
    console.log('🌐 Page loaded - Initializing Cyberpunk Pong 3D...');
    new CyberpunkPongEngine();
});