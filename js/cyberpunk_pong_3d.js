/**
 * Cyberpunk Pong 3D - Core Game Components
 * Ball, Paddle, Arena, and Physics implementations
 */

// ==================== BALL CLASS ====================
class Ball {
    constructor(config) {
        this.position = config.position.copy();
        this.velocity = createVector(
            (Math.random() - 0.5) * 4,
            (Math.random() - 0.5) * 2,
            Math.random() > 0.5 ? 6 : -6
        );
        this.spin = createVector(0, 0, 0);
        this.radius = config.radius || 0.2;
        this.material = config.material || 'energyBall';
        
        // Physics properties
        this.mass = 1.0;
        this.restitution = 0.95;
        this.friction = 0.02;
        this.maxSpeed = 25;
        
        // Visual properties
        this.glowIntensity = 1.0;
        this.trailPositions = [];
        this.maxTrailLength = 20;
        
        // Power-up effects
        this.powerEffects = new Set();
        this.isPhasing = false;
        this.isMultiBall = false;
        this.energyLevel = 1.0;
    }
    
    update(deltaTime) {
        // Apply physics
        this.applyPhysics(deltaTime);
        
        // Update visual effects
        this.updateVisualEffects(deltaTime);
        
        // Update trail
        this.updateTrail();
        
        // Apply power-up effects
        this.applyPowerEffects(deltaTime);
        
        // Constrain to arena bounds (walls)
        this.constrainToArena();
    }
    
    applyPhysics(deltaTime) {
        // Apply subtle gravity
        this.velocity.y -= 1.5 * deltaTime;
        
        // Apply air resistance
        this.velocity.mult(1 - this.friction * deltaTime);
        
        // Apply spin decay
        this.spin.mult(1 - 0.5 * deltaTime);
        
        // Limit maximum speed
        if (this.velocity.mag() > this.maxSpeed) {
            this.velocity.setMag(this.maxSpeed);
        }
        
        // Update position
        this.position.add(p5.Vector.mult(this.velocity, deltaTime));
        
        // Apply spin to movement (Magnus effect)
        const magnusForce = p5.Vector.cross(this.spin, this.velocity, createVector());
        magnusForce.mult(0.1 * deltaTime);
        this.velocity.add(magnusForce);
    }
    
    updateVisualEffects(deltaTime) {
        // Update glow intensity based on velocity
        this.glowIntensity = map(this.velocity.mag(), 0, this.maxSpeed, 0.5, 2.0);
        
        // Update energy level for shader effects
        this.energyLevel = map(this.velocity.mag(), 0, this.maxSpeed, 0.3, 1.5);
    }
    
    updateTrail() {
        // Add current position to trail
        this.trailPositions.push(this.position.copy());
        
        // Limit trail length
        if (this.trailPositions.length > this.maxTrailLength) {
            this.trailPositions.shift();
        }
    }
    
    applyPowerEffects(deltaTime) {
        // Time Dilation effect
        if (this.powerEffects.has('time_dilation')) {
            this.velocity.mult(0.3); // Slow down ball
        }
        
        // Speed boost effect
        if (this.powerEffects.has('speed_boost')) {
            if (this.velocity.mag() < this.maxSpeed * 1.5) {
                this.velocity.mult(1.1);
            }
        }
        
        // Ghost ball phasing
        if (this.powerEffects.has('ghost_ball')) {
            this.isPhasing = true;
        } else {
            this.isPhasing = false;
        }
    }
    
    constrainToArena() {
        const arenaWidth = 6;  // Half width
        const arenaHeight = 4; // Half height
        
        // Side walls
        if (this.position.x > arenaWidth) {
            this.position.x = arenaWidth;
            this.velocity.x *= -this.restitution;
            this.onWallHit('right');
        } else if (this.position.x < -arenaWidth) {
            this.position.x = -arenaWidth;
            this.velocity.x *= -this.restitution;
            this.onWallHit('left');
        }
        
        // Top/bottom walls
        if (this.position.y > arenaHeight) {
            this.position.y = arenaHeight;
            this.velocity.y *= -this.restitution;
            this.onWallHit('top');
        } else if (this.position.y < -arenaHeight) {
            this.position.y = -arenaHeight;
            this.velocity.y *= -this.restitution;
            this.onWallHit('bottom');
        }
    }
    
