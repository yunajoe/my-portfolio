"use client";
import { useEffect, useRef, useState } from "react";
const base = process.env.NODE_ENV === "production" ? "/my-portfolio" : "";
const seasons = [
  {
    name: "Spring",
    caption: "A season of beginnings",
    src: base + "/images/spring_illustration.webp",
    accent: "#e9a9a2",
  },
  {
    name: "Summer",
    caption: "Chasing the sunlight",
    src: base + "/images/summer_illustration.webp",
    accent: "#e8c56d",
  },
  {
    name: "Autumn",
    caption: "Where the world turns gold",
    src: base + "/images/autumn_illustration.webp",
    accent: "#c77d4c",
  },
  {
    name: "Winter",
    caption: "A quiet kind of wonder",
    src: base + "/images/winter_illustration.webp",
    accent: "#a9c7d8",
  },
];
const vertexSource =
  "attribute vec2 p;varying vec2 uv;void main(){uv=(p+1.0)*0.5;uv.y=1.0-uv.y;gl_Position=vec4(p,0.0,1.0);}";
const fragmentSource =
  "precision mediump float;varying vec2 uv;uniform sampler2D fromTex;uniform sampler2D toTex;uniform float progress;uniform float time;float rnd(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float noise(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.0-2.0*f);return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),u.x),mix(rnd(i+vec2(0.,1.)),rnd(i+vec2(1.,1.)),u.x),u.y);}void main(){float n=noise(uv*5.0+time*.025);float wave=sin(uv.y*10.0+time*.25)*.012;float edge=uv.x+(n-.5)*.34+wave;float mask=smoothstep(progress-.16,progress+.16,edge);vec2 bend=vec2((n-.5)*.035,wave)*sin(progress*3.14159);vec4 a=texture2D(fromTex,uv+bend);vec4 b=texture2D(toTex,uv-bend);gl_FragColor=mix(a,b,1.0-mask);}";
function makeShader(gl: WebGLRenderingContext, type: number, source: string) {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, source);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    gl.deleteShader(s);
    return null;
  }
  return s;
}
export default function SeasonExperience() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const selected = useRef(0);
  const [active, setActive] = useState(0);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { alpha: false, antialias: true });
    if (!canvas || !gl) return;
    const vs = makeShader(gl, gl.VERTEX_SHADER, vertexSource),
      fs = makeShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) return;
    const program = gl.createProgram();
    if (!program) return;
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    const buffer = gl.createBuffer();
    if (!buffer) return;
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
      gl.STATIC_DRAW,
    );
    const position = gl.getAttribLocation(program, "p"),
      fromLoc = gl.getUniformLocation(program, "fromTex"),
      toLoc = gl.getUniformLocation(program, "toTex"),
      progressLoc = gl.getUniformLocation(program, "progress"),
      timeLoc = gl.getUniformLocation(program, "time");
    const textures: (WebGLTexture | null)[] = [null, null, null, null];
    const images = seasons.map(() => new Image());
    let loaded = 0,
      dead = false,
      raf = 0,
      current = 0,
      target = 0,
      transitionStart = 0,
      animating = false,
      clock = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr)),
        h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
    };
    const draw = (now: number) => {
      if (dead || textures.some((t) => !t)) return;
      resize();
      let p = 1;
      if (animating) {
        p = Math.min(1, (now - transitionStart) / 1150);
        if (p >= 1) {
          current = target;
          animating = false;
        }
      }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, textures[current]);
      gl.uniform1i(fromLoc, 0);
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, textures[target]);
      gl.uniform1i(toLoc, 1);
      gl.uniform1f(progressLoc, animating ? p : 1.0);
      gl.uniform1f(timeLoc, (now - clock) / 1000);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (animating) raf = requestAnimationFrame(draw);
    };
    images.forEach((image, index) => {
      image.onload = () => {
        if (dead) return;
        const tex = gl.createTexture();
        if (!tex) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 0);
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
        textures[index] = tex;
        loaded++;
        if (loaded === 4) {
          clock = performance.now();
          setReady(true);
          raf = requestAnimationFrame(draw);
        }
      };
      image.src = seasons[index].src;
    });
    const change = (event: Event) => {
      const next = (event as CustomEvent<number>).detail;
      if (next === target || textures.some((t) => !t)) return;
      if (animating && performance.now() - transitionStart > 575)
        current = target;
      target = next;
      transitionStart = performance.now();
      animating = true;
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(draw);
    };
    canvas.addEventListener("seasonchange", change);
    const observer = new ResizeObserver(() => {
      if (textures.every(Boolean)) draw(performance.now());
    });
    observer.observe(canvas);
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("seasonchange", change);
      images.forEach((i) => (i.onload = null));
      textures.forEach((t) => {
        if (t) gl.deleteTexture(t);
      });
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);
  useEffect(() => {
    if (!ready) return;
    const timer = window.setInterval(() => {
      const next = (selected.current + 1) % seasons.length;
      selected.current = next;
      setActive(next);
      canvasRef.current?.dispatchEvent(
        new CustomEvent("seasonchange", { detail: next }),
      );
    }, 3000);
    return () => window.clearInterval(timer);
  }, [ready]);
  return (
    <main className="season-page">
      <section className="season-hero" id="home">
        <div
          className="season-art"
          style={{ backgroundImage: "url('" + seasons[active].src + "')" }}
        >
          <canvas
            ref={canvasRef}
            className={"season-canvas" + (ready ? " is-ready" : "")}
          />
          {active === 0 && (
            <div className="cherry-petals" aria-hidden="true">
              {Array.from({ length: 18 }, (_, index) => (
                <span key={index} className="cherry-petal" />
              ))}
            </div>
          )}
          {active === 1 && (
            <div className="summer-atmosphere" aria-hidden="true">
              <div className="summer-sunlight" />
              <div className="summer-haze" />
              {Array.from({ length: 12 }, (_, index) => (
                <span key={index} className="sun-glint" />
              ))}
            </div>
          )}
          {active === 2 && (
            <div className="autumn-leaves" aria-hidden="true">
              {Array.from({ length: 16 }, (_, index) => (
                <span key={index} className="autumn-leaf" />
              ))}
            </div>
          )}
          {active === 3 && (
            <div className="winter-snow" aria-hidden="true">
              {Array.from({ length: 24 }, (_, index) => (
                <span key={index} className="snowflake" />
              ))}
              {Array.from({ length: 8 }, (_, index) => (
                <span key={index} className="snow-glint" />
              ))}
            </div>
          )}
          <div className="art-grain" />
        </div>
      </section>
    </main>
  );
}
