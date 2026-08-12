// Cyberpunk Arena Vertex Shader
// Handles 3D transformations and passes data to fragment shader

attribute vec3 aPosition;
attribute vec3 aNormal;
attribute vec2 aTexCoord;

uniform mat4 uModelViewMatrix;
uniform mat4 uProjectionMatrix;
uniform mat3 uNormalMatrix;
uniform float uTime;

varying vec3 vPosition;
varying vec3 vNormal;
varying vec2 vTexCoord;
varying vec3 vWorldPosition;
varying float vDistanceFromCamera;

void main() {
  // Transform position to world space
  vec4 worldPosition = uModelViewMatrix * vec4(aPosition, 1.0);
  vWorldPosition = worldPosition.xyz;
  
  // Calculate distance from camera for LOD
  vDistanceFromCamera = length(worldPosition.xyz);
  
  // Transform normal to world space
  vNormal = normalize(uNormalMatrix * aNormal);
  
  // Pass through texture coordinates and local position
  vTexCoord = aTexCoord;
  vPosition = aPosition;
  
  // Final position transformation
  gl_Position = uProjectionMatrix * worldPosition;
}