    onWallHit(wall) {
        // Emit wall hit event for visual/audio effects
        if (window.gameEvents) {
            window.gameEvents.emit('ball.wall.collision', {
                wall: wall,
                position: this.position.copy(),
                velocity: this.velocity.mag(),
                intensity: this.velocity.mag() / this.maxSpeed
            });
        }
    }
    
    checkCollision(paddle) {
        if (this.isPhasing) return false; // Ghost ball passes through
        
        const distance = p5.Vector.dist(this.position, paddle.position);
        const minDistance = this.radius + paddle.getRadius();
        
        // Detailed collision check
        if (distance < minDistance) {
            const boxCollision = this.checkBoxCollision(paddle);
            return boxCollision;
        }
        
        return false;
    }
    
    checkBoxCollision(paddle) {
        const ballPos = this.position;
        const paddlePos = paddle.position;
        const paddleSize = paddle.size;
        
        // Check if ball is within paddle bounds
        const xDist = Math.abs(ballPos.x - paddlePos.x);
        const yDist = Math.abs(ballPos.y - paddlePos.y);
        const zDist = Math.abs(ballPos.z - paddlePos.z);
        
        const xInside = xDist < (paddleSize.x / 2 + this.radius);
        const yInside = yDist < (paddleSize.y / 2 + this.radius);
        const zInside = zDist < (paddleSize.z / 2 + this.radius);
        
        return xInside && yInside && zInside;
    }
    
    addPowerEffect(effectName, duration) {
        this.powerEffects.add(effectName);
        
        // Remove effect after duration
        setTimeout(() => {
            this.powerEffects.delete(effectName);
        }, duration * 1000);
    }
    
    getVelocityColor() {
        const speed = this.velocity.mag();
        if (speed < 5) return color(0, 255, 255);      // Cyan - slow
        if (speed < 15) return color(0, 153, 255);     // Blue - medium  
        if (speed < 25) return color(255, 255, 0);     // Yellow - fast
        return color(255, 0, 64);                      // Red - extreme
    }
}

// ==================== PADDLE CLASS ====================
class Paddle {
    constructor(config) {
        this.position = config.position.copy();
        this.size = config.size || createVector(1.2, 2.4, 0.2);
        this.type = config.type || 'player';
        this.material = config.material || 'holoPaddle';
        
        // Movement properties
        this.velocity = createVector(0, 0, 0);
        this.targetPosition = this.position.copy();
        this.maxSpeed = config.maxSpeed || 15;
        this.acceleration = config.acceleration || 25;
        
        // Spin control
        this.spinAmount = 0;
        this.spinDecay = 3; // How fast spin decays
        
        // Power shot
        this.powerChargeTime = 0;
        this.maxPowerCharge = 2; // seconds
        this.isChargingPower = false;
        
        // Visual effects
        this.glowIntensity = 1.0;
        this.edgeGlow = 0.5;
        this.lastHitTime = 0;
        
        // Power-up effects
        this.sizeMultiplier = 1.0;
        this.magneticRadius = 0;
        this.autoAimStrength = 0;
    }
    
    update(deltaTime) {
        // Update movement towards target
        this.updateMovement(deltaTime);
        
        // Update spin decay
        this.updateSpin(deltaTime);
        
        // Update power shot
        this.updatePowerShot(deltaTime);
        
        // Update visual effects
        this.updateVisualEffects(deltaTime);
        
        // Apply constraints
        this.applyConstraints();
    }
    
