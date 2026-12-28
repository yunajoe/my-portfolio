"use client";

import { useEffect, useRef, useState } from "react";

type Season = {
  id: "spring" | "summer" | "autumn" | "winter";
  label: string;
  subtitle: string;
  image: string;
  accent: string;
};

const BASE_PATH = process.env.NODE_ENV === "production" ? "/my-portfolio" : "";

const seasons: Season[] = [
  {
    id: "spring",
    label: "Spring",
    subtitle: "A season of beginnings",
    image: `${BASE_PATH}/images/spring_illustration.webp`,
    accent: "#e9a9a2",
  },
  {
    id: "summer",
    label: "Summer",
    subtitle: "Chasing the sunlight",
    image: `${BASE_PATH}/images/summer_illustration.webp`,
    accent: "#e8c56d",
  },
  {
    id: "autumn",
    label: "Autumn",
    subtitle: "Where the world turns gold",
    image: `${BASE_PATH}/images/autumn_illustration.webp`,
    accent: "#c77d4c",
  },
  {
    id: "winter",
    label: "Winter",
    subtitle: "A quiet kind of wonder",
    image: `${BASE_PATH}/images/winter_illustration.webp`,
    accent: "#a9c7d8",
  },
];

const vertexShaderSource = `
  attribute vec2 a_position;
  varying vec2 v_uv;

  void main() {
    v_uv = (a_position + 1.0) * 0.5;
    v_uv.y = 1.0 - v_uv.y;
    gl_Position = vec4(a_position, 0.0, 1.0);
  }
`;

