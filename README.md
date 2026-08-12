# Cyberpunk Pong 3D

A futuristic 3D Pong game with cyberpunk aesthetics, spatial audio, and neural AI.

## Features

- **3D WebGL Rendering**: Full 3D arena with particle effects
- **Spatial Audio**: Immersive 3D positional audio using Web Audio API
- **Neural AI**: Adaptive AI opponent with multiple difficulty levels
- **Cyberpunk UI**: Glowing neon interface with holographic effects
- **Power-ups**: Time dilation, energy shields, multi-ball, etc.
- **Performance Monitoring**: Real-time FPS and quality adjustment

## Live Demo

🎮 **Play Now**: [Cyberpunk Pong 3D on Netlify](https://cyberpunk-pong-3d.netlify.app)

## Development

Built with:
- **p5.js** for WebGL rendering and canvas management
- **Tone.js** for spatial audio synthesis
- **Custom GLSL shaders** for particle effects and post-processing
- **Vanilla JavaScript** ES6+ with modular architecture

## Local Development

```bash
# Clone the repository
git clone https://github.com/marcelmcvay/cyberpunk-pong-3d.git
cd cyberpunk-pong-3d

# Serve locally (required for shader loading)
python3 -m http.server 8080
# or
npx serve .

# Open http://localhost:8080
```

## Project Structure

```
├── index.html              # Main game entry point
├── js/
│   ├── cyberpunk_pong_engine.js      # Core game engine
│   ├── cyberpunk_pong_3d.js          # 3D objects and physics
│   ├── cyberpunk_pong_systems.js     # Game systems (AI, powerups, etc)
│   ├── cyberpunk_audio_engine.js     # Spatial audio system
│   └── cyberpunk_pong_audio.js       # Audio manager
├── shaders/
│   ├── arena_vertex.glsl             # Arena 3D vertex shader
│   ├── arena_fragment.glsl           # Arena fragment shader
│   ├── particle_vertex.glsl          # Particle system vertex shader
│   ├── particle_fragment.glsl        # Particle effects fragment shader
│   └── postprocess_fragment.glsl     # Post-processing effects
├── css/
│   └── cyberpunk_ui.css              # Cyberpunk UI styling
└── assets/                           # Game assets and textures
```

## Technical Implementation

### p5.js WebGL Integration

The game uses p5.js in instance mode to avoid global namespace conflicts and properly initialize WebGL:

```javascript
const sketch = (p) => {
    p.setup = () => {
        const canvas = p.createCanvas(window.innerWidth, window.innerHeight, p.WEBGL);
        // Expose necessary functions globally for compatibility
        window.createVector = p.createVector.bind(p);
        window.p5 = { Vector: p.constructor.Vector };
    };
};
new p5(sketch);
```

### 3D Spatial Audio

The audio system creates immersive 3D soundscapes using Web Audio API:

```javascript
// Position listener at player paddle
this.listener.positionX.setValueAtTime(paddlePos.x, audioContext.currentTime);
this.listener.positionY.setValueAtTime(paddlePos.y, audioContext.currentTime);
this.listener.positionZ.setValueAtTime(paddlePos.z, audioContext.currentTime);

// Create 3D positioned sound sources
const pannerNode = audioContext.createPanner();
pannerNode.setPosition(ballPos.x, ballPos.y, ballPos.z);
```

### Custom GLSL Shaders

Particle effects and arena rendering use custom WebGL shaders for performance:

```glsl
// Particle vertex shader
attribute vec3 position;
attribute vec3 velocity;
uniform float time;
uniform mat4 transform;

void main() {
    vec3 pos = position + velocity * time;
    gl_Position = transform * vec4(pos, 1.0);
}
```

## Deployment

Automatic deployment to Netlify on push to main branch via GitHub integration.

## License

MIT License - See LICENSE file for details.

## Credits

Created by Marcel McVay as part of the FUI Archive project.