    updateMovement(deltaTime) {
        // Calculate movement towards target
        const direction = p5.Vector.sub(this.targetPosition, this.position);
        const distance = direction.mag();
        
        if (distance > 0.1) {
            direction.normalize();
            direction.mult(this.acceleration * deltaTime);
            this.velocity.add(direction);
        }
        
        // Apply friction
        this.velocity.mult(1 - 5 * deltaTime);
        
        // Limit speed
        if (this.velocity.mag() > this.maxSpeed) {
            this.velocity.setMag(this.maxSpeed);
        }
        
        // Update position
        this.position.add(p5.Vector.mult(this.velocity, deltaTime));
    }
    
    updateSpin(deltaTime) {
        this.spinAmount *= (1 - this.spinDecay * deltaTime);
    }
    
    updatePowerShot(deltaTime) {
        if (this.isChargingPower) {
            this.powerChargeTime = Math.min(
                this.powerChargeTime + deltaTime,
                this.maxPowerCharge
            );
        }
    }
    
    updateVisualEffects(deltaTime) {
        // Update glow based on recent activity
        const timeSinceHit = millis() / 1000 - this.lastHitTime;
        this.glowIntensity = map(timeSinceHit, 0, 2, 2.0, 0.8, true);
        
        // Power shot charging effect
        if (this.isChargingPower) {
            this.edgeGlow = map(this.powerChargeTime, 0, this.maxPowerCharge, 0.5, 2.0);
        } else {
            this.edgeGlow *= (1 - 2 * deltaTime);
        }
    }
    
    applyConstraints() {
        const arenaWidth = 5.5;
        const arenaHeight = 3.5;
        
        // Constrain to arena bounds
        this.position.x = constrain(this.position.x, -arenaWidth, arenaWidth);
        this.position.y = constrain(this.position.y, -arenaHeight, arenaHeight);
    }
    
    setTargetPosition(x, y, z) {
        this.targetPosition.set(x, y, z || this.position.z);
        
        // Auto-aim assistance for lower difficulties
        if (this.autoAimStrength > 0 && window.game && window.game.ball) {
            const ball = window.game.ball;
            const aimAssist = p5.Vector.sub(ball.position, this.position);
            aimAssist.mult(this.autoAimStrength * 0.5);
            this.targetPosition.add(aimAssist);
        }
    }
    
    addSpin(amount) {
        this.spinAmount = constrain(this.spinAmount + amount, -5, 5);
    }
    
    chargePowerShot(deltaTime) {
        this.isChargingPower = true;
        this.updatePowerShot(deltaTime);
    }
    
    releasePowerShot() {
        const powerLevel = this.powerChargeTime / this.maxPowerCharge;
        this.isChargingPower = false;
        this.powerChargeTime = 0;
        
        return powerLevel;
    }
    
    getRadius() {
        return Math.max(this.size.x, this.size.y, this.size.z) / 2;
    }
    
    getEffectiveSize() {
        return p5.Vector.mult(this.size, this.sizeMultiplier);
    }
    
    onHit() {
        this.lastHitTime = millis() / 1000;
        this.glowIntensity = 2.0;
    }
    
    // AI-specific methods
    calculateOptimalPosition(ball) {
        if (this.type !== 'ai') return this.position;
        
        // Predict where ball will be when it reaches paddle Z position
        const timeToReach = Math.abs(ball.position.z - this.position.z) / Math.abs(ball.velocity.z);
        
        const futureX = ball.position.x + (ball.velocity.x * timeToReach);
        const futureY = ball.position.y + (ball.velocity.y * timeToReach);
        
        return createVector(futureX, futureY, this.position.z);
    }
}

// ==================== ARENA CLASS ====================
class Arena {
    constructor(config) {
        this.size = config.size || createVector(12, 8, 16);
        this.material = config.material || 'arenaFloor';
        
        // Visual grid
        this.gridSpacing = 1.0;
        this.gridAlpha = 0.6;
        this.gridGlowIntensity = 1.0;
        
        // Interactive panels
        this.wallPanels = [];
        this.activePanels = new Set();
        
        // Distance markers
        this.distanceMarkers = [];
        
        this.initializeStructure();
    }
    
