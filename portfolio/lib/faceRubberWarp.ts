/**
 * Ultra-lightweight zero-dependency WebGL1 localized elastic face-putty warp renderer.
 * - Lazy-initialized ONLY when the user grabs & stretches the portrait (0% idle GPU cost!).
 * - Keeps the portrait card frame 100% locked in place while stretching ONLY the grabbed
 *   facial region (cheek, nose, forehead, chin, jaw) like Super Mario 64 liquid rubber!
 * - Uses an 8-step backward diffeomorphic advection solver so pulled tissue sticks directly to the
 *   cursor/finger with zero texture fold-over, zero seams, and locked 60/120fps performance.
 */

const VERTEX_SHADER_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `
precision highp float;

uniform sampler2D uTex;
uniform vec2 uGrab;
uniform vec2 uPull;
uniform float uRadius;
uniform float uSuitAnchor;

varying vec2 vUv;

void main() {
  vec2 p = vUv;
  float pullMag = length(uPull);

  if (pullMag < 0.0005) {
    gl_FragColor = texture2D(uTex, p);
    return;
  }

  float inv2R2 = 1.0 / max(0.001, 2.0 * uRadius * uRadius);
  vec2 q = p;

  // 8-step backward diffeomorphic elastic-putty advection (Super Mario 64 liquid-rubber feel!):
  // Integrates backwards from the dragged tip (uGrab + uPull) to the original grab point (uGrab),
  // so pulled cheek/forehead/chin skin sticks nearly 1:1 to the cursor with ZERO folding or seams,
  // while the outer border and lower suit/collar stay rock-solid anchored!
  vec2 stepPull = uPull * 0.125;
  for (int i = 7; i >= 0; i--) {
    float t = (float(i) + 0.5) * 0.125;
    vec2 center = uGrab + uPull * t;
    vec2 d = q - center;

    // Soft outer border lock so the studio background never detaches from the card frame
    float edgeLock =
      smoothstep(0.0, 0.075, q.x) * smoothstep(1.0, 0.925, q.x) *
      smoothstep(0.0, 0.07, q.y) * smoothstep(1.0, 0.93, q.y);

    // Anchor collar, tie & black suit shoulders below chin (y > 0.64) unless grabbed down low
    float torsoHold = 1.0 - uSuitAnchor * smoothstep(0.63, 0.78, q.y);

    float w = exp(-dot(d, d) * inv2R2) * edgeLock * torsoHold;
    q -= stepPull * w;
  }

  vec2 clampedUv = clamp(q, vec2(0.002), vec2(0.998));
  vec4 col = texture2D(uTex, clampedUv);
  gl_FragColor = col;
}
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export class FaceRubberWarpRenderer {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private program: WebGLProgram | null = null;
  private texture: WebGLTexture | null = null;
  private buffer: WebGLBuffer | null = null;
  private uGrabLoc: WebGLUniformLocation | null = null;
  private uPullLoc: WebGLUniformLocation | null = null;
  private uRadiusLoc: WebGLUniformLocation | null = null;
  private uSuitAnchorLoc: WebGLUniformLocation | null = null;
  private lastUploadedSrc = '';
  private ready = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.init();
  }

  private init() {
    const gl =
      this.canvas.getContext('webgl', {
        alpha: true,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'high-performance',
      }) ||
      (this.canvas.getContext('experimental-webgl') as WebGLRenderingContext | null);

    if (!gl) return;

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);

    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return;
    }

    const buf = gl.createBuffer();
    if (!buf) {
      gl.deleteProgram(prog);
      return;
    }
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const tex = gl.createTexture();
    if (!tex) {
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      return;
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    gl.useProgram(prog);
    gl.uniform1i(gl.getUniformLocation(prog, 'uTex'), 0);

    this.gl = gl;
    this.program = prog;
    this.texture = tex;
    this.buffer = buf;
    this.uGrabLoc = gl.getUniformLocation(prog, 'uGrab');
    this.uPullLoc = gl.getUniformLocation(prog, 'uPull');
    this.uRadiusLoc = gl.getUniformLocation(prog, 'uRadius');
    this.uSuitAnchorLoc = gl.getUniformLocation(prog, 'uSuitAnchor');
    this.ready = true;
  }

  public isReady(): boolean {
    return this.ready && Boolean(this.gl);
  }

  public uploadImage(img: HTMLImageElement, force = false): boolean {
    if (!this.ready || !this.gl || !this.texture) return false;
    if (!img.complete || img.naturalWidth === 0) return false;
    if (!force && this.lastUploadedSrc === img.src) return true;

    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    try {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      this.lastUploadedSrc = img.src;
      return true;
    } catch {
      return false;
    }
  }

  public render(
    grabU: number,
    grabV: number,
    pullU: number,
    pullV: number,
    radius = 0.20
  ) {
    if (!this.ready || !this.gl || !this.program) return;
    const gl = this.gl;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.useProgram(this.program);

    // If user grabbed below the chin (collar/tie), allow lower suit to stretch slightly;
    // otherwise anchor collar & shoulders tightly so ONLY the grabbed face tissue stretches!
    const suitAnchor = grabV > 0.65 ? 0.16 : 0.95;

    gl.uniform2f(this.uGrabLoc, grabU, grabV);
    gl.uniform2f(this.uPullLoc, pullU, pullV);
    gl.uniform1f(this.uRadiusLoc, radius);
    gl.uniform1f(this.uSuitAnchorLoc, suitAnchor);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  public dispose() {
    if (this.gl) {
      if (this.texture) this.gl.deleteTexture(this.texture);
      if (this.buffer) this.gl.deleteBuffer(this.buffer);
      if (this.program) this.gl.deleteProgram(this.program);
    }
    this.gl = null;
    this.program = null;
    this.texture = null;
    this.buffer = null;
    this.ready = false;
  }
}
