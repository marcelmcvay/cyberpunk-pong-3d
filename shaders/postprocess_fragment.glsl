// Post-Processing Fragment Shader
// Applies bloom, glitch effects, and color grading for cyberpunk aesthetic

#ifdef GL_ES
precision mediump float;
#endif

uniform sampler2D uSceneTexture;
uniform sampler2D uBloomTexture;
uniform float uTime;
uniform float uGlitchIntensity;
uniform float uBloomIntensity;
uniform vec2 uResolution;
uniform bool uEnableGlitch;
uniform bool uEnableBloom;
uniform float uChromaticAberration;

varying vec2 vTexCoord;

// Noise functions for glitch effects
float random(vec2 st) {
    return fract(sin(dot(st.xy, vec2(12.9898, 78.233))) * 43758.5453123);
}

float noise(vec2 st) {
    vec2 i = floor(st);
    vec2 f = fract(st);
    
    float a = random(i);
    float b = random(i + vec2(1.0, 0.0));
    float c = random(i + vec2(0.0, 1.0));
    float d = random(i + vec2(1.0, 1.0));
    
    vec2 u = f * f * (3.0 - 2.0 * f);
    
    return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}

// Chromatic aberration effect
vec3 chromaticAberration(sampler2D tex, vec2 uv, float amount) {
    vec2 offset = vec2(amount, 0.0);
    
    float r = texture2D(tex, uv - offset).r;
    float g = texture2D(tex, uv).g;
    float b = texture2D(tex, uv + offset).b;
    
    return vec3(r, g, b);
}

// Digital glitch effect
vec3 digitalGlitch(sampler2D tex, vec2 uv) {
    vec2 glitchUV = uv;
    
    // Horizontal displacement
    float displacement = noise(vec2(uTime * 2.0, uv.y * 50.0)) - 0.5;
    displacement *= uGlitchIntensity * 0.02;
    glitchUV.x += displacement;
    
    // Vertical scanline effect
    float scanline = sin(uv.y * uResolution.y * 0.5) * 0.5 + 0.5;
    scanline = pow(scanline, 3.0) * uGlitchIntensity;
    
    // Color corruption
    vec3 glitchColor = texture2D(tex, glitchUV).rgb;
    
    // Random color channel swapping
    float corruptionChance = random(vec2(uTime * 0.1, uv.y * 10.0));
    if (corruptionChance > 0.95 && uGlitchIntensity > 0.3) {
        glitchColor = glitchColor.gbr; // Swap color channels
    }
    
    // Add digital noise
    float digitalNoise = random(uv + uTime * 0.5) * 0.1 * uGlitchIntensity;
    glitchColor += vec3(digitalNoise);
    
    return glitchColor;
}

// Film grain effect
vec3 filmGrain(vec3 color, vec2 uv) {
    float grain = random(uv + uTime * 0.1) * 0.05;
    return color + vec3(grain);
}

// Color grading for cyberpunk aesthetic
vec3 cyberpunkGrading(vec3 color) {
    // Increase contrast
    color = (color - 0.5) * 1.2 + 0.5;
    
    // Enhance cyan and magenta
    color.r = color.r * 1.1;
    color.g = color.g * 0.95;
    color.b = color.b * 1.15;
    
    // Slight blue tint in shadows
    float luminance = dot(color, vec3(0.299, 0.587, 0.114));
    if (luminance < 0.3) {
        color.b += 0.05;
    }
    
    return color;
}

void main() {
    vec2 uv = vTexCoord;
    vec3 color;
    
    // Apply chromatic aberration
    if (uChromaticAberration > 0.0) {
        color = chromaticAberration(uSceneTexture, uv, uChromaticAberration);
    } else {
        color = texture2D(uSceneTexture, uv).rgb;
    }
    
    // Apply bloom effect
    if (uEnableBloom) {
        vec3 bloom = texture2D(uBloomTexture, uv).rgb;
        color += bloom * uBloomIntensity;
    }
    
    // Apply glitch effects
    if (uEnableGlitch && uGlitchIntensity > 0.0) {
        color = digitalGlitch(uSceneTexture, uv);
    }
    
    // Apply film grain
    color = filmGrain(color, uv);
    
    // Apply cyberpunk color grading
    color = cyberpunkGrading(color);
    
    // Ensure we don't exceed color range
    color = clamp(color, 0.0, 1.0);
    
    gl_FragColor = vec4(color, 1.0);
}