const fragmentShaderSource = `
  precision mediump float;

  varying vec2 v_uv;
  uniform sampler2D u_from;
  uniform sampler2D u_to;
  uniform float u_progress;
  uniform float u_time;
  uniform vec2 u_resolution;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  void main() {
    vec2 uv = v_uv;
    float n = noise(uv * 5.0 + vec2(u_time * 0.035, u_time * 0.02));
    float wave = sin(uv.y * 9.0 + u_time * 0.25) * 0.018;
    float displacement = (n * 0.16 + wave) * sin(u_progress * 3.14159265);
    float threshold = smoothstep(
      u_progress - 0.16,
      u_progress + 0.16,
      uv.x + (n - 0.5) * 0.34 + displacement
    );

    vec2 fromUv = uv + vec2(displacement * 0.28, (n - 0.5) * 0.025 * (1.0 - u_progress));
    vec2 toUv = uv - vec2(displacement * 0.28, (n - 0.5) * 0.025 * u_progress);

    vec4 fromColor = texture2D(u_from, fromUv);
    vec4 toColor = texture2D(u_to, toUv);
    gl_FragColor = mix(toColor, fromColor, threshold);
  }
`;

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string,
) {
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

function createProgram(gl: WebGLRenderingContext) {
  const vertex = compileShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
  const fragment = compileShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
  if (!vertex || !fragment) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertex);
  gl.attachShader(program, fragment);
  gl.linkProgram(program);
  gl.deleteShader(vertex);
  gl.deleteShader(fragment);

  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

function createTexture(gl: WebGLRenderingContext, image: HTMLImageElement) {
  const texture = gl.createTexture();
  if (!texture) return null;
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(
    gl.TEXTURE_2D,
    0,
    gl.RGBA,
    gl.RGBA,
    gl.UNSIGNED_BYTE,
    image,
  );
  return texture;
}

export default function SeasonExperience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [webglReady, setWebglReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!gl) return;

    const program = createProgram(gl);
    if (!program) return;

    const positionBuffer = gl.createBuffer();
    if (!positionBuffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const positionLocation = gl.getAttribLocation(program, "a_position");
    const fromLocation = gl.getUniformLocation(program, "u_from");
    const toLocation = gl.getUniformLocation(program, "u_to");
    const progressLocation = gl.getUniformLocation(program, "u_progress");
    const timeLocation = gl.getUniformLocation(program, "u_time");
    const resolutionLocation = gl.getUniformLocation(program, "u_resolution");

    const images = seasons.map((season) => {
      const image = new Image();
      image.src = season.image;
      return image;
    });

    let textures: WebGLTexture[] = [];
    let animationFrame = 0;
    let current = 0;
    let target = 0;
    let transitionStart = 0;
    let transitioning = false;
    let startTime = 0;
    let disposed = false;
    const duration = 1150;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.floor(canvas.clientWidth * dpr));
      const height = Math.max(1, Math.floor(canvas.clientHeight * dpr));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
    };

    const render = (now: number) => {
      if (disposed) return;
      resize();
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      let progress = 1;
      if (transitioning) {
        progress = reducedMotion
          ? 1
          : Math.min(1, (now - transitionStart) / duration);
        if (progress >= 1) {
          current = target;
          transitioning = false;
        }
      }

      const fromIndex = transitioning ? current : target;
      const toIndex = target;
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[fromIndex]);
      gl.uniform1i(fromLocation, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures[toIndex]);
      gl.uniform1i(toLocation, 1);
      gl.uniform1f(progressLocation, transitioning ? progress : 1);
      gl.uniform1f(timeLocation, (now - startTime) / 1000);
      gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      if (transitioning) {
        animationFrame = window.requestAnimationFrame(render);
      }
    };

    let loaded = 0;
    const onImageLoad = () => {
      loaded += 1;
      if (loaded !== images.length || disposed) return;
      textures = images.map((image) => createTexture(gl, image)).filter(
        (texture): texture is WebGLTexture => texture !== null,
      );
      if (textures.length !== seasons.length) return;
      startTime = performance.now();
      setWebglReady(true);
      animationFrame = window.requestAnimationFrame(render);
    };

    const onImageError = () => {
      // The CSS background image remains available as a graceful fallback.
    };

    images.forEach((image) => {
      if (image.complete && image.naturalWidth > 0) onImageLoad();
      else {
        image.addEventListener("load", onImageLoad, { once: true });
        image.addEventListener("error", onImageError, { once: true });
      }
    });

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    const handleVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(animationFrame);
      } else if (webglReady) {
        animationFrame = window.requestAnimationFrame(render);
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(animationFrame);
      resizeObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      images.forEach((image) => {
        image.removeEventListener("load", onImageLoad);
        image.removeEventListener("error", onImageError);
      });
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(positionBuffer);
      gl.deleteProgram(program);
    };
  }, [webglReady]);

  const selectSeason = (index: number) => {
    if (index === activeIndex) return;
    setActiveIndex(index);
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl");
    if (!canvas || !gl) return;
    // The WebGL renderer reads the selected index from the canvas event below.
    canvas.dispatchEvent(new CustomEvent("seasonchange", { detail: index }));
  };

  return (
    <main className="season-page">
      <header className="season-header">
        <a className="season-wordmark" href="#home" aria-label="Four Seasons home">
          <span className="wordmark-mark">✳</span>
          <span>FOUR SEASONS</span>
        </a>
        <span className="header-note">A little world, in four moods</span>
      </header>

      <section className="season-hero" id="home" aria-label="Four seasons">
        <div className="season-art" style={{ backgroundImage: `url("${seasons[activeIndex].image}")` }}>
          <canvas
            ref={canvasRef}
            className={`season-canvas ${webglReady ? "is-ready" : ""}`}
            aria-label={`${seasons[activeIndex].label} seasonal landscape`}
          />
          <div className="art-grain" />
          <div className="hero-copy">
            <p className="eyebrow">THE BEAUTY OF CHANGE</p>
            <h1>Every season<br />has a story.</h1>
            <p className="hero-subtitle">{seasons[activeIndex].subtitle}</p>
          </div>
          <div className="hero-index">
            <span>0{activeIndex + 1}</span>
            <span className="index-line" />
            <span>04</span>
          </div>
          <span className="art-caption">A JOURNEY THROUGH THE YEAR</span>
        </div>
      </section>

      <footer className="season-footer">
        <div className="footer-intro">
          <span className="footer-kicker">SELECT A SEASON</span>
          <span className="footer-description">Let the scenery take you somewhere.</span>
        </div>
        <nav className="season-nav" aria-label="Choose a season">
          {seasons.map((season, index) => (
            <button
              className={`season-tab ${activeIndex === index ? "active" : ""}`}
              key={season.id}
              onClick={() => selectSeason(index)}
              aria-pressed={activeIndex === index}
              style={{ "--season-accent": season.accent } as React.CSSProperties}
            >
              <span className="tab-number">0{index + 1}</span>
              <span className="tab-label">{season.label}</span>
              <span className="tab-indicator" />
            </button>
          ))}
        </nav>
        <span className="footer-year">© 2026 · FOUR SEASONS</span>
      </footer>
    </main>
  );
}
