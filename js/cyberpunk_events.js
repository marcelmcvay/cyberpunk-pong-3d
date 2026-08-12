/**
 * Simple Event System for Cyberpunk Pong 3D
 */

class GameEventSystem {
    constructor() {
        this.listeners = new Map();
    }
    
    on(event, callback) {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event).push(callback);
    }
    
    emit(event, data) {
        if (this.listeners.has(event)) {
            for (const callback of this.listeners.get(event)) {
                try {
                    callback(data);
                } catch (error) {
                    console.error(`Event handler error for ${event}:`, error);
                }
            }
        }
    }
    
    off(event, callback) {
        if (this.listeners.has(event)) {
            const callbacks = this.listeners.get(event);
            const index = callbacks.indexOf(callback);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }
}

// Global event system
window.gameEvents = new GameEventSystem();

// Add some default console logging for debugging
window.gameEvents.on('ball.paddle.collision', (data) => {
    console.log('🏓 Paddle hit:', data);
});

window.gameEvents.on('ball.wall.collision', (data) => {
    console.log('🧱 Wall hit:', data);
});

window.gameEvents.on('powerup.collected', (data) => {
    console.log('⚡ Power-up collected:', data);
});