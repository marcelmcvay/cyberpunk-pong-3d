// Ball Particle System Vertex Shader
// Handles particle trail rendering with velocity-based effects

attribute vec3 aPosition;
attribute vec3 aVelocity;
attribute float aAge;
attribute float aLifetime;
attribute float aSize;

uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform float uTime;
uniform vec3 uBallVelocity;
uniform float uVelocityMagnitude;

varying float vAge;
varying float vLifetime;
varying float vAlpha;
varying vec3 vColor;
varying float vSize;

void main() {
    // Calculate particle lifecycle
    float lifeProgress = aAge / aLifetime;
    vAge = aAge;
    vLifetime = aLifetime;
    
    // Velocity-based color intensity
    float velocityIntensity = uVelocityMagnitude / 10.0; // Normalize to reasonable range
    velocityIntensity = clamp(velocityIntensity, 0.2, 1.0);
    
    // Color based on velocity and age
    vec3 baseColor = vec3(0.0, 1.0, 1.0); // Cyan
    vec3 highEnergyColor = vec3(1.0, 1.0, 0.0); // Yellow
    vColor = mix(baseColor, highEnergyColor, velocityIntensity);
    
    // Alpha fadeout over lifetime
    vAlpha = (1.0 - lifeProgress) * 0.9;
    
    // Size variation based on velocity and age
    float sizeMultiplier = 1.0 + velocityIntensity * 0.5;
    float ageFactor = 1.0 - lifeProgress * 0.7; // Shrink over time
    vSize = aSize * sizeMultiplier * ageFactor;
    
    // Position calculation with inherited velocity
    vec3 particlePosition = aPosition + aVelocity * aAge;
    
    // Add slight gravity effect
    particlePosition.y -= 0.5 * aAge * aAge * 0.1;
    
    // Transform to screen space
    vec4 mvPosition = uModelViewMatrix * vec4(particlePosition, 1.0);
    gl_Position = uProjectionMatrix * mvPosition;
    
    // Point size for gl_Points rendering
    gl_PointSize = vSize * 50.0 / length(mvPosition.xyz);
}