    initializeStructure() {
        // Create wall panels for collision effects
        const panelSize = 1.0;
        
        // Left and right walls
        for (let y = -this.size.y/2; y < this.size.y/2; y += panelSize) {
            for (let z = -this.size.z/2; z < this.size.z/2; z += panelSize) {
                this.wallPanels.push({
                    id: this.wallPanels.length,
                    position: createVector(-this.size.x/2, y, z),
                    normal: createVector(1, 0, 0),
                    side: 'left'
                });
                
                this.wallPanels.push({
                    id: this.wallPanels.length,
                    position: createVector(this.size.x/2, y, z),
                    normal: createVector(-1, 0, 0),
                    side: 'right'
                });
            }
        }
        
        // Top and bottom walls
        for (let x = -this.size.x/2; x < this.size.x/2; x += panelSize) {
            for (let z = -this.size.z/2; z < this.size.z/2; z += panelSize) {
                this.wallPanels.push({
                    id: this.wallPanels.length,
                    position: createVector(x, -this.size.y/2, z),
                    normal: createVector(0, 1, 0),
                    side: 'bottom'
                });
                
                this.wallPanels.push({
                    id: this.wallPanels.length,
                    position: createVector(x, this.size.y/2, z),
                    normal: createVector(0, -1, 0),
                    side: 'top'
                });
            }
        }
        
        // Create distance markers
        for (let z = -this.size.z/2; z <= this.size.z/2; z += 2) {
            this.distanceMarkers.push({
                position: createVector(0, 0, z),
                radius: 1.5,
                opacity: map(Math.abs(z), 0, this.size.z/2, 1.0, 0.3)
            });
        }
    }
    
    render() {
        this.renderFloor();
        this.renderWalls();
        this.renderDistanceMarkers();
        this.renderGrid();
    }
    
    renderFloor() {
        push();
        translate(0, this.size.y/2, 0);
        rotateX(PI/2);
        
        // Use arena shader if available
        fill(0, 20, 40, 100);
        stroke(0, 255, 255, this.gridAlpha * 255);
        strokeWeight(0.02);
        
        // Draw floor plane
        plane(this.size.x, this.size.z);
        pop();
    }
    
    renderWalls() {
        stroke(0, 255, 255, 60);
        strokeWeight(0.01);
        noFill();
        
        // Side walls
        push();
        translate(-this.size.x/2, 0, 0);
        rotateY(PI/2);
        plane(this.size.z, this.size.y);
        pop();
        
        push();
        translate(this.size.x/2, 0, 0);
        rotateY(-PI/2);
        plane(this.size.z, this.size.y);
        pop();
        
        // Top wall
        push();
        translate(0, -this.size.y/2, 0);
        rotateX(-PI/2);
        plane(this.size.x, this.size.z);
        pop();
        
        // Draw active panels with glow
        this.renderActivePanels();
    }
    
    renderActivePanels() {
        for (const panelId of this.activePanels) {
            const panel = this.wallPanels[panelId];
            if (panel) {
                push();
                translate(panel.position.x, panel.position.y, panel.position.z);
                
                fill(0, 255, 255, 150);
                stroke(0, 255, 255);
                strokeWeight(0.05);
                
                // Different shapes for different walls
                if (panel.side === 'left' || panel.side === 'right') {
                    rotateY(PI/2);
                }
                plane(1, 1);
                pop();
            }
        }
    }
    
    renderDistanceMarkers() {
        stroke(255, 255, 0, 100);
        strokeWeight(0.02);
        noFill();
        
        for (const marker of this.distanceMarkers) {
            push();
            translate(marker.position.x, marker.position.y, marker.position.z);
            
            const alpha = marker.opacity * 100;
            stroke(255, 255, 0, alpha);
            
            // Animated pulsing ring
            const pulseScale = 1 + 0.1 * sin(millis() * 0.003 + marker.position.z);
            scale(pulseScale);
            
            circle(0, 0, marker.radius * 2);
            pop();
        }
    }
    
