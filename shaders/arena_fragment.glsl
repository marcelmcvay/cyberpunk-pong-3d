// Cyberpunk Arena Fragment Shader
// Creates the neon grid environment with reactive lighting

#ifdef GL_ES
precision mediump float;
#endif

uniform float uTime;
uniform vec3 uGlowColor;
uniform vec3 uSecondaryColor;
uniform vec3 uBallPosition;
uniform float uBallVelocity;
uniform float uGlitchIntensity;
uniform float uGridScale;
uniform bool uEnableGlitch;

varying vec3 vPosition;
varying vec3 vNormal;
varying vec2 vTexCoord;
varying vec3 vWorldPosition;
varying float vDistanceFromCamera;

// Noise function for glitch effects
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

// Grid pattern generation
float grid(vec2 position, float scale) {
    vec2 grid = abs(fract(position * scale) - 0.5);
    return min(grid.x, grid.y);
}

// Hexagonal grid for wall panels
float hexGrid(vec2 position, float scale) {
    position *= scale;
    vec2 h = vec2(cos(0.52359877), sin(0.52359877)); // 30 degrees
    vec2 a = mod(position, h) - h * 0.5;
    vec2 b = mod(position + h * 0.5, h) - h * 0.5;
    return min(length(a), length(b));
}

// Pulsing animation
float pulse(float speed) {
    return sin(uTime * speed) * 0.5 + 0.5;
}

// Distance-based glow around ball
float ballProximityGlow(vec3 position) {
    float dist = distance(position, uBallPosition);
    return 1.0 / (1.0 + dist * dist * 0.5);
}

// Glitch effect
vec3 applyGlitch(vec3 color, vec2 position) {
    if (!uEnableGlitch) return color;
    
    float noise = random(position + uTime * 0.1);
    float glitchTrigger = step(0.98, noise) * uGlitchIntensity;
    
    if (glitchTrigger > 0.0) {
        // Color channel separation
        vec3 glitched = color;
        glitched.r = color.r * (1.0 + random(position + vec2(1.0, 0.0)) * 0.5);
        glitched.g = color.g * (1.0 + random(position + vec2(0.0, 1.0)) * 0.5);
        glitched.b = color.b * (1.0 + random(position) * 0.5);
        
        // UV displacement
        vec2 displace = vec2(
            random(position + vec2(2.0, 0.0)) - 0.5,
            random(position + vec2(0.0, 2.0)) - 0.5
        ) * glitchTrigger * 0.1;
        
        return mix(color, glitched, glitchTrigger);
    }
    
    return color;
}

void main() {
    vec3 finalColor = vec3(0.0);
    float alpha = 1.0;
    
    // Base dark color
    vec3 baseColor = vec3(0.0, 0.0, 0.05);
    
    // Grid calculations based on surface type
    float gridPattern = 0.0;
    float gridGlow = 0.0;
    
    // Floor grid (XZ plane)
    if (abs(vNormal.y) > 0.9) {
        // Floor surface
        gridPattern = grid(vPosition.xz, uGridScale);
        float majorGrid = grid(vPosition.xz, uGridScale * 0.2); // Major grid lines
        
        // Grid line visibility
        float gridLine = smoothstep(0.02, 0.05, gridPattern);
        float majorGridLine = smoothstep(0.01, 0.03, majorGrid);
        
        // Animated glow
        float gridPulse = pulse(1.0);
        gridGlow = (1.0 - gridLine) * 0.8 + (1.0 - majorGridLine) * 0.4;
        gridGlow *= gridPulse;
        
        // Distance-based opacity for depth perception
        float distanceFade = 1.0 / (1.0 + vDistanceFromCamera * 0.05);
        gridGlow *= distanceFade;
        
    } else {
        // Wall surface - hexagonal pattern
        gridPattern = hexGrid(vTexCoord, 8.0);
        float hexLine = smoothstep(0.08, 0.12, gridPattern);
        
        // Ball proximity reactive lighting
        float proximity = ballProximityGlow(vWorldPosition);
        gridGlow = (1.0 - hexLine) * 0.6 * proximity;
    }
    
    // Apply grid coloring
    vec3 gridColor = mix(uGlowColor, uSecondaryColor, pulse(2.0));
    finalColor = baseColor + gridColor * gridGlow;
    
    // Ball velocity-based environmental glow
    float velocityGlow = uBallVelocity * 0.1;
    finalColor += uGlowColor * velocityGlow * 0.3;
    
    // Fresnel rim lighting for depth
    vec3 viewDir = normalize(-vWorldPosition);
    float fresnel = pow(1.0 - max(dot(vNormal, viewDir), 0.0), 2.0);
    finalColor += uGlowColor * fresnel * 0.2;
    
    // Apply glitch effects
    finalColor = applyGlitch(finalColor, vTexCoord);
    
    // Level-of-detail: reduce intensity for distant objects
    float lodFactor = 1.0 / (1.0 + vDistanceFromCamera * 0.02);
    finalColor *= lodFactor;
    
    // Fade alpha for very distant geometry
    if (vDistanceFromCamera > 50.0) {
        alpha *= 1.0 - (vDistanceFromCamera - 50.0) * 0.01;
    }
    
    gl_FragColor = vec4(finalColor, alpha);
}