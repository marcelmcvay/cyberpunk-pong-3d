// Ball Particle System Fragment Shader
// Creates glowing particles with distance-based bloom

#ifdef GL_ES
precision mediump float;
#endif

varying float vAge;
varying float vLifetime;
varying float vAlpha;
varying vec3 vColor;
varying float vSize;

uniform float uTime;
uniform bool uHighQuality;

// Smooth circular particle shape
float circle(vec2 coord, float radius) {
    float dist = length(coord - vec2(0.5));
    return 1.0 - smoothstep(radius - 0.1, radius + 0.1, dist);
}

// Glow effect for particles
float glow(vec2 coord, float intensity) {
    float dist = length(coord - vec2(0.5));
    return intensity / (1.0 + dist * dist * 10.0);
}

void main() {
    vec2 coord = gl_PointCoord;
    vec3 color = vColor;
    float alpha = vAlpha;
    
    // Create circular particle shape
    float particle = circle(coord, 0.3);
    
    if (uHighQuality) {
        // High-quality mode: add glow and energy effects
        float glowEffect = glow(coord, 0.8);
        
        // Energy pulse based on particle age
        float pulse = sin(vAge * 10.0) * 0.3 + 0.7;
        
        // Combine particle core and glow
        float finalIntensity = particle + glowEffect * pulse;
        alpha *= finalIntensity;
        
        // Add slight color variation
        color += vec3(pulse * 0.2);
        
    } else {
        // Low-quality mode: simple circular particles
        alpha *= particle;
    }
    
    // Discard fully transparent pixels
    if (alpha < 0.01) discard;
    
    gl_FragColor = vec4(color, alpha);
}