    renderGrid() {
        stroke(0, 255, 255, this.gridAlpha * 50);
        strokeWeight(0.005);
        
        // Floor grid lines
        const halfX = this.size.x / 2;
        const halfZ = this.size.z / 2;
        const floorY = this.size.y / 2;
        
        // X direction lines
        for (let x = -halfX; x <= halfX; x += this.gridSpacing) {
            line(x, floorY, -halfZ, x, floorY, halfZ);
        }
        
        // Z direction lines  
        for (let z = -halfZ; z <= halfZ; z += this.gridSpacing) {
            line(-halfX, floorY, z, halfX, floorY, z);
        }
    }
    
    checkBallCollision(ball) {
        const ballPos = ball.position;
        const ballRadius = ball.radius;
        
        // Check each wall
        const collisions = [];
        
        // Left wall
        if (ballPos.x - ballRadius <= -this.size.x/2) {
            collisions.push({
                point: createVector(-this.size.x/2, ballPos.y, ballPos.z),
                normal: createVector(1, 0, 0),
                panelId: this.findNearestPanel(ballPos, 'left')
            });
        }
        
        // Right wall
        if (ballPos.x + ballRadius >= this.size.x/2) {
            collisions.push({
                point: createVector(this.size.x/2, ballPos.y, ballPos.z),
                normal: createVector(-1, 0, 0),
                panelId: this.findNearestPanel(ballPos, 'right')
            });
        }
        
        // Top wall
        if (ballPos.y - ballRadius <= -this.size.y/2) {
            collisions.push({
                point: createVector(ballPos.x, -this.size.y/2, ballPos.z),
                normal: createVector(0, 1, 0),
                panelId: this.findNearestPanel(ballPos, 'top')
            });
        }
        
        // Bottom wall
        if (ballPos.y + ballRadius >= this.size.y/2) {
            collisions.push({
                point: createVector(ballPos.x, this.size.y/2, ballPos.z),
                normal: createVector(0, -1, 0),
                panelId: this.findNearestPanel(ballPos, 'bottom')
            });
        }
        
        return collisions.length > 0 ? collisions[0] : null;
    }
    
    findNearestPanel(position, side) {
        let nearestPanel = null;
        let nearestDistance = Infinity;
        
        for (const panel of this.wallPanels) {
            if (panel.side === side) {
                const distance = p5.Vector.dist(position, panel.position);
                if (distance < nearestDistance) {
                    nearestDistance = distance;
                    nearestPanel = panel;
                }
            }
        }
        
        return nearestPanel ? nearestPanel.id : 0;
    }
    
    activatePanel(panelId, duration = 2000) {
        this.activePanels.add(panelId);
        
        // Deactivate after duration
        setTimeout(() => {
            this.activePanels.delete(panelId);
        }, duration);
    }
    
    updateBallProximity(ballPosition) {
        // Update grid glow intensity based on ball proximity
        const distanceToCenter = p5.Vector.dist(ballPosition, createVector(0, 0, 0));
        this.gridGlowIntensity = map(distanceToCenter, 0, 8, 2.0, 0.5, true);
    }
}

// ==================== PHYSICS ENGINE ====================
class PhysicsEngine {
    constructor() {
        this.gravity = -9.81;
        this.airResistance = 0.01;
        this.restitution = 0.95;
    }
    
    update(deltaTime) {
        // Physics updates are handled by individual objects
        // This could be expanded for global physics simulations
    }
    
