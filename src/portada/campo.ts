/**
 * Dibuja una imagen o un video con los círculos de una hoja de respuestas.
 * Cada celda mira qué tan oscura es la foto en ese punto y rellena su círculo en proporción.
 */
export type Fuente = {
  src: string;
  video?: string;
  /** Punto de la foto (0 a 1) que se quiere ver y dónde cae en pantalla. */
  foco: [number, number];
  ancla: [number, number];
  /** Ancla para pantallas angostas. */
  anclaMovil?: [number, number];
  escala?: number;
  escalaMovil?: number;
  /** Oscuridad que cuenta como vacío, como lleno, y curva entre ambas. */
  niveles: [number, number, number];
};

const VERTICE = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }`;

const FRAGMENTO = `#version 300 es
precision highp float;
uniform vec2 uRes, uCentro, uOnda;
uniform float uDpr, uCelda, uOndaR, uOndaA, uRevela, uT;
uniform sampler2D uA, uB, uLetras;
uniform vec4 uMapaA, uMapaB, uQuieto;
uniform vec3 uNivA, uNivB, uPapel, uTinta, uGrafito, uLapiz;
out vec4 color;

float azar(vec2 v){ return fract(sin(dot(v, vec2(127.1, 311.7))) * 43758.5453); }

float oscuro(sampler2D t, vec4 m, vec3 n, vec2 c){
  vec2 e = vec2(uCelda * .28) / m.zw;
  vec2 u = (c - m.xy) / m.zw;
  vec3 s = texture(t, u + e).rgb + texture(t, u - e).rgb
         + texture(t, u + vec2(e.x, -e.y)).rgb + texture(t, u + vec2(-e.x, e.y)).rgb;
  float o = 1. - dot(s * .25, vec3(.299, .587, .114));
  o = pow(clamp((o - n.x) / (n.y - n.x), 0., 1.), n.z);
  vec2 b = smoothstep(vec2(.02, 0.), vec2(.13, .03), u) * (1. - smoothstep(vec2(.84, .97), vec2(1.), u));
  return o * b.x * b.y;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uDpr - gl_FragCoord.y) / uDpr;
  vec2 g = (p - uCentro) / uCelda;
  vec2 id = floor(g);
  vec2 f = g - id - .5;
  vec2 c = (id + .5) * uCelda + uCentro;
  float px = 1. / (uCelda * uDpr);
  float h = azar(id);

  float dist = distance(c, uOnda);
  float dentro = uOndaA * (1. - smoothstep(uOndaR - 70., uOndaR, dist));
  float frente = uOndaA * exp(-pow((dist - uOndaR + 45.) / 42., 2.));

  float d = oscuro(uA, uMapaA, uNivA, c);
  if (dentro > 0.) d = mix(d, oscuro(uB, uMapaB, uNivB, c), dentro);

  vec2 q = max(max(uQuieto.xy - c, c - uQuieto.zw), 0.);
  float claro = smoothstep(4., 120., length(q));
  d *= claro;
  d *= .95 + .05 * sin(uT * 1.7 + h * 6.28);

  float r = length(f);
  float R = .41;
  float grande = smoothstep(26., 110., uCelda);
  float ancho = mix(.085, .055, grande);
  float aro = clamp(.5 - (abs(r - R) - ancho * .5) / px, 0., 1.) * mix(.05, mix(.42, .9, grande), claro);

  float rf = d < .05 ? 0. : sqrt(d) * R * 1.1;
  rf = max(rf, R * 1.05 * smoothstep(.35, .9, frente) * step(.05, claro));
  // Abajo aparece la foto real y arriba se queda en círculos.
  float rv = clamp(uRevela * 2. - h * .3 - (1. - c.y / uRes.y) * 1.35, 0., 1.);
  rf = mix(rf, .78, rv * rv);
  float lleno = rf > .02 ? clamp(.5 - (r - rf) / px, 0., 1.) : 0.;
  float raya = .72 + .28 * sin((f.x * .75 + f.y) * 88. + sin(f.x * 21. + h * 9.) * 1.4);
  lleno *= mix(1., raya, grande);

  vec3 col = mix(uPapel, uTinta, aro);
  if (uCelda > 18.) {
    vec2 l = f / (R * 1.5) + .5;
    if (all(greaterThan(l, vec2(0.))) && all(lessThan(l, vec2(1.)))) {
      float a = texture(uLetras, vec2((mod(id.x, 5.) + l.x) / 5., l.y)).a;
      col = mix(col, uTinta, a * smoothstep(18., 60., uCelda) * .9 * claro);
    }
  }
  vec3 relleno = mix(uGrafito, uLapiz, smoothstep(.2, .8, frente));
  if (rv > 0.) relleno = mix(relleno, texture(uA, (p - uMapaA.xy) / uMapaA.zw).rgb, rv);
  col = mix(col, relleno, lleno);
  color = vec4(col, 1.);
}`;

const hex = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

type Textura = { tex: WebGLTexture; medio: HTMLImageElement | HTMLVideoElement | null; video: HTMLVideoElement | null; w: number; h: number };

export type Campo = {
  onda: (indice: number, x: number, y: number) => void;
  revelar: (v: number) => void;
  correr: (v: boolean) => void;
  medir: () => void;
  cerrar: () => void;
};

export function crearCampo(
  lienzo: HTMLCanvasElement,
  fuentes: Fuente[],
  op: { celda: (ancho: number) => number; intro: boolean; quieto: () => DOMRect | null; familia: string; papel?: string },
): Campo | null {
  const gl = lienzo.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
  if (!gl) return null;

  const compilar = (tipo: number, codigo: string) => {
    const s = gl.createShader(tipo)!;
    gl.shaderSource(s, codigo);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
    return s;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compilar(gl.VERTEX_SHADER, VERTICE));
  gl.attachShader(prog, compilar(gl.FRAGMENT_SHADER, FRAGMENTO));
  gl.bindAttribLocation(prog, 0, "p");
  gl.linkProgram(prog);
  // biome-ignore lint/correctness/useHookAtTopLevel: es de WebGL, no de React
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = (n: string) => gl.getUniformLocation(prog, n);
  const U = {
    res: u("uRes"), centro: u("uCentro"), onda: u("uOnda"), dpr: u("uDpr"), celda: u("uCelda"), ondaR: u("uOndaR"), ondaA: u("uOndaA"),
    revela: u("uRevela"), t: u("uT"), mapaA: u("uMapaA"), mapaB: u("uMapaB"), quieto: u("uQuieto"), nivA: u("uNivA"), nivB: u("uNivB"),
  };
  gl.uniform1i(u("uA"), 0);
  gl.uniform1i(u("uB"), 1);
  gl.uniform1i(u("uLetras"), 2);
  gl.uniform3fv(u("uPapel"), hex(op.papel ?? "#dcf2e1"));
  gl.uniform3fv(u("uTinta"), hex("#0b7a55"));
  gl.uniform3fv(u("uGrafito"), hex("#1b2422"));
  gl.uniform3fv(u("uLapiz"), hex("#ffc531"));

  const nuevaTextura = () => {
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]] as const)
      gl.texParameteri(gl.TEXTURE_2D, k, v);
    return tex;
  };

  let cerrado = false;
  let sucio = true;
  const texturas: Textura[] = fuentes.map((f) => {
    const t: Textura = { tex: nuevaTextura(), medio: null, video: null, w: 16, h: 9 };
    const img = new Image();
    img.onload = () => {
      if (cerrado) return;
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, t.tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
      t.medio = img;
      t.w = img.naturalWidth;
      t.h = img.naturalHeight;
      sucio = true;
    };
    img.src = f.src;
    if (f.video) {
      const v = document.createElement("video");
      v.muted = true;
      v.loop = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = f.video;
      t.video = v;
    }
    return t;
  });

  // Las cinco letras, para cuando el círculo se ve de cerca.
  const letras = nuevaTextura();
  const pintarLetras = () => {
    if (cerrado) return;
    const c = document.createElement("canvas");
    c.width = 1280;
    c.height = 256;
    const x = c.getContext("2d")!;
    x.font = `700 190px ${op.familia}`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    [..."ABCDE"].forEach((l, i) => x.fillText(l, i * 256 + 128, 140));
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, letras);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    sucio = true;
  };
  pintarLetras();
  void document.fonts.ready.then(pintarLetras);

  let W = 1, H = 1, dpr = 1, base = 11;
  let quieto: [number, number, number, number] = [-9999, -9999, -9998, -9998];
  const medir = () => {
    const r = lienzo.getBoundingClientRect();
    W = Math.max(1, r.width);
    H = Math.max(1, r.height);
    dpr = Math.min(devicePixelRatio || 1, 2);
    base = op.celda(W);
    lienzo.width = Math.round(W * dpr);
    lienzo.height = Math.round(H * dpr);
    const q = op.quieto();
    if (q) quieto = [q.left - r.left, q.top - r.top, q.right - r.left, q.bottom - r.top];
    sucio = true;
  };
  medir();

  const mapa = (f: Fuente, t: Textura, tiempo: number): [number, number, number, number] => {
    const movil = W < 760;
    const ancla = (movil && f.anclaMovil) || f.ancla;
    const alto = movil ? Math.min(H, 760) : H;
    const respira = f.video ? 1 : 1.03 + 0.03 * Math.sin(tiempo * 0.22);
    // En pantallas bajas la imagen se achica para caber entera sobre el titular.
    const libre = quieto[1] > 0 && !movil ? quieto[1] : 0;
    const cabe = libre ? Math.min(1, Math.max(0.55, libre / (W * 0.36))) : 1;
    const k = Math.max(W / t.w, alto / t.h) * ((movil && f.escalaMovil) || f.escala || 1) * respira * cabe;
    const w = t.w * k, h = t.h * k;
    const y = libre ? (ancla[1] / 0.59) * libre : ancla[1] * alto;
    return [ancla[0] * W - f.foco[0] * w, y - f.foco[1] * h, w, h];
  };

  let actual = 0, siguiente = 0, ondaInicio = -1, revela = 0, corre = false, cuadro = 0;
  let onda: [number, number] = [0, 0];
  let inicio = NaN, previo = performance.now(), reloj = 0;
  const INTRO = op.intro ? 2400 : 0;

  const subirVideo = (i: number, unidad: number) => {
    const t = texturas[i]!;
    gl.activeTexture(unidad);
    gl.bindTexture(gl.TEXTURE_2D, t.tex);
    if (t.video && t.video.readyState >= 2 && !t.video.paused) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, t.video);
      t.w = t.video.videoWidth;
      t.h = t.video.videoHeight;
    }
  };

  const pintar = (ahora: number) => {
    reloj += Math.min(100, ahora - previo) / 1000;
    previo = ahora;
    // El acercamiento empieza cuando la portada está a la vista y ya cargó la primera imagen.
    if (corre && Number.isNaN(inicio) && texturas[0]!.medio) inicio = ahora;
    const e = !INTRO ? 1 : Number.isNaN(inicio) ? 0 : Math.min(1, (ahora - inicio) / INTRO);
    const suave = e < 1 ? 1 - Math.pow(1 - e, 3.2) : 1;
    const lejos = Math.min(W, H) * 0.4;
    const celda = Math.exp(Math.log(lejos) * (1 - suave) + Math.log(base) * suave);

    let R = 0, A = 0;
    if (ondaInicio >= 0) {
      const ms = ahora - ondaInicio;
      R = Math.pow(ms / 1000, 1.25) * 1250;
      A = 1;
      if (R > Math.hypot(W, H) + 200) {
        texturas[actual]!.video?.pause();
        actual = siguiente;
        ondaInicio = -1;
        A = 0;
      }
    }
    subirVideo(actual, gl.TEXTURE0);
    subirVideo(siguiente, gl.TEXTURE1);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, letras);

    gl.viewport(0, 0, lienzo.width, lienzo.height);
    gl.uniform2f(U.res, lienzo.width / dpr, lienzo.height / dpr);
    gl.uniform1f(U.dpr, dpr);
    gl.uniform1f(U.celda, celda);
    gl.uniform2f(U.centro, W * 0.3, Math.min(H, 900) * 0.36);
    gl.uniform2f(U.onda, onda[0], onda[1]);
    gl.uniform1f(U.ondaR, R);
    gl.uniform1f(U.ondaA, A);
    gl.uniform1f(U.revela, revela);
    gl.uniform1f(U.t, reloj);
    gl.uniform4fv(U.quieto, quieto);
    gl.uniform4fv(U.mapaA, mapa(fuentes[actual]!, texturas[actual]!, reloj));
    gl.uniform4fv(U.mapaB, mapa(fuentes[siguiente]!, texturas[siguiente]!, reloj));
    gl.uniform3fv(U.nivA, fuentes[actual]!.niveles);
    gl.uniform3fv(U.nivB, fuentes[siguiente]!.niveles);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const bucle = (ahora: number) => {
    if (corre) pintar(ahora);
    else if (sucio) {
      if (!Number.isNaN(inicio)) inicio = -1e9;
      pintar(ahora);
      sucio = false;
    }
    cuadro = requestAnimationFrame(bucle);
  };
  cuadro = requestAnimationFrame(bucle);

  return {
    onda: (i, x, y) => {
      if (!corre) return;
      if (ondaInicio >= 0) {
        texturas[actual]!.video?.pause();
        actual = siguiente;
      }
      const r = lienzo.getBoundingClientRect();
      onda = [x - r.left, y - r.top];
      siguiente = i % fuentes.length;
      ondaInicio = performance.now();
      void texturas[siguiente]!.video?.play().catch(() => {});
    },
    revelar: (v) => {
      revela = v;
      sucio = true;
    },
    correr: (v) => {
      corre = v;
      previo = performance.now();
      const video = texturas[actual]!.video;
      if (v) void video?.play().catch(() => {});
      else video?.pause();
      sucio = true;
    },
    medir,
    cerrar: () => {
      cerrado = true;
      cancelAnimationFrame(cuadro);
      for (const t of texturas) {
        t.video?.pause();
        t.video?.removeAttribute("src");
        gl.deleteTexture(t.tex);
      }
      gl.deleteProgram(prog);
    },
  };
}
