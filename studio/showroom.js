import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const exhibits = {
    codex: { title: 'Little Codex', tilt: 0 },
    kingdom: { title: 'Floating Kingdom', tilt: 0.22 },
    ghost: { title: 'Crowned Ghost', tilt: 0.04 },
    coin: { title: 'Gold Coin', tilt: -0.18 }
};

// Imported on the first explicit choice. No WebGL context or model fetch at page load.
export function createViewer(room) {
    const stage = room.querySelector('.showroom-stage');
    const canvas = stage.querySelector('canvas');
    const poster = stage.querySelector('.showroom-poster');
    const tools = stage.querySelector('.showroom-tools');
    const spin = tools.querySelector('[data-spin]');
    const guide = room.querySelector('.showroom-note');
    const reduce = matchMedia('(prefers-reduced-motion: reduce)');
    const lean = navigator.connection?.saveData;
    const options = { alpha: true, antialias: !lean, powerPreference: 'low-power' };
    const context = canvas.getContext('webgl2', options);
    if (!context) throw new DOMException('WebGL 2 unavailable', 'NotSupportedError');
    const renderer = new T.WebGLRenderer({ canvas, context, ...options });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lean ? 1 : 1.7));
    renderer.setClearColor(0, 0);
    renderer.toneMapping = T.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const scene = new T.Scene();
    const turntable = new T.Group();
    scene.add(turntable, new T.HemisphereLight(0xfff7fe, 0x8364ff, 1.15));
    // Broad reflections for the visor, a warm key and contrasting rim lights.
    if (renderer.extensions.has('EXT_color_buffer_float')) {
        const studio = new RoomEnvironment();
        const bake = new T.PMREMGenerator(renderer);
        scene.environment = bake.fromScene(studio, 0.025, 0.1, 100, { size: 128 }).texture;
        scene.environmentIntensity = 0.34;
        studio.dispose();
        bake.dispose();
    }
    for (const [color, power, x, y, z] of [
        [0xffebd9, 2.35, -3, 4, 4], [0xac54ff, 4.6, 3, 2, -2],
        [0x43caff, 3.25, -2, 1, -1.5], [0xff74bd, 1.1, 1, -1, -2]
    ]) {
        const light = new T.DirectionalLight(color, power);
        light.position.set(x, y, z);
        scene.add(light);
    }
    const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.01, 10);
    camera.position.z = 3;
    const loader = new GLTFLoader();
    const cache = new Map();
    let selected, dragging, pending, last = 0, visible = true, lost = false;
    let rotating = !reduce.matches && !lean;

    function resize() {
        const width = canvas.clientWidth, height = canvas.clientHeight;
        if (!width || !height) return;
        renderer.setSize(width, height, false);
        const aspect = width / height;
        const half = 0.63 * Math.max(1, 1 / aspect);
        Object.assign(camera, { left: -half * aspect, right: half * aspect, top: half, bottom: -half });
        camera.updateProjectionMatrix();
        requestFrame();
    }
    function requestFrame() {
        if (!pending && selected && visible && !lost && !document.hidden) pending = requestAnimationFrame(draw);
    }
    function draw(now) {
        pending = 0;
        if (lost || !visible || document.hidden) return;
        if (rotating) {
            const dt = Math.min(now - last, 50);
            turntable.rotation.y += dt * (selected === 'coin' ? .00085 : .00032);
            cache.get(selected)?.motion?.update(dt / 1000);
        }
        last = now;
        renderer.render(scene, camera);
        if (rotating) requestFrame();
    }
    function rotate(enabled) {
        rotating = enabled;
        spin.setAttribute('aria-pressed', String(rotating));
        requestFrame();
    }
    function reset() {
        turntable.rotation.set(exhibits[selected].tilt, 0, 0, 'XYZ');
        rotate(false);
    }
    function nudge(dx, dy) {
        rotate(false);
        turntable.rotation.y += dx;
        turntable.rotation.x = T.MathUtils.clamp(turntable.rotation.x + dy, -0.68, 0.68);
    }

    canvas.addEventListener('pointerdown', event => {
        if (!event.isPrimary || event.button !== 0) return;
        dragging = { id: event.pointerId, x: event.clientX, y: event.clientY };
        canvas.setPointerCapture(event.pointerId);
        rotate(false);
    });
    canvas.addEventListener('pointermove', event => {
        if (dragging?.id !== event.pointerId) return;
        const scale = 5 / Math.min(canvas.clientWidth, canvas.clientHeight);
        nudge((event.clientX - dragging.x) * scale, (event.clientY - dragging.y) * scale);
        dragging.x = event.clientX;
        dragging.y = event.clientY;
    });
    canvas.addEventListener('lostpointercapture', () => { dragging = null; });
    canvas.addEventListener('keydown', event => {
        const moves = { ArrowLeft: [-0.22, 0], ArrowRight: [0.22, 0], ArrowUp: [0, -0.13], ArrowDown: [0, 0.13] };
        if (event.key === 'Home') reset();
        else if (Object.prototype.hasOwnProperty.call(moves, event.key)) nudge(...moves[event.key]);
        else return;
        event.preventDefault();
    });
    spin.addEventListener('click', () => rotate(!rotating));
    tools.querySelector('[data-reset]').addEventListener('click', reset);
    reduce.addEventListener('change', () => { if (reduce.matches) rotate(false); });
    document.addEventListener('visibilitychange', requestFrame);
    new ResizeObserver(resize).observe(stage);
    new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        requestFrame();
    }).observe(stage);

    canvas.addEventListener('webglcontextlost', event => {
        event.preventDefault();
        lost = true;
        canvas.hidden = tools.hidden = true;
        poster.hidden = false;
        guide.textContent = '3D paused. Waiting for graphics to recover.';
    });
    canvas.addEventListener('webglcontextrestored', () => {
        lost = false;
        if (!selected) return;
        poster.hidden = true;
        canvas.hidden = tools.hidden = false;
        guide.textContent = 'Drag or use the arrow keys to rotate. Press Home to reset.';
        resize();
    });

    async function show(key) {
        if (!Object.prototype.hasOwnProperty.call(exhibits, key)) throw new Error('Unknown model');
        if (!cache.has(key)) {
            const directory = ['coin','ghost'].includes(key) ? '/studio/models/' : '/studio/models/showroom/';
            const { scene: asset, animations } = await loader.loadAsync(directory + key + '.glb');
            const motion = animations.length ? new T.AnimationMixer(asset) : null;
            motion?.clipAction(animations[0]).play();
            asset.traverse(obj => {
                if (!obj.isMesh) return;
                const mat = obj.material;
                if (key === 'codex' && mat.map) {
                    mat.emissive.set(0xffffff);
                    mat.emissiveMap = mat.map;
                    mat.emissiveIntensity = .45;
                }
                if (key === 'ghost' && mat.name.endsWith('Lattice')) {
                    mat.color.multiplyScalar(.2);
                    mat.emissiveIntensity = 1.3;
                    mat.onBeforeCompile = shader => {
                        shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',
                            'outgoingLight+=vec3(.05,.65,1.)*pow(1.-saturate(dot(normalize(normal),normalize(vViewPosition))),3.)*3.;\n#include <opaque_fragment>');
                    };
                }
            });
            const box = new T.Box3().setFromObject(asset);
            const size = box.getSize(new T.Vector3());
            const diameter = Math.max(size.x, size.y, size.z);
            if (!Number.isFinite(diameter) || !diameter) throw new Error('Missing geometry');
            asset.position.sub(box.getCenter(new T.Vector3()));
            cache.set(key, { asset, diameter, motion });
        }
        if (lost) throw new DOMException('Graphics unavailable', 'NotSupportedError');
        const { asset, diameter } = cache.get(key);
        turntable.clear().add(asset);
        turntable.scale.setScalar(1 / diameter);
        turntable.rotation.set(exhibits[key].tilt, 0, 0, 'XYZ');
        selected = key;
        if (!lean) stage.classList.add('showroom-sky');
        poster.hidden = true;
        canvas.hidden = tools.hidden = false;
        canvas.setAttribute('aria-label', exhibits[key].title + ' in 3D');
        resize();
        rotate(rotating);
    }
    return { show };
}