    calculatePaddleCollision(ball, paddle) {
        const contactPoint = ball.position.copy();
        const paddlePos = paddle.position;
        
        // Calculate collision normal
        let normal = p5.Vector.sub(contactPoint, paddlePos);
        normal.normalize();
        
        // Special case for paddle facing (mainly Z direction)
        if (paddle.type === 'player') {
            normal.z = Math.abs(normal.z); // Always bounce back
        } else {
            normal.z = -Math.abs(normal.z); // Always bounce forward
        }
        
        // Calculate relative velocity
        const relativeVelocity = p5.Vector.sub(ball.velocity, paddle.velocity);
        const velocityAlongNormal = p5.Vector.dot(relativeVelocity, normal);
        
        // Don't resolve if velocities are separating
        if (velocityAlongNormal > 0) {
            return null;
        }
        
        // Calculate collision impulse
        const impulse = -(1 + this.restitution) * velocityAlongNormal;
        const impulseVector = p5.Vector.mult(normal, impulse);
        
        // Calculate new velocity
        const newVelocity = p5.Vector.add(ball.velocity, impulseVector);
        
        // Add paddle velocity transfer
        newVelocity.add(p5.Vector.mult(paddle.velocity, 0.5));
        
        // Apply spin from paddle
        const newSpin = this.calculateSpinTransfer(ball, paddle, contactPoint);
        
        // Power shot bonus
        const powerLevel = paddle.releasePowerShot();
        if (powerLevel > 0) {
            newVelocity.mult(1 + powerLevel * 0.5);
            console.log(`⚡ Power shot: ${(powerLevel * 100).toFixed(0)}% power`);
        }
        
        // Calculate impact intensity for effects
        const intensity = newVelocity.mag() / 20; // Normalize to 0-1
        
        return {
            newVelocity: newVelocity,
            newSpin: newSpin,
            contactPoint: contactPoint,
            normal: normal,
            intensity: intensity,
            velocity: newVelocity.mag(),
            precision: this.calculatePrecision(contactPoint, paddle),
            spinIntensity: newSpin.mag(),
            powerLevel: powerLevel
        };
    }
    
    calculateSpinTransfer(ball, paddle, contactPoint) {
        const newSpin = ball.spin.copy();
        
        // Add spin from paddle rotation
        if (paddle.spinAmount !== 0) {
            newSpin.y += paddle.spinAmount * 2;
        }
        
        // Add spin from contact offset
        const offset = p5.Vector.sub(contactPoint, paddle.position);
        newSpin.x += offset.y * 0.5; // Top/bottom contact creates X spin
        newSpin.y += offset.x * 0.5; // Left/right contact creates Y spin
        
        return newSpin;
    }
    
    calculatePrecision(contactPoint, paddle) {
        const offset = p5.Vector.sub(contactPoint, paddle.position);
        const paddleRadius = paddle.getRadius();
        const distance = offset.mag();
        
        // Precision is higher when hit near center
        return 1 - (distance / paddleRadius);
    }
    
    predictTrajectory(ball, bounces = 3) {
        const prediction = [];
        
        // Create simulation state
        let simPos = ball.position.copy();
        let simVel = ball.velocity.copy();
        const deltaTime = 0.1;
        const maxSteps = 100;
        
        prediction.push(simPos.copy());
        
        let bounceCount = 0;
        let stepCount = 0;
        
        while (bounceCount < bounces && stepCount < maxSteps) {
            stepCount++;
            
            // Simulate physics step
            simVel.y -= 1.5 * deltaTime; // Gravity
            simVel.mult(1 - 0.02 * deltaTime); // Air resistance
            simPos.add(p5.Vector.mult(simVel, deltaTime));
            
            // Check for arena collisions
            let bounced = false;
            
            // Wall bounces
            if (simPos.x > 6 || simPos.x < -6) {
                simVel.x *= -0.95;
                simPos.x = constrain(simPos.x, -6, 6);
                bounced = true;
            }
            
            if (simPos.y > 4 || simPos.y < -4) {
                simVel.y *= -0.95;
                simPos.y = constrain(simPos.y, -4, 4);
                bounced = true;
            }
            
            if (bounced) {
                bounceCount++;
                prediction.push(simPos.copy());
            }
            
            // Stop prediction at paddle zones
            if (Math.abs(simPos.z) > 7) {
                break;
            }
            
            // Add point every few steps
            if (stepCount % 3 === 0) {
                prediction.push(simPos.copy());
            }
        }
        
        return prediction;
    }
}

// Export classes for use in main engine
if (typeof window !== 'undefined') {
    window.Ball = Ball;
    window.Paddle = Paddle;
    window.Arena = Arena;
    window.PhysicsEngine = PhysicsEngine;
}