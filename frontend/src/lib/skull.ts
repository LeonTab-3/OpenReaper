/**
 * The hooded skull: Reaper's look on the iPhone. Drawn live with WebGL2, without any files.
 * It takes the same frames as the neural orb (lib/neuralOrb.ts), so everything that moves the orb moves the skull.
 */
import type { OrbFrame } from './neuralOrb';
import { skullPose } from './skullPose';
import { BLUR_FS, FINAL_FS, FULL_VS, SCENE_FS } from './skullShader';

type Target = { fb: WebGLFramebuffer; tex: WebGLTexture; size: number };
const SHARPEST = 640; // pixels a side that get computed; the picture is scaled up from there
const COARSEST = 300;
const SLOW_FRAME = 0.048; // seconds: under about 21 pictures a second
const GLOW_FROM = 0.42;

export class SkullOrb {
  private readonly gl: WebGL2RenderingContext;
  private readonly scene: WebGLProgram;
  private readonly blur: WebGLProgram;
  private readonly final: WebGLProgram;
  private readonly still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private targets: Target[] = [];
  private limit = SHARPEST;
  private slow = 0;
  private lost = false;

  /** Null when this browser can't draw it: the classic web stands in. */
  static create(canvas: HTMLCanvasElement): SkullOrb | null {
    try {
      // A canvas keeps the first kind of context it gives out: try on another one, so this one stays free.
      const scratch = document.createElement('canvas').getContext('webgl2');
      if (!scratch) return null;
      scratch.getExtension('WEBGL_lose_context')?.loseContext();
      const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
      return gl ? new SkullOrb(canvas, gl) : null;
    } catch (e: unknown) {
      console.warn('[reaper] skull unavailable:', e instanceof Error ? e.message : 'unknown');
      return null;
    }
  }

  private constructor(canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl;
    canvas.addEventListener('webglcontextlost', () => { this.lost = true; });
    this.scene = this.program(SCENE_FS);
    this.blur = this.program(BLUR_FS);
    this.final = this.program(FINAL_FS);
    gl.bindVertexArray(gl.createVertexArray());
  }

  get contextLost(): boolean {
    return this.lost || this.gl.isContextLost();
  }

  private program(fragment: string): WebGLProgram {
    const gl = this.gl;
    const p = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, FULL_VS], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, source);
      gl.compileShader(s);
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
      const why = gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join(' ');
      throw new Error(why || gl.getProgramInfoLog(p) || 'link');
    }
    return p;
  }

  private target(size: number): Target {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    const fb = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    return { fb, tex, size };
  }

  private drop(): void {
    for (const t of this.targets) {
      this.gl.deleteFramebuffer(t.fb);
      this.gl.deleteTexture(t.tex);
    }
    this.targets = [];
  }

  /** The picture itself, and two small ones for the glow. */
  private resize(shown: number): void {
    const size = Math.min(shown, this.limit);
    if (this.targets[0]?.size === size) return;
    this.drop();
    const small = Math.max(8, Math.round(size / 4));
    this.targets = [this.target(size), this.target(small), this.target(small)];
  }

  /** A phone that can't keep up gets a coarser picture instead of a slow one. */
  private keepUp(dt: number): void {
    this.slow = dt > SLOW_FRAME && dt < 0.5 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow < 20 || this.limit <= COARSEST) return;
    this.slow = 0;
    this.limit = Math.max(COARSEST, Math.round(this.limit * 0.8));
  }

  private draw(p: WebGLProgram, to: Target | null, from: WebGLTexture[], values: Record<string, number | number[]>): void {
    const gl = this.gl;
    const size = to?.size ?? gl.drawingBufferWidth;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to?.fb ?? null);
    gl.viewport(0, 0, size, size);
    gl.useProgram(p);
    from.forEach((tex, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.uniform1i(gl.getUniformLocation(p, i ? 'uGlow' : 'uT'), i);
    });
    for (const [name, v] of Object.entries({ uRes: [size, size], ...values })) {
      const at = gl.getUniformLocation(p, name);
      if (typeof v === 'number') gl.uniform1f(at, v);
      else if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
      else gl.uniform3f(at, v[0], v[1], v[2]);
    }
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  /** Draws one frame into the canvas, which is square and already sized in device pixels. */
  render(f: OrbFrame): void {
    if (this.contextLost || this.gl.drawingBufferWidth < 8) return;
    this.keepUp(f.dt);
    this.resize(this.gl.drawingBufferWidth);
    const [picture, a, b] = this.targets;
    const n = parseInt(f.accent.slice(1), 16);
    const uAcc = [n >> 16, (n >> 8) & 255, n & 255].map((c) => (c / 255) ** 1.6);
    const pose = skullPose(f, this.still);
    this.draw(this.scene, picture, [], {
      uTime: this.still ? 0 : f.t, uAcc, uJaw: pose.jaw, uEyes: pose.eyes, uGlitch: pose.glitch, uFlash: pose.flash, uHead: [pose.yaw, pose.pitch],
    });
    this.draw(this.blur, a, [picture.tex], { uDir: [1.6 / a.size, 0], uCut: GLOW_FROM });
    this.draw(this.blur, b, [a.tex], { uDir: [0, 1.6 / a.size], uCut: 0 });
    this.draw(this.final, null, [picture.tex, b.tex], {});
  }

  dispose(): void {
    this.drop();
    for (const p of [this.scene, this.blur, this.final]) this.gl.deleteProgram(p);
  }
}
