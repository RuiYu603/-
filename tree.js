/*
 * Volume sampling is adapted from Hairu Fan's
 * Interactive Xmas Tree. See LICENSE-interactive-xmas-tree.txt.
 */
(() => {
  const canvas = document.getElementById('scene');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  } catch (error) {
    canvas.setAttribute('aria-label', '此浏览器无法显示 WebGL 圣诞树');
    console.error(error);
    document.dispatchEvent(new Event('noel:tree-ready'));
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(37, 1, 0.1, 80);
  const target = new THREE.Vector3(0, 2.95, 0);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const TAU = Math.PI * 2;
  const START = 1.30;
  const APEX = 3.94;
  const IMPACT = 4.96;
  const STORM_START = 5.10;
  const GATHER_START = 5.89;
  const GATHER_END = 8.09;
  const GUIDE_START = 5.62;
  const COLOR_SWEEP_START = 6.34;
  const COLOR_SWEEP_END = 8.48;
  const COLORS_END = 9.90;
  const RIBBON_END = 11.61;
  const END = 12.41;
  const IMPACT_Y = 0.10;
  const IMPACT_Z = 0.10;
  const TREE_BOTTOM = 0.48;
  const TREE_TOP = 5.26;
  const HEART_Y = 5.76;
  const TIP_LIGHT_Y = 5.34;
  const RIBBON_TURNS = 4.25;
  const RIBBON_PHASE = 1.10;
  const BRANCH_TIERS = 6;
  const template = document.documentElement.dataset.treeTemplate;
  const silver = template === 'silver' ? noelSilver : null;
  const fireworks = template === 'fireworks' ? noelFireworks : null;
  const starlight = template === 'starlight' ? true : null;
  const silverHeart = template === 'silverheart';
  const nonHeartTemplate = Boolean(silver || fireworks || starlight);
  const ready = fireworks?.ready ?? silver?.timing.ready ?? (starlight ? 10.35 : silverHeart ? END + 2.45 : END);
  const silverTiming = silver?.timing ?? { launch: START, summit: APEX, chase: COLORS_END, beadTravel: 1 };
  const silverTime = name => silverTiming[name].toFixed(2);
  const PINK = new THREE.Color(document.documentElement.dataset.treeTheme === 'pine' ? 0x8bd9a0 : 0xff9ed2);
  const HEART = new THREE.Color(0xffa9d3);
  const themes = new Map([['gold', 0xffac45], ['ice', 0x67cbff], ['pine', 0x58e798], ['aurora', 0x63e7d7], ['realistic', 0x3f8f54]]);
  const themeName = document.documentElement.dataset.treeTheme;
  const realisticTheme = themeName === 'realistic';
  const auroraTheme = { value: themeName === 'aurora' };
  const theme = silver ? undefined : themes.get(themeName);
  const festiveTheme = { value: !silver && themeName === 'festive' };
  const silverTints = new Map([
    ['rose', [1.69, 0.71, 0.94]], ['gold', [1.68, 1.04, 0.47]], ['pine', [0.62, 1.30, 0.69]]
  ]);
  const silverTint = (silver && silverTints.get(themeName) || [1, 1, 1]).map(value => value.toFixed(2));
  const themeTint = { value: new THREE.Vector3() };
  if (theme !== undefined) {
    const { r, g, b } = new THREE.Color(theme);
    const luminance = r * 0.2126 + g * 0.7152 + b * 0.0722;
    themeTint.value.set(r, g, b).divideScalar(luminance);
  }
  const leaves = (realisticTheme
    ? [0x092b1c, 0x104329, 0x185333, 0x21663b, 0x2c7544, 0x3c8650]
    : themeName === 'pine'
      ? [0x123f2c, 0x185438, 0x216b43, 0x2b8050, 0x397e50, 0x4b9860]
      : [0xffc1e3, 0xffd3ea, 0xffe5f2, 0xf3bada, 0xf5aed7, 0xeccbea])
    .map(hex => new THREE.Color(hex));
  const ornaments = (realisticTheme
    ? [0xffd06f, 0xb51f32, 0xe9bd73, 0xfff0d0, 0x9f1728, 0xffe2a0]
    : [0xb5e9ff, 0xc4f8e5, 0xe1caff, 0xffd7a2, 0xffa9ca, 0xf4e6ff])
    .map(hex => new THREE.Color(hex));

  function createStarlightShow(scene, camera, mobile) {
    const palette = document.documentElement.dataset.treeTheme;
    const colors = palette === 'ice'
      ? { main: 0x8bdcff, soft: 0xb5c7ff, warm: 0xffd8f0 }
      : palette === 'gold'
        ? { main: 0xffc77b, soft: 0xffe3b0, warm: 0xffa6c8 }
        : palette === 'realistic'
          ? { main: 0xffd58a, soft: 0xffb4d0, warm: 0xfff0cf }
          : { main: 0xf39acb, soft: 0xb6a5ff, warm: 0xffd7e9 };
    const timing = { photosStart: 7.55, photosEnd: 9.55 };
    const starCount = mobile ? 620 : 1120;
    const starPositions = new Float32Array(starCount * 3);
    const starSeeds = new Float32Array(starCount);
    for (let i = 0; i < starCount; i++) {
      starPositions[i * 3] = (Math.random() - 0.5) * 15.5;
      starPositions[i * 3 + 1] = Math.random() * 8.2 - 0.2;
      starPositions[i * 3 + 2] = -5.8 + Math.random() * 2.8;
      starSeeds[i] = Math.random() * Math.PI * 2;
    }
    const starGeometry = new THREE.BufferGeometry();
    starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    starGeometry.setAttribute('seed', new THREE.BufferAttribute(starSeeds, 1));
    const starMaterial = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, reveal: { value: 0 }, tint: { value: new THREE.Color(colors.soft) } },
      vertexShader: `
        attribute float seed;
        uniform float time;
        uniform float reveal;
        varying float glow;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * view;
          float blink = 0.38 + 0.62 * pow(0.5 + 0.5 * sin(time * (0.7 + fract(seed) * 1.8) + seed), 5.0);
          glow = blink;
          gl_PointSize = clamp((1.0 + 2.2 * fract(seed * 0.71)) * (10.0 / -view.z), 0.65, 5.2);
        }
      `,
      fragmentShader: `
        uniform vec3 tint;
        varying float glow;
        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float d = length(p);
          float core = 1.0 - smoothstep(0.03, 0.5, d);
          float ray = exp(-abs(p.x) * 34.0) + exp(-abs(p.y) * 34.0);
          float alpha = (core * 0.72 + ray * 0.12) * glow * reveal;
          if (alpha < 0.025) discard;
          gl_FragColor = vec4(tint * (0.72 + core * 0.62), alpha);
        }
      `,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending
    });
    const stars = new THREE.Points(starGeometry, starMaterial);
    stars.frustumCulled = false;
    stars.renderOrder = -5;
    scene.add(stars);

    const nebulaMaterial = new THREE.ShaderMaterial({
      uniforms: { time: { value: 0 }, reveal: { value: 0 }, colorA: { value: new THREE.Color(colors.main) },
        colorB: { value: new THREE.Color(colors.soft) }, colorC: { value: new THREE.Color(colors.warm) } },
      vertexShader: `
        varying vec2 uvPoint;
        void main() {
          uvPoint = uv;
          vec3 p = position;
          p.z += 0.10 * sin(p.x * 1.3 + uv.y * 3.0);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float time, reveal;
        uniform vec3 colorA, colorB, colorC;
        varying vec2 uvPoint;
        void main() {
          vec2 p = uvPoint - 0.5;
          float cloudA = exp(-dot((p - vec2(-0.20, 0.10)) * vec2(2.1, 3.0), (p - vec2(-0.20, 0.10)) * vec2(2.1, 3.0)) * 2.4);
          float cloudB = exp(-dot((p - vec2(0.24, -0.06)) * vec2(2.6, 2.0), (p - vec2(0.24, -0.06)) * vec2(2.6, 2.0)) * 2.8);
          float wave = 0.72 + 0.28 * sin(time * 0.24 + p.x * 9.0 + sin(p.y * 8.0));
          float edge = smoothstep(0.0, 0.22, uvPoint.y) * (1.0 - smoothstep(0.76, 1.0, uvPoint.y));
          edge *= smoothstep(0.0, 0.16, uvPoint.x) * (1.0 - smoothstep(0.84, 1.0, uvPoint.x));
          vec3 color = colorA * cloudA + colorB * cloudB + colorC * (cloudA * cloudB * 0.42);
          gl_FragColor = vec4(color * wave * 1.7, (cloudA * 0.11 + cloudB * 0.10) * edge * wave * reveal);
        }
      `,
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });
    const nebula = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 7.2, 36, 18), nebulaMaterial);
    nebula.position.set(0, 3.0, -4.45);
    nebula.renderOrder = -6;
    scene.add(nebula);

    const rings = [2.72, 1.88, 1.12].map((radius, index) => {
      const material = new THREE.MeshBasicMaterial({
        color: [colors.main, colors.soft, colors.warm][index],
        transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false
      });
      const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, index === 0 ? 0.009 : 0.006, 5, 180), material);
      ring.rotation.x = Math.PI / 2 + (index - 1) * 0.13;
      ring.rotation.z = (index - 1) * 0.19;
      ring.position.y = index === 0 ? 0.18 : index === 1 ? 2.05 : 3.20;
      ring.renderOrder = 2;
      scene.add(ring);
      return ring;
    });

    const heartPoints = [];
    for (let i = 0; i <= 80; i++) {
      const t = i / 80 * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3 / 31;
      const y = (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 31;
      heartPoints.push(new THREE.Vector3(x * 0.62, 5.76 + y * 0.62, -0.72));
    }
    const heartMaterial = new THREE.LineBasicMaterial({ color: colors.warm, transparent: true, opacity: 0.88 });
    const constellation = new THREE.Line(new THREE.BufferGeometry().setFromPoints(heartPoints), heartMaterial);
    constellation.geometry.setDrawRange(0, 0);
    constellation.renderOrder = 8;
    scene.add(constellation);
    const heartStars = new THREE.Points(
      new THREE.BufferGeometry().setFromPoints(heartPoints.filter((_, i) => i % 5 === 0)),
      new THREE.PointsMaterial({ color: colors.warm, size: 0.065, transparent: true,
        opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })
    );
    heartStars.renderOrder = 9;
    heartStars.visible = false;
    scene.add(heartStars);

    const cometTrail = new THREE.BufferGeometry();
    const trailPositions = new Float32Array(42 * 3);
    cometTrail.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMaterial = new THREE.LineBasicMaterial({ color: colors.main, transparent: true, opacity: 0.72 });
    const trail = new THREE.Line(cometTrail, trailMaterial);
    trail.frustumCulled = false;
    trail.renderOrder = 7;
    scene.add(trail);
    const comet = new THREE.Mesh(new THREE.SphereGeometry(0.052, 16, 12),
      new THREE.MeshBasicMaterial({ color: colors.warm, transparent: true, opacity: 0 }));
    comet.renderOrder = 8;
    comet.visible = false;
    scene.add(comet);

    function update(elapsed, yaw, motion, time) {
      const smooth = THREE.MathUtils.smoothstep;
      const skyReveal = smooth(elapsed, 0.18, 2.45);
      const orbitReveal = smooth(elapsed, 3.65, 5.45);
      const heartReveal = smooth(elapsed, 5.05, 7.25);
      starMaterial.uniforms.time.value = time;
      starMaterial.uniforms.reveal.value = skyReveal;
      nebulaMaterial.uniforms.time.value = time;
      nebulaMaterial.uniforms.reveal.value = skyReveal * 0.82;
      rings.forEach((ring, index) => {
        const arrival = smooth(elapsed, 3.45 + index * 0.42, 4.65 + index * 0.48);
        ring.material.opacity = [0.30, 0.19, 0.14][index] * arrival;
      });
      const pulse = 1 + 0.012 * Math.sin(time * 0.72) * motion;
      constellation.scale.setScalar(pulse);
      heartStars.scale.setScalar(pulse);
      constellation.rotation.y = -yaw * 0.18;
      heartStars.rotation.y = constellation.rotation.y;
      const drawn = Math.floor(heartPoints.length * heartReveal);
      constellation.geometry.setDrawRange(0, drawn);
      heartMaterial.opacity = 0.72 * heartReveal;
      heartStars.visible = heartReveal > 0.92;
      heartStars.material.opacity = 0.78 * smooth(elapsed, 6.65, 7.65);
      // One deliberate comet pass during the opening; it does not loop forever.
      const cometProgress = smooth(elapsed, 1.55, 4.15);
      const cometFade = smooth(elapsed, 1.55, 1.88) * (1 - smooth(elapsed, 3.78, 4.28));
      const headX = -5.1 + cometProgress * 10.2;
      const headY = 4.25 + Math.sin(cometProgress * Math.PI) * 1.02;
      comet.position.set(headX, headY, -1.45);
      for (let i = 0; i < 42; i++) {
        const t = i / 41;
        trailPositions[i * 3] = headX - t * 0.92;
        trailPositions[i * 3 + 1] = headY - t * 0.36;
        trailPositions[i * 3 + 2] = -1.45 - t * 0.015;
      }
      cometTrail.attributes.position.needsUpdate = true;
      comet.visible = cometFade > 0.01;
      trail.visible = cometFade > 0.01;
      trailMaterial.opacity = 0.62 * cometFade;
      comet.material.opacity = cometFade;
    }

    return {
      update,
      photoProgress: elapsed => THREE.MathUtils.smoothstep(elapsed, timing.photosStart, timing.photosEnd)
    };
  }

  const sample = list => list[Math.floor(Math.random() * list.length)];
  const offset = spread => (Math.random() - 0.5) * spread;
  const clock = { value: 0 };
  const intro = { value: 0 };
  const pixelScale = { value: 1 };
  const pointScale = { value: 1 };
  const motion = { value: 1 };
  const sceneYaw = { value: 0 };
  const pointer = { value: noelInput.cursor };
  const particleZoom = { value: 1 };
  const screenSize = { value: new THREE.Vector2(1, 1) };
  const mobileQuality = matchMedia('(pointer: coarse)').matches;
  const count = (desktop, mobile) => mobileQuality ? mobile : desktop;

  // A small screen-space spring field stores local displacement and velocity.
  const brush = { value: null };
  const brushActive = { value: 0 };
  let brushMap;
  let brushState;
  let brushWidth = 1;
  let brushHeight = 1;
  let previousBrushX = 0;
  let previousBrushY = 0;
  let wasBrushing = false;
  let brushTime;
  function resizeBrush(width, height) {
    brushMap?.dispose();
    brushWidth = width;
    brushHeight = height;
    const columns = Math.min(146, Math.max(2, Math.ceil(width / 9) + 1));
    const rows = Math.min(97, Math.max(2, Math.ceil(height / 9) + 1));
    const bytes = new Uint8Array(columns * rows * 4);
    bytes.fill(128);
    brushMap = new THREE.DataTexture(bytes, columns, rows, THREE.RGBAFormat);
    brushMap.magFilter = THREE.LinearFilter;
    brushMap.minFilter = THREE.LinearFilter;
    brushMap.needsUpdate = true;
    brushState = new Float32Array(bytes.length);
    brush.value = brushMap;
    brushActive.value = 0;
    wasBrushing = false;
  }

  function stepBrush(now, elapsed) {
    const dt = brushTime === undefined ? 1 / 60 : Math.min(0.045, Math.max(0, (now - brushTime) / 1000));
    brushTime = now;
    if (!brushMap || !dt) return;
    const cursor = pointer.value;
    const visibleFrom = fireworks?.launch ?? silver?.timing.launch ?? GATHER_START;
    const enabled = !noelInput.dragging && elapsed >= visibleFrom && cursor.z > 0.018;
    if (!enabled && !brushActive.value) {
      wasBrushing = false;
      return;
    }

    const mx = (cursor.x + 1) * brushWidth / 2;
    const my = (cursor.y + 1) * brushHeight / 2;
    const reach = brushWidth <= 600 ? 26 : 34;
    const trailX = wasBrushing && enabled ? mx - previousBrushX : 0;
    const trailY = wasBrushing && enabled ? my - previousBrushY : 0;
    const length = Math.hypot(trailX, trailY);
    // Clip the swept segment so a fast pointer still creates a local response.
    const sweep = length > 1 ? Math.min(1, reach * 1.24 / length) : 0;
    const tx = trailX * sweep;
    const ty = trailY * sweep;
    const inverse = 1 / Math.max(tx * tx + ty * ty, 1);
    const omega = enabled ? 21 : 14;
    const damping = Math.exp(-omega * dt);
    const { data, width: columns, height: rows } = brushMap.image;
    let active = false;
    for (let row = 0, i = 0; row < rows; row++) {
      const relativeY = (row + 0.5) / rows * brushHeight - my;
      for (let column = 0; column < columns; column++, i += 4) {
        const relativeX = (column + 0.5) / columns * brushWidth - mx;
        let goalX = 0, goalY = 0;
        if (enabled && Math.abs(relativeX) < reach + Math.abs(tx) && Math.abs(relativeY) < reach + Math.abs(ty)) {
          const along = THREE.MathUtils.clamp(-(relativeX * tx + relativeY * ty) * inverse, 0, 1);
          const dx = relativeX + along * tx;
          const dy = relativeY + along * ty;
          const distance = Math.hypot(dx, dy);
          if (distance < reach) {
            const falloff = 1 - THREE.MathUtils.smoothstep(distance / reach, 0, 1);
            const pressure = cursor.z * falloff * (1 - 0.42 * along);
            const normal = 8.5 / (distance + 6);
            goalX = pressure * ((dx - 0.25 * dy) * normal + tx * 0.075);
            goalY = pressure * ((dy + 0.25 * dx) * normal + ty * 0.075);
          }
        }

        for (let axis = 0; axis < 2; axis++) {
          const j = i + axis;
          const goal = axis === 0 ? goalX : goalY;
          const displacement = brushState[j] - goal;
          const slope = brushState[j + 2] + omega * displacement;
          brushState[j] = goal + (displacement + slope * dt) * damping;
          brushState[j + 2] = (brushState[j + 2] - omega * slope * dt) * damping;
          if (Math.abs(brushState[j]) > 0.11 || Math.abs(brushState[j + 2]) > 0.7) active = true;
          data[j] = Math.round(128 + 9 * THREE.MathUtils.clamp(brushState[j], -14, 14));
        }
      }
    }
    brushMap.needsUpdate = true;
    brushActive.value = active ? 1 : 0;
    previousBrushX = mx;
    previousBrushY = my;
    wasBrushing = enabled;
  }

  const animationGLSL = `
    uniform float time, elapsed, motion, sceneYaw;
    const bool silverScene = ${Boolean(silver)};

    float stage(float start, float end) {
      return clamp((elapsed - start) / (end - start), 0.0, 1.0);
    }

    mat2 rotation(float a) {
      return mat2(cos(a), sin(a), -sin(a), cos(a));
    }


    float meteorProgress(float sampleTime) {
      float up = smoothstep(${START}, ${APEX}, sampleTime);
      float down = smoothstep(${APEX}, ${IMPACT}, sampleTime);
      return 0.70 * up + 0.30 * down;
    }

    float meteorFade() {
      return smoothstep(${START}, ${START + 0.16}, elapsed)
        * (1.0 - smoothstep(${IMPACT + 0.035}, ${IMPACT + 0.36}, elapsed));
    }

    vec3 impactPoint() {
      return vec3(0.0, ${IMPACT_Y}, ${IMPACT_Z});
    }

    float colorFront() {
      float progress = stage(${COLOR_SWEEP_START}, ${COLOR_SWEEP_END});
      return mix(-0.09, 1.15, progress);
    }

    float ribbonProgress() {
      if (silverScene) {
        float t = stage(${silverTime('launch')}, ${silverTime('summit')});
        return mix(t, smoothstep(0.0, 1.0, t), 0.36);
      }
      return smoothstep(0.0, 1.0, stage(${COLORS_END}, ${RIBBON_END})) * 1.055;
    }

    float tipLightLevel() {
      return smoothstep(${RIBBON_END}, ${RIBBON_END + 0.42}, elapsed);
    }

    float tipLightAt(vec3 point) {
      vec3 offset = point - vec3(0.0, ${TIP_LIGHT_Y}, 0.0);
      return tipLightLevel() * exp(-8.0 * dot(offset, offset));
    }

    float ribbonWidth(float h) {
      return mix(1.0, 0.35, pow(h, 1.3)) * (0.91 + 0.13 * sin(h * 62.0) + 0.09 * cos(h * 123.0));
    }

    float ribbonAngle(float h) {
      if (silverScene) return ${(silver?.helix.phase ?? 0).toFixed(2)} - h * ${(silver?.helix.turns ?? 0).toFixed(2)} * 6.2831853;
      return ${RIBBON_PHASE} - h * ${RIBBON_TURNS} * 6.2831853;
    }

    vec3 ascent(float h) {
      float theta = h * 2.15 * 6.2831853 - 0.80;
      float radius = 0.16 + 2.25 * pow(1.0 - h, 0.91);
      vec3 orbit = vec3(cos(theta) * radius, mix(0.64, ${TREE_TOP}, h), sin(theta) * radius);
      float departure = smoothstep(0.0, 0.15, h);
      return mix(vec3(0.0, 0.61 + h * 5.1, 0.10), orbit, departure);
    }

    vec3 meteorPath(float progress) {
      if (progress < 0.70) return ascent(progress / 0.70);

      // Keep the apex connected to the ascent. Gravity steepens the turn into the fall.
      float fall = (progress - 0.70) / 0.30;
      vec3 crest = ascent(1.0);
      vec3 point = mix(crest, impactPoint(), pow(fall, 1.32));
      point.x += 0.39 * sin(fall * 3.1415927) * (1.0 - fall);
      point.y += 0.085 * sin(fall * 3.1415927);
      return point;
    }

    vec3 ribbonPath(float h) {
      float theta = ribbonAngle(h);
      if (silverScene) {
        float radius = 0.035 + 2.38 * pow(1.0 - h, 0.96);
        vec2 orbit = radius * vec2(cos(theta - sceneYaw), sin(theta - sceneYaw));
        float nearArc = smoothstep(-0.35, 0.62, orbit.y / radius);
        float lift = 0.085 * orbit.x / radius * nearArc * (1.0 - h);
        return vec3(orbit.x, mix(${TREE_BOTTOM}, ${TREE_TOP - 0.04}, h) + lift, orbit.y);
      }
      float scallop = 0.035 * sin(theta * 2.0 + h * 13.0);
      float radius = 0.14 + 2.13 * pow(1.0 - h, 0.97)
        + (0.14 + scallop) * (1.0 - h);
      vec3 point = vec3(cos(theta) * radius, mix(${TREE_BOTTOM}, ${TREE_TOP - 0.11}, h), sin(theta) * radius);
      point.xz = rotation(sceneYaw) * point.xz;
      float nearArc = smoothstep(-0.35, 0.62, point.z / radius);
      point.y += 0.18 * point.x / radius * nearArc * (1.0 - h);
      return point;
    }
  `;

  const themeGLSL = `
    uniform vec3 themeTint;

    vec3 applyTheme(vec3 color) {
      if (themeTint.r == 0.0) return color;

      // Recolor the pink contribution while keeping white glints and cool ornaments.
      float luminance = dot(color, vec3(0.2126, 0.7152, 0.0722));
      float pinkChroma = max(0.0, min(color.r - color.g, 1.5 * (color.r - color.b)));
      float strength = smoothstep(0.0, 0.56, pinkChroma / max(luminance, 0.001));
      return mix(color, luminance * themeTint, strength);
    }
  `;

  const silverColorGLSL = `
    vec3 silverColor(vec3 light, float height) {
      const vec3 tint = vec3(${silverTint.join(', ')});
      if (${Boolean(silver && themeName === 'festive')}) {
        vec3 colors = 0.86 + 0.54 * cos(6.2831853 * (height * 1.12 + vec3(0.08, 0.72, 0.41)));
        return light * colors * vec3(1.15, 1.08, 0.87);
      }
      return light * tint;
    }
  `;

  const vertexShader = `
    attribute vec3 origin;
    attribute vec3 tint;
    attribute vec4 spec;
    uniform float pixelScale, scale, layer, particleZoom, brushActive;
    uniform vec2 screenSize;
    uniform vec3 pink, heart;
    uniform bool festiveTheme, auroraTheme, realisticTheme;
    uniform sampler2D brush;
    varying vec3 particleColor;
    varying float opacity, style, angle;

    ${animationGLSL}
    ${themeGLSL}
    ${silverColorGLSL}

    vec3 bulbColor(float seed) {
      if (seed < 0.24) return vec3(1.55, 0.065, 0.095);
      if (seed < 0.46) return vec3(1.24, 0.60, 0.10);
      if (seed < 0.66) return vec3(0.055, 0.38, 1.52);
      if (seed < 0.82) return vec3(0.63, 0.15, 1.25);
      if (seed < 0.93) return vec3(0.04, 0.94, 0.26);
      return vec3(1.0, 0.85, 0.66);
    }

    float brightness(vec3 color) {
      return dot(color, vec3(0.2126, 0.7152, 0.0722));
    }

    void main() {
      float phase = spec.y;
      float size = spec.x;
      float speed = 0.85 + fract(phase * 3.73) * 3.4;
      float flash = pow(max(0.0, sin(time * speed + phase)), 8.0) * motion;
      float twinkle = 0.73 + 0.19 * sin(time * speed * motion + phase) + flash * 0.56;
      vec3 point = position;
      float h = clamp((point.y - ${TREE_BOTTOM}) / (${TREE_TOP} - ${TREE_BOTTOM}), 0.0, 1.0);
      float turn = sceneYaw;
      particleColor = tint;
      opacity = twinkle;
      style = spec.w;
      angle = phase;
      vec3 sprayDirection = vec3(0.0);

      if (layer > 11.5) {
        float grow = smoothstep(${silverTime('launch')} + 0.02, ${silverTime('launch')} + 0.71, elapsed);
        point.xz = rotation(turn) * point.xz;
        point.y = 0.026 + (point.y - 0.026) * grow;
        float edge = smoothstep(0.43, 0.94, spec.z);
        float light = 0.14 + 0.21 * edge + 0.11 * position.y + origin.x * 0.15;
        particleColor = vec3(light);
        opacity = grow * mix(0.12, 0.37, edge) * (0.87 + 0.13 * twinkle);
      } else if (layer > 10.5) {
        // Offset each wave from the exact contact point in the ground plane.
        float age = elapsed - origin.z - spec.z;
        float t = max(0.0, age);
        float radius = 0.13 + 2.50 * (1.0 - exp(-t * 1.46)) + position.y;
        vec2 ring = position.xz * radius;
        point = vec3(origin.x + ring.x,
          0.028 + 0.048 * sin(t * 14.0 + phase) * exp(-2.9 * t),
          origin.y + ring.y);
        opacity *= smoothstep(0.0, 0.065, age) * (1.0 - smoothstep(0.35, 1.24, t)) * 0.82;
        particleColor = vec3(0.59, 0.80, 1.16);
      } else if (layer > 9.5) {
        // One evenly spaced bead per turn, with the wrap hidden at the two ends.
        float age = max(0.0, elapsed - ${silverTime('chase')});
        float travel = fract(spec.z + age * motion / ${silverTime('beadTravel')});
        point = ribbonPath(travel);
        float ends = smoothstep(0.0, 0.017, travel) * (1.0 - smoothstep(0.979, 1.0, travel));
        float enter = smoothstep(0.0, 0.62, age);
        opacity = ends * enter * position.x * (0.94 + 0.06 * sin(time * motion * 1.22 + spec.z * 47.0));
        particleColor = vec3(1.28, 1.35, 1.44);
      } else if (layer < 1.5) {
        float trail = spec.z;
        float tailLength = mix(1.64, 0.77, smoothstep(${APEX}, ${IMPACT}, elapsed));
        float sampleTime = elapsed - trail * tailLength;
        float along = meteorProgress(sampleTime);
        float age = trail * trail;
        point = meteorPath(along) + origin * (0.45 + age);
        point.y -= age * 0.40;
        particleColor = mix(pink, vec3(1.0, 0.77, 0.90), 0.78 * (1.0 - trail));
        float headFade = 1.0 - smoothstep(${IMPACT}, ${IMPACT + 0.11}, sampleTime);
        opacity = step(${START}, sampleTime) * meteorFade() * headFade * exp(-trail * 2.9);
        angle = 0.0;
      } else if (layer < 2.5) {
        float birth = stage(${GATHER_START}, ${GATHER_END});
        float delay = h * 0.61 + spec.z * 0.10;
        float gather = smoothstep(delay, delay + 0.25, birth);
        point = mix(origin, position, gather);
        float curl = (1.0 - gather) * (realisticTheme ? 7.23 : (1.7 + fract(phase) * 0.6)) + turn;
        point.xz = rotation(curl) * point.xz;
        point.y += (realisticTheme ? 0.34 : 0.24) * sin(gather * 3.1415927);
        point.y += motion * gather * 0.042 * sin(time * 1.6 + phase);
        float release = smoothstep(delay, delay + 0.10, birth);
        opacity *= release * mix(0.58, 1.10, gather);
        // A narrow front sweeps through the branches as the pink tree takes shape.
        float phaseAround = atan(position.z, position.x);
        float front = colorFront() - h + 0.021 * sin(phaseAround + 15.0 * h);
        float colored = smoothstep(-0.033, 0.087, front) * smoothstep(0.54, 0.98, gather);
        float crest = exp(-pow((front - 0.015) * 30.0, 2.0)) * smoothstep(0.71, 0.99, gather);

        float depth = smoothstep(-0.57, 0.91, sin(phaseAround - turn));
        float tier = fract(h * ${BRANCH_TIERS}.0 + 0.025);
        float rim = exp(-pow(min(tier, 1.0 - tier) * 4.3, 1.7));
        float shell = 0.15 + 2.36 * pow(1.0 - h, 0.93);
        float surface = smoothstep(0.39, 1.03, length(position.xz) / shell);
        float band = exp(-3.5 * (1.0 - cos(phaseAround - ribbonAngle(h))))
          * smoothstep(h, h + 0.09, ribbonProgress()) * surface;
        float key = 0.24 + 0.76 * smoothstep(-0.69, 0.94, cos(phaseAround - turn - 0.62));
        float fleck = smoothstep(0.84, 1.0, spec.z) * (0.14 + rim * 0.20);
        float shade = clamp(0.045 + surface * (0.14 + 0.47 * rim) * mix(0.40, 1.0, depth)
          + 0.22 * key + 0.18 * spec.z + 0.33 * band + fleck, 0.0, 1.13);
        vec3 pinkShade = mix(vec3(0.26, 0.011, 0.061), vec3(0.92, 0.20, 0.49), shade);
        pinkShade += vec3(0.23, 0.056, 0.12) * fleck;
        vec3 pearl = mix(tint, vec3(1.13, 0.94, 1.04), 0.66 * (0.31 + rim * surface * 0.69));
        vec3 finalShade = mix(vec3(0.25, 0.075, 0.17), pearl, shade);
        finalShade += vec3(0.46, 0.41, 0.45) * (fleck + rim * surface * 0.29);
        if (themeTint.g > themeTint.r * 1.15) {
          pinkShade = mix(vec3(0.012, 0.055, 0.031), vec3(0.10, 0.31, 0.17), shade);
          finalShade = mix(vec3(0.008, 0.035, 0.022), vec3(0.19, 0.43, 0.25), shade);
          finalShade += vec3(0.12, 0.20, 0.12) * (fleck + rim * surface * 0.29);
        }
        if (themeTint.b > themeTint.r * 1.25) {
          pinkShade = mix(vec3(0.008, 0.035, 0.10), vec3(0.025, 0.22, 0.37), shade);
          finalShade = mix(vec3(0.006, 0.018, 0.065), vec3(0.055, 0.31, 0.43), shade);
          finalShade += vec3(0.08, 0.17, 0.23) * (fleck + rim * surface * 0.29);
        }
        finalShade += vec3(0.40, 0.13, 0.24) * band * mix(0.33, 0.82, rim);
        particleColor = mix(pinkShade, finalShade, colored)
          + vec3(0.82, 0.55, 0.73) * crest * surface * (0.38 + rim * 0.62)
          + vec3(0.53, 0.28, 0.43) * tipLightAt(point);
        if (festiveTheme) {
          float bulb = step(0.80, fract(phase * 5.29));
          vec3 needles = mix(vec3(0.12, 0.58, 0.29), vec3(0.42, 0.89, 0.60), surface);
          vec3 lights = bulbColor(fract(phase * 8.61)) * (1.7 + flash * 0.44);
          vec3 festiveShade = brightness(finalShade) * mix(needles, lights, bulb);
          festiveShade += vec3(0.96, 0.74, 0.43) * (crest * surface * 0.58 + tipLightAt(point) * 0.5);
          particleColor = mix(particleColor, festiveShade, colored);
        }
        opacity *= mix(0.39, 1.33, shade) * (0.61 + 0.73 * colored + 0.56 * crest * surface);
        size *= mix(0.78, 1.05, shade) * (1.0 + 0.18 * flash + 0.16 * crest * surface)
          * mix(1.0, 0.77, smoothstep(0.78, 1.0, h));
        if (style > 2.5) {
          opacity *= 0.52 + flash * 1.10;
        } else if (style > 1.5) {
          opacity *= 0.19 + rim * surface * 0.24 + band * 0.20;
        }
        if (silverScene) {
          float edge = ribbonProgress() - h;
          float visible = smoothstep(-0.012, 0.047, edge + 0.020 * sin(phase + phaseAround * 3.0))
            * smoothstep(${silverTime('launch')}, ${silverTime('launch')} + 0.28, elapsed);
          float current = exp(-pow((edge - 0.02) * 23.0, 2.0));
          float drift = (1.0 - visible) * (0.08 + 0.27 * spec.z);
          point = position;
          point.xz = rotation(turn) * (point.xz * (1.0 + drift));
          point.y += visible * motion * 0.021 * sin(time * 1.7 + phase);

          float grain = 0.70 * shade + 0.26 * rim + 0.15 * spec.z;
          vec3 ice = mix(vec3(0.12, 0.24, 0.44), vec3(0.66, 0.86, 1.18), grain);
          particleColor = ice + vec3(0.26, 0.41, 0.59) * (current * surface + band * 0.35);
          float glint = smoothstep(0.94, 1.0, spec.z);
          opacity = visible * twinkle * (0.18 + 0.26 * shade + 0.13 * rim + 0.16 * band
            + 0.20 * current * surface + glint * 0.31);
          if (style > 2.5) {
            particleColor += vec3(0.45, 0.47, 0.55);
            opacity *= 0.75 + flash * 0.38;
          } else if (style > 1.5) {
            opacity *= 0.28 + rim * 0.19;
          }
          size *= 0.78;
        }
      } else if (layer < 3.5) {
        float front = ribbonProgress();
        float along = spec.z;
        vec3 center = ribbonPath(along);
        vec2 radial = normalize(center.xz);
        vec2 tangent = vec2(-radial.y, radial.x);
        float width = ribbonWidth(along);
        float facing = smoothstep(-0.32, 0.36, center.z / max(length(center.xz), 0.2));
        float reveal = smoothstep(along, along + 0.043, front);
        float leading = exp(-120.0 * abs(front - along));
        float bright = position.x;
        float pulse = 0.5 + 0.5 * sin(time * 2.7 * motion + along * 145.0 + phase * 0.46);

        // Offsets live in the radial, vertical and tangential directions of the helix.
        point = center;
        point.xz += (radial * origin.x + tangent * origin.z) * width;
        point.y += origin.y * width;

        if (position.y > 0.5) {
          float age = fract(position.z + time * motion * (0.67 + 0.28 * bright));
          float flight = motion > 0.5 ? age : position.z;
          float spread = origin.z * 2.1 + 0.08 * sin(phase);
          vec2 spray = radial * (0.60 + 0.10 * bright) + tangent * spread;
          float tilt = (0.74 + 0.14 * phase / 6.2831853) * mix(0.56, 1.0, smoothstep(0.0, 0.20, along));
          sprayDirection = vec3(spray.x, -tilt, spray.y);
          float fallRoom = mix(0.6, 1.0, smoothstep(0.0, 0.19, along));
          float travel = pow(flight, 0.81) * (0.24 + 1.10 * bright) * width * fallRoom;
          point += sprayDirection * travel;
          point.y += 0.073 * sin(flight * 6.2831853 + phase) * flight * width * motion;
          float envelope = smoothstep(0.015, 0.14, flight) * (1.0 - smoothstep(0.40, 1.0, flight));
          float silver = 0.44 + 0.52 * fract(phase * 7.14);
          particleColor = mix(vec3(1.0, 0.15, 0.40), vec3(1.18, 0.89, 1.01), silver);
          opacity *= reveal * envelope * mix(0.13, 0.97, facing) * (0.70 + 0.51 * pulse);
          size *= (0.77 + 0.32 * flight) * mix(0.69, 1.04, width);
        } else {
          float turbulence = sin(time * motion * 1.48 + along * 215.0 + phase);
          point.y += 0.022 * turbulence * width * motion;
          point.xz += radial * (0.017 * turbulence * width * motion);
          float blush = clamp(bright * 0.72 + pulse * 0.18 + leading * 0.24, 0.0, 1.0);
          float density = position.z;
          particleColor = mix(vec3(0.91, 0.092, 0.31), vec3(1.43, 0.78, 1.06), blush);
          particleColor += vec3(0.21, 0.11, 0.15) * density;
          if (auroraTheme) {
            float wave = 0.5 + 0.5 * sin(along * 15.0 + time * 0.62 + phase * 0.35);
            vec3 aurora = mix(vec3(0.08, 0.95, 0.70), vec3(0.40, 0.34, 1.15), wave);
            particleColor = aurora * (0.72 + 0.48 * blush);
            opacity *= 1.12;
          }
          opacity *= reveal * mix(0.10, 0.94, facing) * (0.65 + 0.45 * pulse) * mix(0.82, 1.36, density);
          size *= (1.0 + 0.30 * leading) * mix(0.73, 1.10, width);
        }
        if (silverScene) {
          float lit = smoothstep(along - 0.004, along + 0.022, front);
          float face = mix(0.36, 1.0, facing);
          if (position.y > 0.5) {
            // Frost dust softly surrounds the narrow icy core.
            particleColor = mix(vec3(0.22, 0.45, 0.75), vec3(0.74, 0.93, 1.14), bright);
            point = mix(center, point, 0.43);
            opacity *= 0.27 * face;
            size *= 0.59;
          } else {
            point = center + (point - center) * mix(0.57, 0.16, position.z);
            particleColor = mix(vec3(0.43, 0.68, 0.97), vec3(0.98, 1.16, 1.42), bright);
            opacity = lit * twinkle * face * mix(0.11, 0.26 + leading * 0.12, position.z);
            size *= position.z > 0.5 ? 0.62 : 0.57;
            if (style > 1.5 && style < 2.5) opacity *= 0.45;
          }
        }
      } else if (layer < 4.5) {
        point.xz = rotation(turn) * point.xz;
        float light = stage(${RIBBON_END}, ${END});
        float pulse = sin(light * 3.1415927);
        vec3 normal = origin;
        normal.xz = rotation(turn) * normal.xz;
        float key = smoothstep(-0.44, 0.88, dot(normal, vec3(-0.48, 0.55, 0.68)));
        float front = smoothstep(-0.28, 0.32, point.z);
        float rim = pow(1.0 - abs(normal.z), 2.0) * spec.z;
        vec3 blush = mix(vec3(0.78, 0.071, 0.30), heart, key);
        vec3 radiance = mix(blush, vec3(2.33, 1.58, 1.95), 0.37 * rim + 0.61 * key * spec.z);
        radiance += vec3(0.55, 0.31, 0.47) * (0.35 + 0.65 * front);
        particleColor = radiance + vec3(1.04, 0.54, 0.79) * tipLightAt(point);
        opacity *= smoothstep(0.0, 0.64, light) * (0.28 + 0.38 * key + 0.60 * rim + 0.29 * front);
        size *= 1.11 + 0.31 * pulse;
      } else if (layer < 5.5) {
        // A low, rotating galaxy stays around the gift after the rising storm dissolves.
        float birth = stage(${STORM_START}, ${GATHER_END});
        float distance = length(position.xz);
        float curve = 0.39 * (1.0 - exp(-distance * 0.64));
        float orbit = time * motion * (0.18 + 0.093 / (0.54 + distance));
        point.xz = rotation(orbit + curve + turn) * point.xz;
        point.z += ${IMPACT_Z};
        point.y += motion * 0.014 * sin(time * 1.4 + phase);
        float seeded = smoothstep(spec.z * 0.40, spec.z * 0.40 + 0.48, birth);
        float nearGift = 1.0 - smoothstep(0.08, 1.93, distance);
        float scatter = mix(0.37, 0.84, origin.x);
        float outskirts = 1.0 - 0.56 * smoothstep(2.38, 3.05, distance);
        opacity *= seeded * (0.30 + birth * 0.70) * mix(scatter, 0.98, nearGift) * outskirts;
        particleColor = mix(pink, vec3(1.24, 0.78, 0.94), 0.21 + nearGift * 0.53);
        if (auroraTheme) {
          float wave = 0.5 + 0.5 * sin(distance * 2.7 - time * 0.46 + phase);
          particleColor = mix(vec3(0.04, 0.42, 0.82), vec3(0.20, 0.95, 0.66), wave);
        }
        if (style > 1.5 && style < 2.5) opacity *= 0.56;
        if (silverScene) {
          float arrival = smoothstep(${silverTime('launch')}, ${silverTime('launch')} + 1.45, elapsed);
          particleColor = vec3(0.23, 0.51, 0.77) * (0.72 + 0.28 * outskirts);
          opacity = twinkle * arrival * outskirts * 0.15 * (0.47 + 0.53 * scatter);
          size *= 0.76;
        }
      } else if (layer < 6.5) {
        // Spiral arms inherit the expansion and center of the impact ripples.
        float seconds = max(0.0, elapsed - ${STORM_START});
        float onset = spec.z * 0.17 + length(position.xz) * 0.045;
        float burst = max(0.0, seconds - onset);
        float reach = 1.0 - exp(-2.45 * burst);
        float takeoff = stage(${GATHER_START - 0.09}, ${GATHER_END - 0.44});
        float rise = smoothstep(spec.z * 0.29, 0.62 + spec.z * 0.36, takeoff);
        point.xz *= reach * mix(1.0, 0.30, rise);
        point.xz = rotation(-1.85 * seconds - takeoff * (1.3 + spec.z * 1.9)) * point.xz;
        point.y = point.y * reach * smoothstep(0.08, 0.66, seconds)
          + rise * (0.26 + 3.28 * spec.z);
        point += impactPoint();
        particleColor = mix(pink, vec3(1.0, 0.64, 0.86), spec.z * 0.95);
        float hatch = 0.70 + 0.30 * sin(phase + 14.0 * seconds);
        opacity *= smoothstep(0.03, 0.31, burst) * hatch
          * (1.0 - smoothstep(0.23 + spec.z * 0.22, 0.71 + spec.z * 0.27, takeoff));
        if (style > 1.5 && style < 2.5) opacity *= (0.42 - 0.23 * rise) * smoothstep(0.14, 0.7, seconds);
      } else if (layer < 7.5) {
        float age = elapsed - ${IMPACT} - spec.z;
        float t = max(age, 0.0);
        float fadeIn = smoothstep(0.0, 0.044, age);
        vec2 radial = point.xz;
        if (position.y > 1.5) {
          // The short pink flash is anchored at exactly the point of contact.
          point = impactPoint();
          opacity = fadeIn * exp(-13.0 * t);
          particleColor = vec3(1.42, 0.64, 0.94);
          size *= 0.68 + 0.32 * (1.0 - exp(-7.0 * t));
        } else if (position.y > 0.5) {
          float flight = clamp(t / origin.z, 0.0, 1.0);
          float lift = 4.0 * flight * (1.0 - flight) * origin.y;
          point = impactPoint() + vec3(radial.x * origin.x * flight, lift, radial.y * origin.x * flight);
          opacity *= fadeIn * (1.0 - smoothstep(0.40, 1.0, flight));
          particleColor = mix(pink, vec3(1.26, 0.75, 0.98), 0.72);
        } else {
          float radius = 2.79 * (1.0 - exp(-2.37 * t));
          float width = origin.x * (0.28 + t);
          point = impactPoint() + vec3(radial.x * (radius + width),
            origin.y * sin(15.0 * t + phase) * exp(-2.5 * t), radial.y * (radius + width));
          opacity *= fadeIn * (1.0 - smoothstep(0.27, 0.83, t)) * (0.55 + 0.45 * origin.z);
          particleColor = mix(pink, vec3(1.19, 0.67, 0.92), origin.z);
        }
      } else if (layer < 8.5) {
        float front = colorFront() - h;
        float wire = smoothstep(${GUIDE_START} + h * 0.24, ${GUIDE_START} + h * 0.24 + 0.25, elapsed);
        float lit = exp(-pow((front + 0.026) * 28.0, 2.0));
        float exposed = 1.0 - smoothstep(-0.05, 0.105, front);
        point.xz = rotation(turn) * point.xz;
        particleColor = mix(vec3(0.57, 0.068, 0.26), vec3(1.23, 0.81, 0.98), lit);
        opacity *= wire * (0.31 * exposed + 0.95 * lit);
        size *= 1.0 + 0.43 * lit;
      } else {
        float spark = exp(-pow((elapsed - ${RIBBON_END + 0.28}) * 6.6, 2.0));
        opacity = tipLightLevel() * spec.z * (1.0 + 0.22 * spark);
        size *= 1.0 + 0.15 * spark + 0.025 * sin(time * 2.4) * motion;
      }

      vec4 view = modelViewMatrix * vec4(point, 1.0);
      if (style > 4.5 && style < 5.5) {
        vec3 flow = mat3(modelViewMatrix) * sprayDirection;
        vec2 projected = flow.xy - view.xy * flow.z / view.z;
        angle = atan(projected.x, -projected.y);
      }
      vec4 clip = projectionMatrix * view;
      if (layer > 1.5 && layer < 3.5 && brushActive > 0.5) {
        vec2 uv = clip.xy / clip.w * 0.5 + 0.5;
        vec2 spring = (texture2D(brush, uv).rg * 255.0 - 128.0) / 9.0;
        float grain = 0.44 + 0.59 * fract(phase * 5.62);
        clip.xy += grain * spring * 2.0 * pixelScale / screenSize * clip.w;
      }
      gl_Position = clip;

      // Scale light coverage with projected area to keep additive brightness stable.
      float diameter = size * scale * 11.0 / -view.z * particleZoom;
      float screenDiameter = clamp(diameter, 0.92, style > 3.5 ? 136.0 : 94.0);
      float coverage = min(1.0, diameter / screenDiameter);
      opacity *= coverage * coverage;
      if (silverScene) {
        if (layer == 2.0 || layer == 3.0 || layer == 5.0 || layer == 11.0) {
          float height = layer == 3.0 ? spec.z : h;
          particleColor = silverColor(particleColor, height);
        }
      } else if (festiveTheme) {
        if (layer == 3.0) {
          float bulb = fract(sin(floor(spec.z * 142.0) * 43.13) * 6843.672);
          float coloredBulb = step(0.62, bulb);
          vec3 strand = mix(vec3(1.16, 0.81, 0.44), bulbColor(fract(bulb * 43.7)) * 1.32, coloredBulb);
          particleColor = brightness(particleColor) * strand;
        } else if (layer == 4.0 || layer == 9.0) {
          particleColor = brightness(particleColor) * vec3(1.22, 0.86, 0.49);
        }
      } else if (layer != 5.0) {
        particleColor = applyTheme(particleColor);
      }
      gl_PointSize = screenDiameter;
    }
  `;

  const fragmentShader = `
    varying vec3 particleColor;
    varying float opacity, style, angle;

    void main() {
      vec2 uv = gl_PointCoord * 2.0 - 1.0;
      float radius = length(uv);
      float core = 1.0 - smoothstep(0.04, 0.51, radius);
      float halo = exp(-4.7 * radius * radius) * (1.0 - smoothstep(0.54, 1.0, radius));
      float light = 0.68 * core + 0.32 * halo;

      if (style > 5.5) {
        light = exp(-5.3 * radius * radius) * (1.0 - smoothstep(0.62, 1.0, radius));
      } else if (style > 4.5) {
        vec2 grain = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * uv;
        float streak = exp(-abs(grain.x) * 23.0 - 3.45 * grain.y * grain.y);
        light = (streak + halo * 0.14) * (1.0 - smoothstep(0.60, 1.0, radius));
      } else if (style > 3.5) {
        float flare = exp(-abs(uv.x) * 2.4 - abs(uv.y) * 47.0);
        light = flare * 0.58 * (1.0 - smoothstep(0.53, 1.0, abs(uv.x)));
      } else if (style > 2.5) {
        // Thin diffraction spikes and a warm-white glint inside a pink halo.
        vec2 axes = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * uv;
        vec2 rays = exp(-abs(axes) * vec2(6.0, 8.0)) * exp(-abs(axes.yx) * 51.0);
        light = (0.65 * exp(-36.0 * radius * radius) + 0.29 * halo
          + 0.76 * (rays.x + rays.y)) * (1.0 - smoothstep(0.68, 1.0, radius));
      } else if (style > 1.5) {
        vec2 haze = vec2(uv.x, uv.y * 1.35);
        light = 0.43 * exp(-4.1 * dot(haze, haze)) * (1.0 - smoothstep(0.63, 1.0, radius));
      } else if (style > 0.5) {
        vec2 grain = mat2(cos(angle), sin(angle), -sin(angle), cos(angle)) * uv;
        grain.x *= 2.65;
        float lengthSquared = dot(grain, grain);
        light = (0.66 * exp(-4.0 * lengthSquared) + 0.28 * halo) * (1.0 - smoothstep(0.60, 1.0, radius));
      }

      float alpha = light * opacity;
      if (alpha < 0.006) discard;
      gl_FragColor = vec4(particleColor, alpha);
    }
  `;

  function addLayer(layer, count, generate) {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const origins = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const specs = new Float32Array(count * 4);
    for (let i = 0; i < count; i++) {
      const { point, origin = [0, 0, 0], color = PINK, size, sequence = Math.random(), style = 0 } = generate(i);
      const index = i * 3;
      positions.set(point, index);
      origins.set(origin, index);
      colors.set([color.r, color.g, color.b], index);
      specs.set([size, Math.random() * TAU, sequence, style], i * 4);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('origin', new THREE.BufferAttribute(origins, 3));
    geometry.setAttribute('tint', new THREE.BufferAttribute(colors, 3));
    geometry.setAttribute('spec', new THREE.BufferAttribute(specs, 4));
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: clock, elapsed: intro, scale: pointScale, pixelScale, motion, sceneYaw, screenSize, particleZoom, brush, brushActive,
        layer: { value: layer }, pink: { value: PINK }, heart: { value: HEART }, themeTint, festiveTheme, auroraTheme, realisticTheme: { value: realisticTheme }
      },
      vertexShader,
      fragmentShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: layer === 2 || layer === 3 || layer === 5 || layer === 6 || layer === 12,
      depthWrite: false
    });
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    scene.add(points);
    return points;
  }

  const branchColor = new THREE.Color(realisticTheme ? 0x76543a : themeName === 'pine' ? 0xc4e8c9 : 0xfff0f8);

  // A layered evergreen with visible radial boughs, secondary twigs and dense needle sprays.
  const realisticTree = new THREE.Group();
  realisticTree.visible = false;
  realisticTree.position.set(0, TREE_BOTTOM, 0);
  scene.add(realisticTree);
  if (realisticTheme) {
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x60432d, roughness: 0.96 });
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.16, 4.48, 10), trunkMaterial);
    trunk.position.y = 2.18;
    realisticTree.add(trunk);

    const deepPine = new THREE.MeshStandardMaterial({ color: 0x082719, roughness: 0.96, side: THREE.DoubleSide });
    const midPine = new THREE.MeshStandardMaterial({ color: 0x10452a, roughness: 0.92, side: THREE.DoubleSide });
    const lightPine = new THREE.MeshStandardMaterial({ color: 0x23633a, roughness: 0.88, side: THREE.DoubleSide });
    const tiers = [
      { y: 0.08, h: 1.34, r: 2.02, branches: 46 },
      { y: 0.62, h: 1.28, r: 1.80, branches: 44 },
      { y: 1.20, h: 1.20, r: 1.55, branches: 40 },
      { y: 1.78, h: 1.12, r: 1.29, branches: 36 },
      { y: 2.34, h: 1.02, r: 1.02, branches: 32 },
      { y: 2.88, h: 0.92, r: 0.74, branches: 26 },
      { y: 3.38, h: 0.82, r: 0.48, branches: 20 }
    ];

    // Build the crown from irregular boughs rather than stacked geometric cones.
    const branchGeometry = new THREE.CylinderGeometry(0.009, 0.045, 1, 5, 1);
    const branchMaterial = new THREE.MeshStandardMaterial({ color: 0x315b36, roughness: 0.92 });
    const branchCount = tiers.reduce((sum, tier) => sum + tier.branches, 0);
    const branches = new THREE.InstancedMesh(branchGeometry, branchMaterial, branchCount);
    const twigGeometry = new THREE.CylinderGeometry(0.005, 0.020, 1, 4, 1);
    const twigMaterial = new THREE.MeshStandardMaterial({ color: 0x285333, roughness: 0.94 });
    const twigCount = branchCount * 8;
    const twigs = new THREE.InstancedMesh(twigGeometry, twigMaterial, twigCount);
    const needleGeometry = new THREE.ConeGeometry(0.014, 0.34, 4, 1);
    needleGeometry.translate(0, 0.16, 0);
    const needleMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.98, metalness: 0.0, vertexColors: false });
    const needleCount = count(32000, 17000);
    const needles = new THREE.InstancedMesh(needleGeometry, needleMaterial, needleCount);
    const dummy = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const temp = new THREE.Vector3();
    let branchIndex = 0, twigIndex = 0, needleIndex = 0;

    function placeSegment(mesh, index, from, to, thickness) {
      temp.subVectors(to, from);
      dummy.position.copy(from).add(to).multiplyScalar(0.5);
      dummy.quaternion.setFromUnitVectors(up, temp.clone().normalize());
      dummy.scale.set(thickness, temp.length(), thickness);
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }

    for (let t = 0; t < tiers.length; t++) {
      const tier = tiers[t];
      for (let b = 0; b < tier.branches; b++) {
        const angle = (b / tier.branches) * TAU + t * 0.37 + offset(0.26);
        const y = tier.y + tier.h * (0.20 + Math.random() * 0.32);
        const root = new THREE.Vector3(Math.cos(angle) * 0.10, y, Math.sin(angle) * 0.10);
        const length = tier.r * (0.78 + Math.random() * 0.20);
        const droop = 0.25 + Math.random() * 0.27;
        const tip = new THREE.Vector3(Math.cos(angle) * length, y - droop, Math.sin(angle) * length);
        placeSegment(branches, branchIndex++, root, tip, 1);

        // Fine, alternating side sprays create the layered silhouette of natural fir boughs.
        for (let s = 0; s < 8; s++) {
          const f = 0.12 + s * 0.105;
          const base = root.clone().lerp(tip, f);
          const side = (s - 3) * 0.105 + offset(0.08);
          const twigAngle = angle + side;
          const twigTip = base.clone().add(new THREE.Vector3(
            Math.cos(twigAngle) * tier.r * (0.12 + Math.random() * 0.07),
            0.025 + Math.random() * 0.11,
            Math.sin(twigAngle) * tier.r * (0.12 + Math.random() * 0.07)
          ));
          placeSegment(twigs, twigIndex++, base, twigTip, 0.72);

          for (let k = 0; k < Math.ceil(needleCount / twigCount); k++) {
            if (needleIndex >= needleCount) break;
            const fanAngle = twigAngle + offset(0.92);
            const direction = new THREE.Vector3(
              Math.cos(fanAngle) * (0.72 + Math.random() * 0.40),
              -0.18 + Math.random() * 0.48,
              Math.sin(fanAngle) * (0.72 + Math.random() * 0.40)
            ).normalize();
            const at = base.clone().lerp(twigTip, 0.12 + Math.random() * 1.02);
            at.addScaledVector(direction, Math.random() * 0.045);
            dummy.position.copy(at);
            dummy.quaternion.setFromUnitVectors(up, direction);
            const scale = 0.72 + Math.random() * 0.72;
            dummy.scale.set(scale, scale, scale);
            dummy.updateMatrix();
            needles.setMatrixAt(needleIndex, dummy.matrix);
            const needleShade = new THREE.Color().setHSL(
              0.315 + Math.random() * 0.055,
              0.34 + Math.random() * 0.24,
              0.105 + Math.random() * 0.105
            );
            needles.setColorAt(needleIndex, needleShade);
            needleIndex++;
          }
        }
      }
    }
    branches.count = branchIndex;
    twigs.count = twigIndex;
    needles.count = needleIndex;
    branches.instanceMatrix.needsUpdate = true;
    twigs.instanceMatrix.needsUpdate = true;
    needles.instanceMatrix.needsUpdate = true;
    if (needles.instanceColor) needles.instanceColor.needsUpdate = true;
    realisticTree.add(branches, twigs, needles);

    const ornamentMaterials = [
      new THREE.MeshStandardMaterial({ color: 0xb51f32, metalness: 0.68, roughness: 0.23, emissive: 0x31050a }),
      new THREE.MeshStandardMaterial({ color: 0xe9bd73, metalness: 0.82, roughness: 0.19, emissive: 0x39220a }),
      new THREE.MeshStandardMaterial({ color: 0xffe7bd, metalness: 0.46, roughness: 0.22, emissive: 0x39220a })
    ];
    const baubleGeometry = new THREE.SphereGeometry(0.083, 14, 12);
    for (let i = 0; i < 82; i++) {
      const tier = tiers[Math.floor(Math.random() * tiers.length)];
      const angle = i * 2.399963 + 0.4;
      const radius = tier.r * (0.78 + Math.random() * 0.17);
      const bauble = new THREE.Mesh(baubleGeometry, ornamentMaterials[i % ornamentMaterials.length]);
      bauble.position.set(Math.cos(angle) * radius, tier.y + 0.28 + Math.random() * tier.h * 0.36, Math.sin(angle) * radius);
      realisticTree.add(bauble);
    }

    // A small number of warm pin lights sit between the ornaments.
    const lightGeometry = new THREE.SphereGeometry(0.035, 8, 8);
    const lightMaterial = new THREE.MeshBasicMaterial({ color: 0xffd98a });
    for (let i = 0; i < 64; i++) {
      const tier = tiers[i % tiers.length];
      const angle = i * 2.399963;
      const radius = tier.r * (0.68 + (i % 4) * 0.07);
      const lamp = new THREE.Mesh(lightGeometry, lightMaterial);
      lamp.position.set(Math.cos(angle) * radius, tier.y + 0.18 + (i % 5) * 0.12, Math.sin(angle) * radius);
      realisticTree.add(lamp);
    }

    const leaderShoot = new THREE.Mesh(
      new THREE.CylinderGeometry(
        0.018, 0.065,
        template === 'heart' ? 0.54 : 1.28,
        7
      ),
      branchMaterial
    );
    // Extend the silver-tree leader toward the rising silver star; keep the heart-template leader short.
    leaderShoot.position.y = template === 'heart' ? 4.00 : silver ? 4.95 : 4.25;
    realisticTree.add(leaderShoot);

    // The heart animation is the topper in the gift-and-heart template, so do not add a competing tree star.
    if (!silver && template !== 'heart' && template !== 'starlight') {
      const star = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.25, 1),
        new THREE.MeshStandardMaterial({ color: 0xffd06f, metalness: 0.78, roughness: 0.18, emissive: 0x8b4d08, emissiveIntensity: 0.72 })
      );
      star.position.y = 4.83;
      realisticTree.add(star);
    }
  }

  const meteor = nonHeartTemplate ? null : addLayer(1, 610, i => {
    if (i < 4) {
      return { point: [0, 0, 0], size: [128, 53, 36, 21][i], style: [4, 2, 3, 0][i], sequence: 0 };
    }
    const tail = Math.random();
    const spread = 0.047 + tail * 0.48;
    return {
      point: [0, 0, 0],
      origin: [offset(spread), offset(spread * 0.7), offset(spread)],
      size: 2.0 + Math.pow(Math.random(), 2) * 6.7,
      style: i % 17 === 0 ? 3 : 0,
      sequence: tail
    };
  });

  const body = fireworks ? null : addLayer(2, count(42000, 23000), () => {
    const roll = Math.random();
    const rim = realisticTheme ? roll < 0.28 : roll < 0.31;
    const needle = realisticTheme ? roll >= 0.28 && roll < 0.76 : roll >= 0.31 && roll < 0.47;
    const glint = roll > (realisticTheme ? 0.992 : 0.985);
    const haze = roll > 0.965 && !glint;
    const angle = Math.random() * TAU;
    const tier = Math.floor(Math.pow(Math.random(), 1.42) * BRANCH_TIERS);
    const height = rim ? (tier + 0.03 + Math.pow(Math.random(), 2) * 0.27) / BRANCH_TIERS
      : Math.pow(Math.random(), 1.22);
    const tierHeight = (height * BRANCH_TIERS) % 1;
    const tapered = 0.13 + 2.04 * Math.pow(1 - height, 0.94);
    const skirt = Math.exp(-tierHeight * 5.0) * (0.31 - height * 0.18);
    const jagged = (Math.sin(angle * 8 + height * 17) + 0.50 * Math.cos(angle * 13 - tier * 2.7))
      * (1 - height) * 0.074;
    const shell = tapered + skirt + jagged;
    const volume = rim ? 0.83 + Math.pow(Math.random(), 0.62) * 0.19
      : 0.34 + Math.pow(Math.random(), 0.48) * 0.66;
    const radius = Math.max(0.025, shell * volume + offset(rim ? 0.09 : 0.21));
    const startAngle = angle + offset(1.55);
    const startRadius = (0.38 + Math.sqrt(Math.random()) * 2.1) * (0.7 + height * 0.3);
    const colored = glint || Math.random() < (realisticTheme ? 0.055 : 0.14);
    const branchSweep = rim ? (0.08 + 0.035 * (1 - height)) * Math.sin(angle + tier * 0.68) : 0;
    return {
      point: [Math.cos(angle) * radius,
        THREE.MathUtils.lerp(TREE_BOTTOM, TREE_TOP, height) + branchSweep + offset(rim ? 0.095 : 0.11),
        Math.sin(angle) * radius],
      origin: [Math.cos(startAngle) * startRadius, 0.13 + Math.random() * 0.30,
        Math.sin(startAngle) * startRadius],
      color: colored ? sample(ornaments) : rim && Math.random() < (realisticTheme ? 0.74 : 0.53) ? branchColor : sample(leaves),
      size: glint ? 8.0 + Math.random() * 10 : haze ? 13 + Math.random() * 10
        : needle ? (realisticTheme ? 2.8 + Math.random() * 3.8 : 2.05 + Math.random() * 2.45)
          : rim ? 2.05 + Math.random() * 2.45 : 1.36 + Math.pow(Math.random(), 1.5) * 3.2,
      style: glint ? 3 : haze ? 2 : needle ? 1 : 0
    };
  });

  const ribbonGrains = count(14600, 8450);
  const ribbonSpray = count(9900, 5200);
  const ribbon = fireworks ? null : addLayer(3, ribbonGrains + ribbonSpray, i => {
    const spray = i >= ribbonGrains;
    if (spray) {
      const needle = i % 7 < 3;
      const glint = i % 31 === 0;
      const jet = (i - ribbonGrains) % 111;
      const along = THREE.MathUtils.clamp((jet + 0.5) / 111 + offset(0.0035), 0, 0.99);
      const fan = 0.11 * Math.sin(jet * 13.83);
      return {
        point: [Math.pow(Math.random(), 1.4), 1, Math.random()],
        origin: [offset(0.093), offset(0.10), fan + offset(0.13)],
        size: glint ? 7.5 + Math.random() * 7 : needle ? 6.8 + Math.pow(Math.random(), 1.25) * 16.4
          : 1.15 + Math.random() * 3.1,
        style: glint ? 3 : needle ? 5 : 0,
        sequence: along
      };
    }

    const crossSection = Math.sqrt(Math.random());
    const azimuth = Math.random() * TAU;
    const halo = i % 53 === 0;
    const dense = i % 5 < 2 && !halo;
    const bright = 0.26 + 0.74 * Math.random();
    return {
      point: [bright, 0, dense ? 1 : 0],
      origin: [Math.cos(azimuth) * crossSection * (dense ? 0.11 : 0.26),
        Math.sin(azimuth) * crossSection * (dense ? 0.084 : 0.19), offset(0.14)],
      size: halo ? 9 + Math.random() * 6 : (dense ? 1.7 : 1.15) + Math.pow(Math.random(), 1.7) * 4.15,
      style: halo ? 2 : i % 47 === 0 ? 3 : 0,
      sequence: Math.pow(Math.random(), 1.25)
    };
  });

  // Sample the shell and interior of an implicit 3D heart.
  const heartScale = [0.38, 0.34, 0.45];
  function heartSurface(x, y, z) {
    const level = x * x + y * y + 2.25 * z * z - 1;
    return level ** 3 - (x * x + 0.1125 * z * z) * y ** 3;
  }

  const heart = nonHeartTemplate ? null : addLayer(4, count(2480, 1750), i => {
    const angle = Math.random() * TAU;
    const up = offset(2);
    const ring = Math.sqrt(1 - up * up);
    const rayX = Math.cos(angle) * ring;
    const rayZ = Math.sin(angle) * ring;
    let low = 0;
    let high = 1.8;
    for (let step = 0; step < 13; step++) {
      const mid = (low + high) / 2;
      if (heartSurface(rayX * mid, up * mid, rayZ * mid) > 0) high = mid;
      else low = mid;
    }
    const x = rayX * low;
    const y = up * low;
    const z = rayZ * low;
    const levelSquared = (x * x + y * y + 2.25 * z * z - 1) ** 2;
    const normal = new THREE.Vector3(
      (6 * x * levelSquared - 2 * x * y ** 3) / heartScale[0],
      (6 * y * levelSquared - 3 * y * y * (x * x + 0.1125 * z * z)) / heartScale[1],
      (13.5 * z * levelSquared - 0.225 * z * y ** 3) / heartScale[2]
    ).normalize();
    const shell = i % 5 < 3;
    const spread = shell ? 0.96 + Math.random() * 0.04 : Math.cbrt(Math.random());
    const sx = x * spread;
    const sy = y * spread;
    const notch = 0.077 * Math.exp(-21 * sx * sx) * THREE.MathUtils.smoothstep(sy, 0.46, 1.04);
    return {
      point: [sx * heartScale[0], HEART_Y + sy * heartScale[1] - notch, z * heartScale[2] * spread],
      origin: [normal.x, normal.y, normal.z],
      size: 1.45 + Math.pow(Math.random(), 1.7) * (shell ? 3.12 : 2.36),
      style: i % 51 === 0 ? 3 : 0,
      sequence: shell ? 0.94 : spread * 0.60
    };
  });

  const tipColors = [0xf478b2, 0xffbadb, 0xffe2ef, 0xfff5fa].map(hex => new THREE.Color(hex));
  const tipLight = null; // Remove the decorative glowing orb at the tree apex.
    point: [0, TIP_LIGHT_Y, 0],
    color: tipColors[i],
    size: [95, 52, 23, 11][i],
    style: 6,
    sequence: [0.27, 0.74, 1.25, 1.46][i]
  }));

  const floor = fireworks ? null : addLayer(5, count(9100, 4920), i => {
    const spiral = i % 6 < 4;
    const arm = i % 3;
    if (silver) {
      const ring = i % 7;
      const radius = ring < 4 ? 0.72 + ring * 0.58 + offset(0.15) : 3.05 * Math.sqrt(Math.random());
      const angle = Math.random() * TAU;
      return {
        point: [Math.cos(angle) * radius, 0.026 + Math.random() * 0.031, Math.sin(angle) * radius],
        origin: [ring < 4 ? 1 : 0, 0, 0],
        size: 0.85 + Math.pow(Math.random(), 1.8) * 3.65
      };
    }
    const distance = 0.22 + Math.pow(Math.random(), 1.24) * (mobileQuality ? 2.44 : 2.75);
    const angle = spiral ? arm * TAU / 3 + distance * 1.77 + offset(0.32 + distance * 0.13) : Math.random() * TAU;
    const haze = distance < 1.55 && i % 53 === 0;
    return {
      point: [Math.cos(angle) * distance, 0.028 + Math.pow(Math.random(), 2) * 0.16, Math.sin(angle) * distance],
      origin: [spiral ? 1 : 0, 0, 0],
      size: haze ? 22 + Math.random() * 15 : 1.15 + Math.pow(Math.random(), 1.7) * 4.1,
      style: haze ? 2 : i % 97 === 0 ? 3 : 0
    };
  });

  const storm = nonHeartTemplate ? null : addLayer(6, count(19200, 10100), i => {
    const outer = Math.random() < 0.49;
    const radius = outer ? 1.32 + Math.pow(Math.random(), 0.76) * 1.53 : Math.pow(Math.random(), 0.70) * 2.28;
    const arm = i % 4;
    const angle = arm * TAU / 4 + radius * 1.71 + offset(0.26 + radius * 0.17);
    const height = Math.pow(Math.random(), 1.65) * (0.30 + 0.12 * Math.cos(angle * 3 + radius * 1.8));
    const haze = i % 51 === 0;
    const glint = !haze && i % 63 === 0;
    return {
      point: [Math.cos(angle) * radius, height, Math.sin(angle) * radius],
      size: haze ? 17 + Math.random() * 14 : glint ? 5.5 + Math.random() * 8 : 1.25 + Math.random() * 2.9,
      style: haze ? 2 : glint ? 3 : i % 5 === 0 ? 1 : 0
    };
  });
  const rippleGrains = count(3300, 2080);
  const impact = nonHeartTemplate ? null : addLayer(7, rippleGrains + count(620, 410), i => {
    if (i < 3) {
      return { point: [0, 2, 0], size: [72, 30, 21][i], style: [2, 3, 0][i], sequence: 0 };
    }
    const angle = Math.random() * TAU;
    const x = Math.cos(angle);
    const z = Math.sin(angle);
    if (i >= rippleGrains) {
      return {
        point: [x, 1, z],
        origin: [0.15 + Math.random() * 0.94, 0.14 + Math.pow(Math.random(), 2) * 0.67,
          0.28 + Math.random() * 0.34],
        size: 1.35 + Math.pow(Math.random(), 1.9) * 4.8,
        style: i % 29 === 0 ? 3 : 0,
        sequence: Math.random() * 0.085
      };
    }
    const ring = i % 3;
    return {
      point: [x, 0, z],
      origin: [offset(0.17), 0.021 + Math.random() * 0.08, Math.random() * (1 - ring * 0.16)],
      size: 1.26 + Math.pow(Math.random(), 1.6) * (3.3 - ring * 0.42),
      sequence: ring * 0.121 + Math.random() * 0.023
    };
  });
  const guideCount = count(6100, 3500);
  const guide = nonHeartTemplate ? null : addLayer(8, guideCount, i => {
    const h = (i + Math.random()) / guideCount;
    const theta = h * TAU * 20 + offset(0.13);
    const tier = h * BRANCH_TIERS % 1;
    const radius = 0.12 + 2.17 * Math.pow(1 - h, 0.95)
      + Math.exp(-tier * 4.4) * (0.24 - h * 0.10) + offset(0.11);
    return {
      point: [Math.cos(theta) * radius,
        THREE.MathUtils.lerp(TREE_BOTTOM, TREE_TOP, h) + offset(0.042), Math.sin(theta) * radius],
      size: 1.25 + Math.pow(Math.random(), 1.4) * 2.55
    };
  });
  if (heart) heart.renderOrder = 10;
  if (tipLight) tipLight.renderOrder = 11;

  const silverChase = silver && addLayer(10, silver.helix.turns * 3, i => {
    const turn = Math.floor(i / 3);
    const stack = i % 3;
    const stagger = [0.34, 0.50, 0.27, 0.44, 0.31, 0.47];
    return {
      point: [[0.58, 0.82, 1.25][stack], 0, 0],
      size: [31, 15, 7.4][stack],
      style: stack === 0 ? 2 : 0,
      sequence: (turn + stagger[turn]) / silver.helix.turns
    };
  });
  const silverRipples = silver && addLayer(11, count(3300, 2000), i => {
    const contact = silver.contacts[i % silver.contacts.length];
    const angle = Math.random() * TAU;
    const ring = Math.floor(i / silver.contacts.length) % 3;
    return {
      point: [Math.cos(angle), offset(0.055 + 0.013 * ring), Math.sin(angle)],
      origin: [contact.x, contact.z, contact.time],
      size: 1.17 + Math.pow(Math.random(), 2) * 3.35,
      style: i % 127 === 0 ? 3 : 0,
      sequence: ring * 0.105 + Math.random() * 0.022
    };
  });
  const silverTrunk = silver && addLayer(12, count(4700, 2850), () => {
    const height = Math.random();
    const angle = Math.random() * TAU;
    const fiber = 0.5 + 0.5 * Math.sin(angle * 17 + height * 4);
    const shell = 0.118 + 0.070 * (1 - height) + fiber * 0.015;
    const surface = Math.pow(Math.random(), 0.27);
    const radius = shell * surface;
    return {
      point: [Math.cos(angle) * radius, 0.026 + height * (TREE_BOTTOM + 0.37), Math.sin(angle) * radius],
      origin: [fiber, 0, 0],
      size: 1.17 + 3.1 * Math.pow(Math.random(), 2.2),
      sequence: surface
    };
  });
  if (silverTrunk) silverTrunk.name = 'silver-trunk';
  if (silverChase) silverChase.name = 'silver-ribbon-beads';

  function makeTrailGeometry(segments) {
    const geometry = new THREE.BufferGeometry();
    const vertices = [];
    const indices = [];
    for (let i = 0; i <= segments; i++) {
      vertices.push(i / segments, -1, 0, i / segments, 1, 0);
      if (i === segments) continue;
      const v = i * 2;
      indices.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
    }
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    return geometry;
  }

  // The comet core is a mesh, independent of the sparks it sheds.
  function addCometCore() {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        time: clock, elapsed: intro, motion, sceneYaw, screenSize, themeTint
      },
      vertexShader: `
        uniform vec2 screenSize;
        varying float opacity, across, facing;
        ${animationGLSL}

        void main() {
          float u = position.x;
          float tailLength = mix(1.75, 0.86, smoothstep(${APEX}, ${IMPACT}, elapsed));
          float sampleTime = mix(max(${START}, elapsed - tailLength), elapsed, u);
          float t = meteorProgress(sampleTime);
          vec3 point = meteorPath(t);
          vec4 center = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
          vec4 before = projectionMatrix * modelViewMatrix * vec4(meteorPath(max(0.0, t - 0.002)), 1.0);
          vec4 after = projectionMatrix * modelViewMatrix * vec4(meteorPath(min(1.0, t + 0.002)), 1.0);
          vec2 tangent = normalize((after.xy / after.w - before.xy / before.w) * screenSize + vec2(0.00001));
          vec2 normal = vec2(-tangent.y, tangent.x);
          facing = smoothstep(-0.50, 0.45, point.z);
          float width = mix(2.1, 5.0, u);
          center.xy += position.y * (2.0 * width) * normal * center.w / screenSize;
          gl_Position = center;
          across = position.y;
          opacity = meteorFade() * smoothstep(0.0, 0.12, u) * mix(0.10, 1.0, pow(u, 1.7))
            * (1.0 - smoothstep(${IMPACT}, ${IMPACT + 0.11}, sampleTime));
        }
      `,
      fragmentShader: `
        varying float opacity, across, facing;
        ${themeGLSL}

        void main() {
          float x = abs(across);
          float core = exp(-48.0 * x * x);
          float shoulder = exp(-5.8 * x * x);
          vec3 hot = vec3(1.68, 0.99, 1.41);
          vec3 glow = vec3(0.71, 0.09, 0.36);
          vec3 light = hot * core * 0.91 + glow * shoulder * mix(0.19, 0.43, facing);
          gl_FragColor = vec4(applyTheme(light), opacity * (1.0 - smoothstep(0.72, 1.0, x)));
        }
      `,
      transparent: true, side: THREE.DoubleSide, forceSinglePass: true,
      blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false
    });
    const strip = new THREE.Mesh(makeTrailGeometry(240), material);
    strip.frustumCulled = false;
    scene.add(strip);
    return strip;
  }

  const cometCore = nonHeartTemplate ? null : addCometCore();

  function addSilverRibbonCore() {
    const material = new THREE.ShaderMaterial({
      uniforms: { time: clock, elapsed: intro, motion, sceneYaw, pixelScale, screenSize },
      vertexShader: `
        uniform vec2 screenSize;
        uniform float pixelScale;
        varying float across, along, face, reveal;
        ${animationGLSL}

        vec4 projected(float h) {
          return projectionMatrix * modelViewMatrix * vec4(ribbonPath(h), 1.0);
        }

        void main() {
          along = position.x;
          across = position.y;
          vec4 center = projected(along);
          vec4 before = projected(max(0.0, along - 0.002));
          vec4 after = projected(min(1.0, along + 0.002));
          vec2 tangent = normalize((after.xy / after.w - before.xy / before.w) * screenSize + vec2(0.00001));
          vec2 normal = vec2(-tangent.y, tangent.x);
          float width = mix(3.7, 2.45, along) * pixelScale;
          center.xy += across * normal * 2.0 * width * center.w / screenSize;
          gl_Position = center;
          vec3 world = ribbonPath(along);
          face = smoothstep(-0.62, 0.56, world.z / (length(world.xz) + 0.001));
          float front = ribbonProgress();
          reveal = smoothstep(along, along + 0.017, front)
            * smoothstep(0.0, 0.016, along) * (1.0 - smoothstep(0.978, 1.0, along));
        }
      `,
      fragmentShader: `
        uniform float time, motion;
        varying float across, along, face, reveal;
        ${silverColorGLSL}
        void main() {
          float x = abs(across);
          float core = exp(-42.0 * x * x);
          float veil = exp(-6.1 * x * x) * (1.0 - smoothstep(0.65, 1.0, x));
          float glint = 0.78 + 0.22 * sin(along * 194.0 + 1.7 * time * motion)
            * sin(along * 873.0 - 0.8 * time * motion);
          float strength = reveal * mix(0.22, 0.70, face) * glint;
          gl_FragColor = vec4(silverColor(vec3(0.80, 1.04, 1.39), along), (core * 0.86 + veil * 0.15) * strength);
        }
      `,
      transparent: true, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending,
      depthTest: true, depthWrite: false
    });
    const strip = new THREE.Mesh(makeTrailGeometry(1000), material);
    strip.frustumCulled = false;
    scene.add(strip);
    return strip;
  }

  const silverRibbonCore = silver && addSilverRibbonCore();

  // Render in linear color. Blur bright areas separately so the original grain stays sharp.
  const targetType = renderer.extensions.has('EXT_color_buffer_float')
    ? THREE.HalfFloatType : THREE.UnsignedByteType;
  const makeTarget = () => new THREE.WebGLRenderTarget(1, 1, {
    type: targetType, depthBuffer: false, stencilBuffer: false
  });
  const lightTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: targetType, depthBuffer: true, stencilBuffer: false
  });
  const reflectedTarget = silver ? null : new THREE.WebGLRenderTarget(1, 1, {
    type: targetType, depthBuffer: true, stencilBuffer: false
  });
  const reflectedCamera = reflectedTarget && new THREE.PerspectiveCamera();
  const mirrorFloor = new THREE.Matrix4().makeScale(1, -1, 1);
  const mirrorViewX = new THREE.Matrix4().makeScale(-1, 1, 1);
  const reflectedTexel = { value: new THREE.Vector2(1, 1) };
  if (reflectedCamera) {
    reflectedCamera.matrixWorldAutoUpdate = false;
    reflectedCamera.layers.enable(1);
  }
  const bloomX = makeTarget();
  const bloomY = makeTarget();
  const screenScene = new THREE.Scene();
  const screenCamera = new THREE.Camera();
  const screenQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  screenQuad.frustumCulled = false;
  screenScene.add(screenQuad);

  function screenMaterial(uniforms, fragmentShader) {
    return new THREE.ShaderMaterial({
      uniforms, fragmentShader, depthTest: false, depthWrite: false,
      vertexShader: `
        varying vec2 texCoord;
        void main() {
          texCoord = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `
    });
  }

  const blurInput = { value: null };
  const blurStep = { value: new THREE.Vector2() };
  const blurThreshold = { value: false };
  const downsample = { value: new THREE.Vector2() };
  const blur = screenMaterial({
    inputMap: blurInput, stride: blurStep, threshold: blurThreshold, downsample
  }, `
    uniform sampler2D inputMap;
    uniform vec2 stride;
    uniform bool threshold;
    uniform vec2 downsample;
    varying vec2 texCoord;

    vec3 brightTexel(vec2 uv) {
      vec3 c = texture2D(inputMap, uv).rgb;
      return c * smoothstep(0.13, 0.73, max(c.r, max(c.g, c.b)));
    }

    vec3 bright(vec2 uv) {
      if (!threshold) return texture2D(inputMap, uv).rgb;
      // Average the source footprint before blurring a smaller texture.
      vec2 skew = vec2(downsample.x, -downsample.y);
      return 0.25 * (brightTexel(uv + downsample) + brightTexel(uv - downsample)
        + brightTexel(uv + skew) + brightTexel(uv - skew));
    }

    void main() {
      vec3 value = bright(texCoord) * 0.227027;
      value += (bright(texCoord + stride * 1.384615) + bright(texCoord - stride * 1.384615)) * 0.316216;
      value += (bright(texCoord + stride * 3.230769) + bright(texCoord - stride * 3.230769)) * 0.070270;
      gl_FragColor = vec4(value, 1.0);
    }
  `);

  const auroraTexture = new THREE.CanvasTexture(noelInput.aurora);
  auroraTexture.minFilter = THREE.LinearFilter;
  auroraTexture.generateMipmaps = false;
  const compactFrame = { value: 0 };
  const composite = screenMaterial({
    sharp: { value: lightTarget.texture }, bloom: { value: bloomY.texture },
    aurora: { value: auroraTexture }, viewToWorld: { value: camera.matrixWorld },
    inverseProjection: { value: camera.projectionMatrixInverse }, cameraPoint: { value: camera.position },
    reflectedLights: { value: reflectedTarget?.texture ?? null }, reflectedTexel,
    time: clock, elapsed: intro, compactFrame
  }, `
    uniform sampler2D sharp, bloom, aurora, reflectedLights;
    uniform mat4 viewToWorld, inverseProjection;
    uniform vec3 cameraPoint;
    uniform vec2 reflectedTexel;
    uniform float time, elapsed, compactFrame;
    varying vec2 texCoord;
    const bool silverScene = ${Boolean(silver)};
    const bool fireworksScene = ${Boolean(fireworks)};
    const vec3 silverHorizon = vec3(0.066, 0.106, 0.169);
    ${silverColorGLSL}

    float hash(vec2 p) {
      vec3 v = fract(vec3(p.xyx) * 0.1031);
      v += dot(v, v.yzx + 33.33);
      return fract((v.x + v.y) * v.z);
    }

    float snow(vec2 p) {
      vec2 cell = floor(p);
      vec2 f = fract(p);
      vec2 t = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(cell), hash(cell + vec2(1.0, 0.0)), t.x),
        mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), t.x), t.y);
    }

    vec4 auroraCurtain(vec3 ray) {
      float longitude = atan(ray.x, -ray.z);
      float elevation = asin(clamp(ray.y, 0.0, 1.0));
      vec2 uv = vec2(0.5 + longitude / 1.57, (elevation - 0.018) / 0.28);
      vec4 curtain = texture2D(aurora, clamp(uv, 0.0, 1.0));
      float sky = smoothstep(0.018, 0.056, ray.y) * (1.0 - smoothstep(0.25, 0.34, elevation));
      float ends = smoothstep(0.0, 0.09, uv.x) * (1.0 - smoothstep(0.91, 1.0, uv.x));
      if (silverScene) {
        float crown = smoothstep(0.23, 0.68, uv.y + 0.11 * sin(uv.x * 10.0));
        curtain.rgb = mix(curtain.rgb, vec3(0.41, 0.20, 0.72), 0.73 * crown);
      }
      float alpha = min(0.86, curtain.a * sky * ends
        * (silverScene ? 1.55 : fireworksScene ? 1.36 : 1.0));
      return vec4(curtain.rgb * alpha, alpha);
    }

    vec3 fireworkAir(vec3 ray) {
      float horizon = exp(-8.5 * abs(ray.y + 0.034));
      float center = exp(-5.2 * pow(texCoord.x - 0.50, 2.0));
      float flash = exp(-pow((elapsed - ${(fireworks?.finaleTime ?? 0).toFixed(2)} - 0.28) * 1.48, 2.0));
      float noise = snow(vec2(texCoord.x * 7.5 + time * 0.055, texCoord.y * 5.0));
      vec3 air = vec3(0.016, 0.020, 0.030) + vec3(0.026, 0.020, 0.015) * center * horizon;
      return air + vec3(0.089, 0.045, 0.015) * flash * center * (0.22 + 0.78 * horizon) * (0.4 + 0.6 * noise);
    }

    vec3 groundMirror(vec3 ray, vec2 ground, float air, float grain) {
      float ripple = sin(ground.y * 8.1 + ground.x * 1.42 + time * 0.92);
      float crossRipple = sin(ground.y * 18.1 - ground.x * 2.4 - time * 0.73);
      vec2 uv = vec2(1.0 - texCoord.x, texCoord.y)
        + vec2(ripple * 0.0026 + crossRipple * 0.0014, crossRipple * 0.0011) * air;
      vec2 spread = reflectedTexel * mix(vec2(0.75, 1.25), vec2(2.55, 1.90), grain);
      vec3 image = texture2D(reflectedLights, uv).rgb * 0.40;
      image += (texture2D(reflectedLights, uv + vec2(spread.x, 0.0)).rgb
        + texture2D(reflectedLights, uv - vec2(spread.x, 0.0)).rgb) * 0.17;
      image += (texture2D(reflectedLights, uv + vec2(0.0, spread.y)).rgb
        + texture2D(reflectedLights, uv - vec2(0.0, spread.y)).rgb) * 0.13;
      vec3 reflectedSky = normalize(vec3(ray.x + ripple * 0.018, -ray.y, ray.z));
      vec3 coloredSky = auroraCurtain(reflectedSky).rgb * vec3(0.55, 0.79, 0.91);
      vec3 lights = sqrt(max(vec3(0.0), 1.0 - exp(-image * 0.57)));
      float nearHorizon = smoothstep(0.002, 0.040, -ray.y);
      return (lights * (0.48 + air * 0.34) + coloredSky * (0.57 + grain * 0.28)) * nearHorizon;
    }

    vec4 landscape(vec3 ray) {
      // The camera ray meets either the distant sky or the entire y=0 snowfield.
      if (ray.y >= 0.0) {
        vec4 curtain = auroraCurtain(ray);
        if (silverScene) {
          float distance = exp(-14.0 * ray.y);
          float haze = 0.73 * distance;
          vec3 night = mix(vec3(0.035, 0.048, 0.089), silverHorizon, distance);
          return curtain + vec4(night * haze, haze) * (1.0 - curtain.a);
        }
        if (fireworksScene) return curtain + vec4(fireworkAir(ray), 0.70) * (1.0 - curtain.a);
        return curtain;
      }

      float travel = min(145.0, cameraPoint.y / max(-ray.y, 0.001));
      vec2 ground = cameraPoint.xz + ray.xz * travel - vec2(0.0, ${IMPACT_Z});
      float air = exp(-travel * 0.032);
      float horizon = smoothstep(0.0, 0.090, -ray.y);
      float detail = 0.34 * snow(ground * 0.89) + 0.27 * snow(ground * 3.9)
        + 0.16 * snow(ground * 21.0);
      float localLight = exp(-0.23 * dot(ground, ground));
      float contact = smoothstep(0.15, 0.66, length(ground * vec2(0.94, 1.19)));
      float settled = smoothstep(${STORM_START}, ${GATHER_END}, elapsed);
      if (silverScene) {
        float waterFade = smoothstep(0.0, 0.11, texCoord.y) * smoothstep(0.0, 0.029, -ray.y);
        float reflectionU = 0.5 + atan(ray.x, -ray.z) / 1.57;
        vec2 uv = vec2(reflectionU + 0.014 * (detail - 0.5), (-ray.y - 0.025) / 0.26);
        vec4 curtain = texture2D(aurora, clamp(uv, 0.0, 1.0));
        vec3 reflected = curtain.rgb * curtain.a * (0.43 + 0.60 * detail) * waterFade;
        float nearTree = smoothstep(${silverTime('launch')}, ${silverTime('summit')}, elapsed);
        vec3 water = mix(vec3(0.043, 0.072, 0.116), vec3(0.087, 0.146, 0.22), air);
        water *= 0.73 + detail * 0.56;
        water += silverColor(vec3(0.067, 0.12, 0.18), 0.0) * localLight * (0.25 + 0.75 * nearTree);
        float alpha = (0.53 + 0.32 * air) * mix(0.72, 1.0, horizon);
        vec4 wetGround = vec4((water + reflected) * alpha, alpha);
        return mix(vec4(silverHorizon * 0.73, 0.73), wetGround, smoothstep(0.0, 0.031, -ray.y));
      }
      vec3 mirror = groundMirror(ray, ground, air, detail);
      if (fireworksScene) {
        vec3 frost = mix(vec3(0.033, 0.049, 0.072), vec3(0.093, 0.119, 0.151), air);
        frost *= 0.65 + detail * 0.71;
        float field = smoothstep(0.0, 0.094, -ray.y);
        return vec4(fireworkAir(ray) + frost * field + mirror * (0.73 + 0.34 * detail), 0.70 + 0.24 * field);
      }
      vec3 frost = mix(vec3(0.095, 0.107, 0.15), vec3(0.217, 0.231, 0.292), air);
      float treeShadow = 1.0 - 0.21 * settled * exp(-0.39 * dot(ground, ground));
      frost *= mix(1.0, 0.77 + 0.82 * detail, air) * treeShadow;
      vec3 reflected = vec3(0.20, 0.074, 0.133) * localLight * (0.21 + 0.79 * settled);
      vec3 terrain = (frost + reflected) * mix(0.53, 1.0, contact);
      float bottom = mix(1.0, smoothstep(0.0, 0.11, texCoord.y), compactFrame);
      float alpha = (0.27 + 0.49 * air) * horizon * bottom;
      return vec4(terrain * alpha + mirror * (0.57 + detail * 0.22) * bottom, alpha);
    }

    void main() {
      vec4 viewRay = inverseProjection * vec4(texCoord * 2.0 - 1.0, 1.0, 1.0);
      vec3 ray = normalize(mat3(viewToWorld) * viewRay.xyz);
      vec4 background = landscape(ray);
      vec4 scene = texture2D(sharp, texCoord);
      vec3 glow = texture2D(bloom, texCoord).rgb;
      vec3 bloomTint = fireworksScene ? vec3(0.61, 0.48, 0.33) :
        silverScene ? vec3(0.39, 0.45, 0.51) : vec3(0.52, 0.40, 0.49);
      vec3 exposed = scene.rgb * 0.84 + glow * bloomTint;
      gl_FragColor = vec4(1.0 - exp(-exposed), 1.0);
      #include <colorspace_fragment>
      float coverage = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b));
      float foreground = max(coverage, clamp(scene.a, 0.0, 1.0));
      gl_FragColor = vec4(gl_FragColor.rgb + (1.0 - foreground) * background.rgb,
        foreground + (1.0 - foreground) * background.a);
    }
  `);

  function renderGroundMirror() {
    if (!reflectedTarget) return;
    // Mirror the view about y=0 and flip its horizontal axis to keep face winding.
    reflectedCamera.matrixWorld.multiplyMatrices(mirrorFloor, camera.matrixWorld).multiply(mirrorViewX);
    reflectedCamera.matrixWorldInverse.copy(reflectedCamera.matrixWorld).invert();
    reflectedCamera.projectionMatrix.copy(camera.projectionMatrix);
    reflectedCamera.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    const brushStrength = brushActive.value;
    const pointSize = pointScale.value;
    brushActive.value = 0;
    pointScale.value = pointSize * 0.63;
    renderer.setRenderTarget(reflectedTarget);
    renderer.render(scene, reflectedCamera);
    pointScale.value = pointSize;
    brushActive.value = brushStrength;
  }

  function renderLights() {
    renderGroundMirror();
    renderer.setRenderTarget(lightTarget);
    renderer.render(scene, camera);
    if (gift.visible) {
      // Keep the gift readable in front of the galaxy and lower tree sprays.
      renderer.autoClear = false;
      camera.layers.set(1);
      renderer.clearDepth();
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.autoClear = true;
    }

    screenQuad.material = blur;
    blurInput.value = lightTarget.texture;
    blurStep.value.set(1.02 * particleZoom.value / bloomX.width, 0);
    blurThreshold.value = true;
    renderer.setRenderTarget(bloomX);
    renderer.render(screenScene, screenCamera);

    blurInput.value = bloomX.texture;
    blurStep.value.set(0, 1.02 * particleZoom.value / bloomY.height);
    blurThreshold.value = false;
    renderer.setRenderTarget(bloomY);
    renderer.render(screenScene, screenCamera);

    renderer.setRenderTarget(null);
    screenQuad.material = composite;
    renderer.render(screenScene, screenCamera);
  }

  const gift = new THREE.Group();
  const lid = new THREE.Group();
  scene.add(gift);
  gift.add(lid);
  gift.position.set(0, 0.025, IMPACT_Z);
  gift.rotation.y = -0.29;
  lid.position.set(0, 0.65, -0.40);

  const wrapping = new THREE.MeshStandardMaterial({
    color: 0xcb528c, roughness: 0.66, metalness: 0.10,
    emissive: 0x5a1238, emissiveIntensity: 0.28
  });
  const initialWrapping = wrapping.color.clone();
  const restingWrapping = new THREE.Color(0xd8c3cd);
  const lining = new THREE.MeshStandardMaterial({
    color: 0x66143f, roughness: 0.77, emissive: 0x360820, emissiveIntensity: 0.19
  });
  const satin = new THREE.MeshStandardMaterial({
    color: 0xffc3e7, roughness: 0.40, metalness: 0.18,
    emissive: 0xf36fac, emissiveIntensity: 0.27
  });

  const initialSatin = satin.color.clone();
  const restingSatin = new THREE.Color(0xe582a9);

  function giftBox(parent, material, width, height, depth, x, y, z) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
  }

  giftBox(gift, wrapping, 0.80, 0.09, 0.80, 0, 0.045, 0);
  giftBox(gift, wrapping, 0.80, 0.58, 0.062, 0, 0.34, 0.369);
  giftBox(gift, wrapping, 0.80, 0.58, 0.062, 0, 0.34, -0.369);
  for (const side of [-1, 1]) {
    giftBox(gift, wrapping, 0.062, 0.58, 0.68, side * 0.369, 0.34, 0);
    giftBox(gift, satin, 0.108, 0.60, 0.012, 0, 0.32, side * 0.403);
    giftBox(gift, satin, 0.012, 0.60, 0.108, side * 0.403, 0.32, 0);
  }
  giftBox(gift, lining, 0.68, 0.024, 0.68, 0, 0.10, 0);
  giftBox(lid, wrapping, 0.87, 0.106, 0.88, 0, 0, 0.40);
  giftBox(lid, satin, 0.115, 0.014, 0.893, 0, 0.055, 0.40);
  giftBox(lid, satin, 0.882, 0.014, 0.115, 0, 0.056, 0.40);
  giftBox(lid, satin, 0.11, 0.043, 0.10, 0, 0.091, 0.40);

  const bowGeometry = new THREE.TorusGeometry(0.105, 0.021, 8, 32);
  for (const side of [-1, 1]) {
    const loop = new THREE.Mesh(bowGeometry, satin);
    loop.position.set(side * 0.107, 0.129, 0.40);
    loop.scale.set(1.18, 0.62, 1);
    loop.rotation.set(-0.30, side * 0.29, side * 0.43);
    lid.add(loop);
  }

  scene.add(new THREE.HemisphereLight(silver ? 0xd6ecff : 0xffd9ee, silver ? 0x384969 : 0x613550, 1.8));
  const giftKey = new THREE.DirectionalLight(silver ? 0xf2f6ff : 0xffe5f3, 2.1);
  giftKey.position.set(-2, 4, 2);
  scene.add(giftKey);
  const giftGlow = new THREE.PointLight(0xff9acb, 0, 2.3, 2);
  giftGlow.position.set(0, 0.48, IMPACT_Z);
  scene.add(giftGlow);
  gift.traverse(object => object.layers.set(1));
  // Gift-box surfaces break into warm, independent light particles after the lid opens.
  for (const material of [wrapping, lining, satin]) {
    material.transparent = true;
    material.depthWrite = false;
  }
  const giftBurstCount = realisticTheme ? count(1100, 620) : count(760, 420);
  const giftBurstGeometry = new THREE.BufferGeometry();
  const giftBurstPositions = new Float32Array(giftBurstCount * 3);
  const giftBurstColors = new Float32Array(giftBurstCount * 3);
  const giftBurstOrigins = [];
  const giftBurstVelocities = [];
  const giftBurstPalette = (realisticTheme
    ? [0x2b7545, 0x55a86a, 0xffd06f, 0xb51f32, 0xfff0d0]
    : [0xffd6e8, 0xfff1f6, 0xf6c66f, 0xffffff, 0xe58ab5]).map(color => new THREE.Color(color));
  for (let i = 0; i < giftBurstCount; i++) {
    const face = Math.floor(Math.random() * 6);
    const x = offset(0.82), y = 0.06 + Math.random() * 0.62, z = offset(0.82);
    const point = face === 0 ? [x, 0.68, z] : face === 1 ? [x, 0.03, z]
      : face === 2 ? [0.41, y, z] : face === 3 ? [-0.41, y, z]
      : face === 4 ? [x, y, 0.41] : [x, y, -0.41];
    giftBurstOrigins.push(new THREE.Vector3(...point));
    const direction = new THREE.Vector3(point[0] + offset(0.35), 0.45 + Math.random(), point[2] + offset(0.35)).normalize();
    giftBurstVelocities.push(direction.multiplyScalar(0.55 + Math.random() * 1.65));
    const color = giftBurstPalette[Math.floor(Math.random() * giftBurstPalette.length)];
    giftBurstColors.set([color.r, color.g, color.b], i * 3);
  }
  giftBurstGeometry.setAttribute('position', new THREE.BufferAttribute(giftBurstPositions, 3));
  giftBurstGeometry.setAttribute('color', new THREE.BufferAttribute(giftBurstColors, 3));
  const giftBurstMaterial = new THREE.PointsMaterial({
    size: 0.052, vertexColors: true, transparent: true, opacity: 0,
    blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true
  });
  const giftBurst = new THREE.Points(giftBurstGeometry, giftBurstMaterial);
  giftBurst.frustumCulled = false;
  giftBurst.layers.set(1);
  giftBurst.visible = false;
  scene.add(giftBurst);
  let giftBurstStarted = false;
  let giftBurstWorldOrigins = [];
  let giftBurstWorldVelocities = [];
  scene.traverse(object => {
    if (object.isLight) object.layers.enable(1);
  });
  const silverOrnaments = silver && silver.create(scene, camera, TREE_BOTTOM, TREE_TOP);
  const silverHeartIntro = silverHeart ? noelSilver.create(scene, camera, TREE_BOTTOM, TREE_TOP, true) : null;
  const starlightShow = starlight && createStarlightShow(scene, camera, mobileQuality);
  const heartPhotoSlots = [0.190, 0.242, 0.438, 0.481, 0.658, 0.721];
  const heartPhotos = fireworks ? [] : noelPhotoFrames.photos.map((photo, index) => ({
    holder: noelPhotoFrames.hang(photo, scene), photo, height: heartPhotoSlots[index]
  }));

  // Open the original uploaded photo when its hanging print is tapped.
  const photoViewer = document.getElementById('tree-photo-viewer');
  const photoViewerImage = document.getElementById('tree-photo-viewer-image');
  const photoViewerClose = document.getElementById('tree-photo-viewer-close');
  const photoRaycaster = new THREE.Raycaster();
  const photoPointerStart = new THREE.Vector2();
  let photoPointerMoved = false;
  let photoPointerActive = false;

  function closeTreePhotoViewer() {
    if (!photoViewer) return;
    photoViewer.hidden = true;
    photoViewerImage.removeAttribute('src');
  }

  function openTreePhotoViewer(photo) {
    if (!photoViewer || !photoViewerImage || !photo?.src) return;
    photoViewerImage.src = photo.src;
    photoViewer.hidden = false;
  }

  photoViewerClose?.addEventListener('click', closeTreePhotoViewer);
  photoViewer?.addEventListener('click', event => {
    if (event.target === photoViewer) closeTreePhotoViewer();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeTreePhotoViewer();
  });

  canvas.addEventListener('pointerdown', event => {
    photoPointerStart.set(event.clientX, event.clientY);
    photoPointerMoved = false;
    photoPointerActive = true;
  }, { passive: true });
  canvas.addEventListener('pointermove', event => {
    if (!photoPointerActive) return;
    if (Math.hypot(event.clientX - photoPointerStart.x, event.clientY - photoPointerStart.y) > 9) {
      photoPointerMoved = true;
    }
  }, { passive: true });
  canvas.addEventListener('pointerup', () => { photoPointerActive = false; }, { passive: true });
  canvas.addEventListener('pointercancel', () => { photoPointerActive = false; }, { passive: true });
  canvas.addEventListener('click', event => {
    if (photoPointerMoved || !heartPhotos.length || photoViewer?.hidden === false) return;
    const rect = canvas.getBoundingClientRect();
    const pointerNdc = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    photoRaycaster.setFromCamera(pointerNdc, camera);
    const visibleFrames = heartPhotos.filter(({ holder }) => holder.visible).map(({ holder }) => holder);
    const hit = photoRaycaster.intersectObjects(visibleFrames, true)
      .find(({ object }) => object.name === 'photo-print');
    if (!hit) return;
    // The hit plane is nested inside the photo-frame group, which is nested in holder.
    // Resolve the outer hanging-photo holder instead of comparing against hit.object.parent.
    let holder = hit.object;
    while (holder && !heartPhotos.some(item => item.holder === holder)) holder = holder.parent;
    const frame = holder && heartPhotos.find(item => item.holder === holder);
    if (frame?.photo?.src) openTreePhotoViewer(frame.photo);
  });
  const fireworksShow = fireworks && fireworks.create(scene, camera, {
    clock, intro, motion, sceneYaw, screenSize, pixelScale, pointScale, particleZoom, brush, brushActive
  }, mobileQuality);
  if (nonHeartTemplate) gift.visible = false;

  function animateGift(elapsed) {
    const smooth = THREE.MathUtils.smoothstep;
    const open = smooth(elapsed, 0.62, START + 0.13);
    const glowFade = smooth(elapsed, START + 0.34, START + 1.21);
    const settle = smooth(elapsed, START + 0.88, IMPACT - 0.38);
    const entrance = smooth(elapsed, 0, 0.38);
    const dissolveStart = START + 0.22;
    const dissolveEnd = START + 1.52;
    const dissolve = smooth(elapsed, dissolveStart, dissolveEnd);
    gift.visible = entrance > 0.001 && dissolve < 0.985;
    gift.scale.setScalar(entrance * THREE.MathUtils.lerp(1, 0.53, settle));
    lid.rotation.x = -open * 1.82;
    gift.rotation.y = -0.29 - sceneYaw.value;
    wrapping.color.lerpColors(initialWrapping, restingWrapping, settle);
    satin.color.lerpColors(initialSatin, restingSatin, settle);
    wrapping.opacity = lining.opacity = satin.opacity = 1 - dissolve;
    giftGlow.intensity = 2.8 * open * (1 - glowFade) + 0.05 * settle;
    if (elapsed >= dissolveStart) {
      if (!giftBurstStarted) {
        gift.updateMatrixWorld(true);
        giftBurstWorldOrigins = giftBurstOrigins.map(point => point.clone().applyMatrix4(gift.matrixWorld));
        giftBurstWorldVelocities = giftBurstVelocities.map(velocity =>
          velocity.clone().applyQuaternion(gift.quaternion).multiplyScalar(gift.scale.x));
        giftBurstStarted = true;
      }
      const burstDuration = realisticTheme ? GATHER_END - dissolveStart : dissolveEnd - dissolveStart;
      const age = THREE.MathUtils.clamp((elapsed - dissolveStart) / burstDuration, 0, 1);
      const positions = giftBurstGeometry.attributes.position.array;
      for (let i = 0; i < giftBurstCount; i++) {
        const origin = giftBurstWorldOrigins[i];
        const velocity = giftBurstWorldVelocities[i];
        const j = i * 3;
        if (realisticTheme) {
          // Green, red and gold particles orbit the emerging tree, then rain down to the floor.
          const startRadius = Math.hypot(origin.x, origin.z);
          const startAngle = Math.atan2(origin.z, origin.x);
          const orbit = THREE.MathUtils.smoothstep(age, 0, 0.55);
          const angle = startAngle + orbit * TAU * 1.12 + (i % 19) * 0.018;
          const radius = startRadius + 1.68 * Math.sin(Math.PI * age);
          positions[j] = Math.cos(angle) * radius;
          positions[j + 1] = origin.y + 2.02 * Math.sin(Math.PI * age) - 0.22 * age;
          positions[j + 2] = Math.sin(angle) * radius;
        } else {
          const t = age * (0.92 + (i % 13) * 0.012);
          positions[j] = origin.x + velocity.x * t;
          positions[j + 1] = origin.y + velocity.y * t - 0.42 * t * t;
          positions[j + 2] = origin.z + velocity.z * t;
        }
      }
      giftBurstGeometry.attributes.position.needsUpdate = true;
      giftBurstMaterial.opacity = realisticTheme ? (1 - THREE.MathUtils.smoothstep(age, 0.72, 1)) * 0.94 : (1 - age) * 0.94;
      giftBurstMaterial.size = 0.025 + (1 - age) * 0.035;
      giftBurst.visible = age < 1;
    } else giftBurst.visible = false;
  }

  function animateHeartPhotos(elapsed, revealProgress = null) {
    const { lerp, smoothstep } = THREE.MathUtils;
    const ribbonFront = revealProgress ?? 1.055 * smoothstep(elapsed, COLORS_END, RIBBON_END);
    for (const { holder, height } of heartPhotos) {
      const appear = smoothstep(ribbonFront, height + 0.018, height + 0.105);
      holder.visible = appear > 0;
      if (!holder.visible) continue;
      const theta = RIBBON_PHASE - height * RIBBON_TURNS * TAU;
      const angle = theta + sceneYaw.value;
      const scallop = 0.035 * Math.sin(theta * 2 + height * 13);
      const radius = 0.14 + 2.13 * (1 - height) ** 0.97 + (0.14 + scallop) * (1 - height);
      const near = smoothstep(Math.sin(angle), -0.35, 0.62);
      const lift = 0.18 * Math.cos(angle) * near * (1 - height);
      holder.position.set(
        (radius + 0.10) * Math.cos(angle),
        lerp(TREE_BOTTOM, TREE_TOP - 0.11, height) + lift - 0.05,
        (radius + 0.10) * Math.sin(angle)
      );
      holder.rotation.set(0, Math.PI / 2 - angle,
        motion.value * Math.sin(clock.value * 2.4 + height * 27) * 0.072);
      holder.scale.setScalar(appear * lerp(1.19, 0.78, height));
    }
  }

  const frameCenter = -0.017;
  const framingBounds = [
    new THREE.Vector3(0, HEART_Y + 0.44, 0.34),
    new THREE.Vector3(0, 0.02, IMPACT_Z + 0.35)
  ];
  for (let i = 0; i < 12; i++) {
    const angle = i * TAU / 12;
    framingBounds.push(new THREE.Vector3(2.88 * Math.cos(angle), 0.09, IMPACT_Z + 2.88 * Math.sin(angle)));
  }
  const projectedBound = new THREE.Vector3();
  let orbitDistance = 13.1;
  let appliedPitch = 0;
  let appliedZoom = 1;
  function updateCamera() {
    appliedPitch = noelInput.pitch;
    appliedZoom = noelInput.zoom;
    const shot = fireworks?.cameraView(intro.value, motion.value);
    const angle = 0.105 + appliedPitch + (shot?.pitch ?? 0);
    camera.position.set(0, target.y + orbitDistance * Math.sin(angle), orbitDistance * Math.cos(angle));
    camera.lookAt(target);
    camera.updateMatrixWorld();
    camera.zoom = 1;
    camera.updateProjectionMatrix();

    let zoom = appliedZoom;
    let top = -Infinity;
    let bottom = Infinity;
    for (const bound of framingBounds) {
      const point = projectedBound.copy(bound).project(camera);
      top = Math.max(top, point.y);
      bottom = Math.min(bottom, point.y);
      if (Math.abs(point.x) > 0.001) zoom = Math.min(zoom, 0.985 / Math.abs(point.x));
    }
    zoom = Math.min(zoom, 1.88 / Math.max(top - bottom, 0.001));
    const artCenter = (top + bottom) * 0.5;
    if (shot) zoom *= THREE.MathUtils.lerp(1, shot.zoom, camera.aspect < 1 ? 0.72 : 1);

    particleZoom.value = zoom;
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] += zoom * artCenter - frameCenter + (shot?.shift ?? 0);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  }

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    camera.aspect = width / height;
    compactFrame.value = width <= 880 && width >= height ? 1 : 0;
    const fitWidth = 2.65 / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect);
    orbitDistance = Math.max(width < 880 ? 12.65 : 13.1, fitWidth);
    updateCamera();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobileQuality ? 1.65 : 2));
    renderer.setSize(width, height, false);
    resizeBrush(width, height);
    renderer.getDrawingBufferSize(screenSize.value);
    const { x, y } = screenSize.value;
    lightTarget.setSize(x, y);
    if (reflectedTarget) {
      reflectedTarget.setSize(Math.max(1, Math.floor(x * 0.46)), Math.max(1, Math.floor(y * 0.46)));
      reflectedTexel.value.set(1 / reflectedTarget.width, 1 / reflectedTarget.height);
    }
    bloomX.setSize(Math.max(1, Math.floor(x * 0.35)), Math.max(1, Math.floor(y * 0.35)));
    bloomY.setSize(bloomX.width, bloomX.height);
    downsample.value.set(0.24 / bloomX.width, 0.24 / bloomX.height);
    pixelScale.value = renderer.getPixelRatio();
    pointScale.value = pixelScale.value * THREE.MathUtils.clamp(Math.min(width / 460, height / 570), 0.7, 1.2);
  }

  let start;
  let greetingStarted = false;
  function frame(now) {
    start ??= now;
    noelInput.update(now);
    motion.value = reducedMotion.matches ? 0 : 1;
    clock.value = motion.value ? (now - start) / 1000 : 0;
    sceneYaw.value = noelInput.yaw * 0.73 + 0.27 * Math.sin(clock.value * 0.30);
    const wallElapsed = motion.value ? clock.value : ready;
    if (silverHeartIntro) silverHeartIntro.update(wallElapsed, sceneYaw.value, motion.value, clock.value);
    intro.value = silverHeart ? Math.max(0, wallElapsed - 2.18) : wallElapsed;
    const elapsed = intro.value;
    if (fireworks || Math.abs(appliedZoom - noelInput.zoom) > 0.0001 ||
        Math.abs(appliedPitch - noelInput.pitch) > 0.0001) updateCamera();
    if (!greetingStarted && elapsed >= ready) {
      greetingStarted = true;
      document.dispatchEvent(new CustomEvent('noel:tree-ready', { detail: now }));
    }
    stepBrush(now, elapsed);
    if (fireworksShow) {
      fireworksShow.update(elapsed, motion.value);
      renderLights();
      return;
    }
    if (starlightShow) {
      starlightShow.update(elapsed, sceneYaw.value, motion.value, clock.value);
      const treeReveal = THREE.MathUtils.smoothstep(elapsed, GATHER_START + 0.12, GATHER_END + 0.30);
      body.visible = !realisticTheme && elapsed >= GATHER_START;
      ribbon.visible = elapsed >= COLORS_END;
      floor.visible = elapsed >= STORM_START;
      if (realisticTheme) {
        realisticTree.visible = treeReveal > 0.001;
        realisticTree.scale.setScalar(Math.max(0.001, treeReveal));
        realisticTree.rotation.y = sceneYaw.value * 0.16;
      } else {
        realisticTree.visible = false;
      }
      if (heartPhotos.length) animateHeartPhotos(elapsed, starlightShow.photoProgress(elapsed));
      renderLights();
      return;
    }
    if (silver) {
      const { launch, summit, chase, decorateEnd } = silver.timing;
      silverOrnaments.update(elapsed, sceneYaw.value, motion.value, clock.value);
      body.visible = !realisticTheme && elapsed >= launch;
      ribbon.visible = silverRibbonCore.visible = floor.visible = elapsed >= launch;
      silverTrunk.visible = !realisticTheme && elapsed >= launch;
      if (realisticTheme) {
        const treeReveal = THREE.MathUtils.smoothstep(elapsed, summit - 0.18, decorateEnd + 0.18);
        realisticTree.visible = treeReveal > 0.001;
        realisticTree.scale.setScalar(Math.max(0.001, treeReveal));
        realisticTree.rotation.y = sceneYaw.value * 0.16;
      } else {
        realisticTree.visible = false;
      }
      if (heartPhotos.length) {
        const photoReveal = THREE.MathUtils.smoothstep(elapsed, silver.timing.decorate, silver.timing.decorateEnd + 0.12);
        animateHeartPhotos(elapsed, photoReveal);
      }
      silverRipples.visible = elapsed >= silver.contacts[0].time && elapsed < launch + 1.16;
      silverChase.visible = elapsed >= chase;
      renderLights();
      return;
    }
    animateGift(elapsed);
    if (realisticTheme) {
      const treeReveal = THREE.MathUtils.smoothstep(elapsed, GATHER_START + 0.12, GATHER_END + 0.30);
      realisticTree.visible = treeReveal > 0.001;
      realisticTree.scale.setScalar(Math.max(0.001, treeReveal));
      realisticTree.rotation.y = sceneYaw.value * 0.16;
    }
    if (heartPhotos.length) animateHeartPhotos(elapsed);
    meteor.visible = elapsed >= START && elapsed < IMPACT + 0.36;
    impact.visible = elapsed >= IMPACT && elapsed < IMPACT + 1.1;
    storm.visible = elapsed >= STORM_START && elapsed < GATHER_END - 0.44;
    body.visible = elapsed >= GATHER_START;
    guide.visible = elapsed >= GUIDE_START && elapsed < COLOR_SWEEP_END + 0.16;
    floor.visible = elapsed >= STORM_START;
    ribbon.visible = elapsed >= COLORS_END;
    heart.visible = elapsed >= RIBBON_END;
    if (tipLight) tipLight.visible = heart.visible;
    cometCore.visible = meteor.visible;
    renderLights();
  }

  resize();
  new ResizeObserver(resize).observe(canvas);
  renderer.setAnimationLoop(frame);
})();
