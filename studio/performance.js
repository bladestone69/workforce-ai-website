// The visor, eyes and smile share a skeleton. Work in the smile joint's local
// frame so the face follows the stock clip, the pointer and the camera together.
export function buildPerformance(actorRoot, THREE) {
  const mouth = actorRoot.getObjectByName('LED_Smile');
  const head = actorRoot.getObjectByName('mixamorigHead');
  const eyes = ['LED_Left', 'LED_Right'].map(n => actorRoot.getObjectByName(n)).filter(Boolean);
  if (!mouth || !head) return () => {};

  // The eyes and smile are one indexed cyan primitive. Only the final strip
  // belongs to the smile. Find it by skin weights to preserve both blink tracks.
  let leds, split;
  actorRoot.traverse(o => {
    if (!o.isSkinnedMesh || o.material.name !== 'Cyan') return;
    const joint = o.skeleton.bones.indexOf(mouth);
    const {index, attributes: {skinIndex}} = o.geometry;
    if (joint < 0 || !index || !skinIndex) return;
    let start = index.count;
    while (start && skinIndex.getX(index.getX(start - 1)) === joint) --start;
    if (start > 0 && start < index.count && start % 3 === 0) {
      leds = o.geometry;
      split = start;
    }
  });
  if (!leds) return () => {};
  const idleRange = {...leds.drawRange};

  // A single reusable tube follows an open or closed LED contour. Keep the
  // stroke width independent of vowel height, including the rounded corners.
  const steps = 112, sides = 8, tau = 2 * Math.PI;
  const geometry = new THREE.BufferGeometry();
  const position = new THREE.BufferAttribute(new Float32Array(steps * sides * 3), 3);
  position.setUsage(THREE.DynamicDrawUsage);
  const faces = [], stroke = [], contour = [];
  for (let i = 0; i < steps; i++) {
    const a = tau * i / steps;
    contour.push([Math.cos(a), Math.sin(a)]);
    for (let k = 0; k < sides; k++) {
      const a = i * sides, b = (i + 1) % steps * sides, j = (k + 1) % sides;
      faces.push(a+k, b+k, a+j, a+j, b+k, b+j);
    }
  }
  for (let i = 0; i < sides; i++) {
    const a = tau * i / sides;
    stroke.push([Math.cos(a), Math.sin(a)]);
  }
  geometry.setAttribute('position', position);
  geometry.setIndex(faces);
  const diode = new THREE.MeshBasicMaterial({color:0x47fbff, toneMapped:false, side:THREE.DoubleSide});
  const voice = new THREE.Mesh(geometry, diode);
  voice.name = 'Codex voiced smile';
  voice.frustumCulled = false;
  voice.visible = false;
  mouth.add(voice);

  function shape(open, round, lift) {
    // Measurements are metres. Opening the jaw lowers the bottom of the smile
    // much farther than the top. The ends lift for wide, bright vowels.
    const w = .0375 + open * (.006 - .024 * round);
    const h = .0168 * open * (.9 + .20 * round);
    const arc = .012 * (1 - open * (.36 + .59 * round));
    const mid = -.005 - h * .48;
    const radius = .00455 - .00085 * open;
    let v = 0;
    for (const [c, s] of contour) {
      const cx = w*c, cy = mid + arc*c*c + h*s + lift*c;
      // Outward normal of the bowed ellipse at the current sample.
      const dx = Math.max(h, .00025)*c - (2*arc*c + lift)*s;
      const dy = w*s;
      const k = radius / Math.hypot(dx, dy);
      for (const [edge, depth] of stroke) {
        const x = cx + k*dx*edge, y = cy + k*dy*edge;
        // Same convex lens as the Blender source. Project each LED onto the
        // glass after the authored smile scale, with a 3 mm mounting offset.
        const xx = (x * mouth.scale.x) ** 2;
        const q = y * mouth.scale.y - .045;
        const glass = .204 - 2.35*xx - 2.80*q*q + .16*q - 17*xx*xx - 60*q**4;
        position.setXYZ(v++, x, y, (glass + .003 + radius*depth - mouth.position.z) / mouth.scale.z);
      }
    }
    position.needsUpdate = true;
  }

  let talking = false, level = 0, open = 0, focus = 0, accent = 0, phrase = 0;
  let rounding = 0, age = 0;
  const clamp = x => Math.max(0, Math.min(1, x));
  const onSpeech = event => {
    const {active, level: next} = event.detail || {};
    if (active && !talking) age = 0;
    talking = !!active;
    level = talking && Number.isFinite(next) ? clamp(next) : 0;
  };
  window.addEventListener('codex-speech', onSpeech);

  // AnimationMixer can leave constant samples untouched. Remember both the
  // authored sample and our previous result so corrections never accumulate.
  const eyeTracks = eyes.map(eye => ({
    eye, scale:eye.scale.clone(), at:eye.position.clone(),
    appliedScale:eye.scale.clone(), appliedAt:eye.position.clone()
  }));
  function setVoice(enabled) {
    if (voice.visible === enabled) return;
    voice.visible = enabled;
    if (enabled) leds.setDrawRange(0, split);
    else leds.setDrawRange(idleRange.start, idleRange.count);
  }

  function perform(dt, elapsed) {
    const d = Math.min(.09, Math.max(0, dt));
    if (!talking && focus === 0 && !voice.visible) return;
    const ease = speed => 1 - Math.exp(-d*speed);
    age += d;
    focus += ((talking ? 1 : 0) - focus)*ease(talking ? 18 : 14);
    const loud = clamp((level - .022) / .93) ** .72;
    open += (loud - open) * ease(loud > open ? 48 : 27);
    accent += (loud - accent) * ease(9);
    phrase += (loud - phrase) * ease(3.6);
    // The audio envelope controls jaw movement. Intonation and changing
    // emphasis vary the width and corner tilt without inventing extra syllables.
    const rise = clamp((open - accent) * 3);
    const hue = clamp(.44 + .33*Math.sin(age*8.6) + .22*Math.sin(age*15.2 + .85) - rise*.29);
    rounding += (hue - rounding) * ease(18);
    const settling = !talking && focus < .008 && open < .008;
    if (settling) focus = open = accent = phrase = 0;
    setVoice(open > .017 || (voice.visible && open > .007));
    if (voice.visible) shape(open, rounding, .0023 * open * Math.sin(7.1*age));

    const hello = age < .42 ? Math.sin(age * Math.PI / .42) * focus : 0;
    const beat = accent - phrase;
    if (focus > 0) {
      head.rotateX(.046*hello + .060*beat + .019*phrase*Math.sin(5.7*elapsed));
      head.rotateZ(.017*hello - .031*phrase*Math.sin(3.8*elapsed));
    }
    for (const t of eyeTracks) {
      const {eye, scale, at, appliedScale, appliedAt} = t;
      if (!eye.scale.equals(appliedScale)) scale.copy(eye.scale);
      if (!eye.position.equals(appliedAt)) at.copy(eye.position);
      const awake = clamp((scale.y - .22) / .62);
      const bright = awake * (.097*hello + .082*beat + .043*accent);
      eye.scale.set(scale.x*(1 + .042*accent*awake), scale.y*(1 + bright), scale.z);
      eye.position.copy(at);
      eye.position.y += awake*(.0032*hello + .0028*beat + .0016*accent);
      eye.position.z += .0023*accent*awake;
      appliedScale.copy(eye.scale);
      appliedAt.copy(eye.position);
    }
  }

  function dispose() {
    window.removeEventListener('codex-speech', onSpeech);
    actorRoot.removeEventListener('removed', dispose);
    setVoice(false);
    mouth.remove(voice);
    geometry.dispose();
    diode.dispose();
  }
  actorRoot.addEventListener('removed', dispose);
  return perform;
}
