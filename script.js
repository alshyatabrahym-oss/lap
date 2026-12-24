const canvas = document.getElementById('heartCanvas');
const ctx = canvas.getContext('2d');
const track = document.getElementById('track');
const textContainer = document.querySelector('.text-container');
const centerNameEl = document.querySelector('.center-name');
const scrollBar = document.getElementById('scrollBar');
const bgAudio = document.getElementById('bgAudio');
const audioToggle = document.getElementById('audioToggle');

const isMobileView = () => window.matchMedia('(max-width: 768px)').matches;

let audioTrim = { start: 0, end: 0, enabled: false };

(function applyCustomConfig() {
    const STORAGE_KEY = 'memory_journey_2027_v1';
    let cfg = null;

    try {
        const params = new URLSearchParams(window.location.search);
        const encoded = params.get('data');
        if (encoded) {
            cfg = JSON.parse(decodeURIComponent(escape(atob(encoded))));
        }
    } catch {}

    if (!cfg) {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) cfg = JSON.parse(raw);
        } catch {}
    }

    if (!cfg) return;

    if (cfg.name && centerNameEl) {
        centerNameEl.textContent = cfg.name;
        document.body.setAttribute('data-name', cfg.name);
    }

    const heroMsg = document.querySelector('.new-year-msg');
    if (cfg.heroMsg && heroMsg) heroMsg.textContent = cfg.heroMsg;

    const cards = document.querySelectorAll('.memory-card');
    const map = [
        { title: cfg.title1, caption: cfg.caption1, photo: cfg.photos && cfg.photos.photo1 },
        { title: cfg.title2, caption: cfg.caption2, photo: cfg.photos && cfg.photos.photo2 },
        { title: cfg.title3, caption: cfg.caption3, photo: cfg.photos && cfg.photos.photo3 }
    ];

    cards.forEach((card, idx) => {
        const item = map[idx];
        if (!item) return;
        const h2 = card.querySelector('h2');
        const p = card.querySelector('.memory-caption');
        const img = card.querySelector('img');
        if (item.title && h2) h2.textContent = item.title;
        if (item.caption && p) p.textContent = item.caption;
        if (item.photo && img) img.src = item.photo;
    });

    const finaleEn = document.querySelector('.finale-en');
    if (cfg.finaleText && finaleEn) finaleEn.textContent = cfg.finaleText;

    if (cfg.audio && cfg.audio.dataUrl && bgAudio) {
        bgAudio.src = cfg.audio.dataUrl;
        audioTrim.start = Math.max(0, Number(cfg.audio.startSec) || 0);
        audioTrim.end = Math.max(0, Number(cfg.audio.endSec) || 0);
        audioTrim.enabled = true;

        if (audioToggle) {
            audioToggle.classList.add('is-ready');
            audioToggle.textContent = '▶';
        }
    } else {
        audioTrim.enabled = false;
        if (audioToggle) audioToggle.classList.remove('is-ready');
    }
})();

function safeSeek(sec) {
    if (!bgAudio || !Number.isFinite(sec) || sec < 0) return;
    try {
        bgAudio.currentTime = sec;
    } catch {}
}

function setupAudioTrimLoop() {
    if (!bgAudio || !audioTrim.enabled) return;

    const applyStart = () => {
        if (audioTrim.start > 0 && bgAudio.currentTime < audioTrim.start) {
            safeSeek(audioTrim.start);
        }
    };

    bgAudio.addEventListener('loadedmetadata', applyStart, { once: true });

    bgAudio.addEventListener('timeupdate', () => {
        const duration = Number.isFinite(bgAudio.duration) ? bgAudio.duration : 0;
        const limit = audioTrim.end > audioTrim.start ? audioTrim.end : duration;
        if (limit > 0 && bgAudio.currentTime >= limit) {
            safeSeek(audioTrim.start);
            bgAudio.play().catch(() => {});
        }
    });

    const unlockPlay = () => {
        applyStart();
        bgAudio.play().then(() => {
            if (audioToggle) audioToggle.textContent = '❚❚';
        }).catch(() => {});
    };

    window.addEventListener('pointerdown', unlockPlay, { once: true });
    window.addEventListener('wheel', unlockPlay, { once: true, passive: true });

    if (audioToggle) {
        audioToggle.addEventListener('click', (e) => {
            e.stopPropagation();
            if (bgAudio.paused) {
                if (bgAudio.currentTime < audioTrim.start) safeSeek(audioTrim.start);
                bgAudio.play().catch(() => {});
                audioToggle.textContent = '❚❚';
            } else {
                bgAudio.pause();
                audioToggle.textContent = '▶';
            }
        });
    }
}
setupAudioTrimLoop();

let width, height;
let particles = [];
let nameRain = [];
let yearTargets = [];
let lastName = '';

const particleCount = 9000;
const nameDropCount = 22;

let scrollProgress = 0;
let targetScrollLeft = 0;
const mouse = { x: -1000, y: -1000, active: false };

const colorPalettes = [
    { r: 255, g: 105, b: 180, accent1: '#ff69b4', accent2: '#ffb6c1' },
    { r: 220, g: 20, b: 60, accent1: '#dc143c', accent2: '#ff6b81' },
    { r: 139, g: 0, b: 0, accent1: '#bd001a', accent2: '#ff4d6d' },
    { r: 255, g: 51, b: 102, accent1: '#ff3366', accent2: '#ff99b3' }
];

function getDisplayName() {
    return centerNameEl ? centerNameEl.textContent.trim() : 'Ganat';
}

function syncBackgroundName() {
    const current = getDisplayName();
    if (current !== lastName) {
        lastName = current;
        document.body.setAttribute('data-name', current);
    }
    return current;
}

function buildYearTargets() {
    const offCanvas = document.createElement('canvas');
    const offCtx = offCanvas.getContext('2d');
    offCanvas.width = width;
    offCanvas.height = height;

    const fontSize = Math.min(width * 0.36, height * 0.46, 360);
    offCtx.fillStyle = '#ffffff';
    offCtx.font = `bold ${fontSize}px 'Great Vibes', 'Cairo', cursive`;
    offCtx.textAlign = 'center';
    offCtx.textBaseline = 'middle';
    offCtx.fillText('2027', width / 2, height * 0.44);

    const imgData = offCtx.getImageData(0, 0, width, height).data;
    const step = 2;
    const pts = [];

    for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
            const idx = (y * width + x) * 4 + 3;
            if (imgData[idx] > 128) {
                pts.push({ x, y });
            }
        }
    }

    for (let i = pts.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pts[i], pts[j]] = [pts[j], pts[i]];
    }

    yearTargets = pts.length > 0 ? pts : [{ x: width / 2, y: height / 2 }];
}

function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
    buildYearTargets();
}
window.addEventListener('resize', resize);
resize();

let rtlMode = 'negative';

function detectScrollMode() {
    if (!track) return;
    const dir = getComputedStyle(track).direction;
    if (dir !== 'rtl') {
        rtlMode = 'ltr';
        return;
    }
    const prev = track.scrollLeft;
    track.scrollLeft = -1;
    rtlMode = track.scrollLeft < 0 ? 'negative' : 'positive';
    track.scrollLeft = prev;
}

function getMaxScroll() {
    if (!track) return 0;
    return Math.max(0, track.scrollWidth - track.clientWidth);
}

function getNormalizedScrollLeft() {
    if (!track) return 0;
    const maxScroll = getMaxScroll();
    const raw = track.scrollLeft;
    if (rtlMode === 'ltr') return Math.min(maxScroll, Math.max(0, raw));
    if (rtlMode === 'negative') return Math.min(maxScroll, Math.max(0, -raw));
    return Math.min(maxScroll, Math.max(0, maxScroll - raw));
}

function setNormalizedScrollLeft(value) {
    if (!track) return;
    const maxScroll = getMaxScroll();
    const clamped = Math.min(maxScroll, Math.max(0, value));
    if (rtlMode === 'ltr') {
        track.scrollLeft = clamped;
    } else if (rtlMode === 'negative') {
        track.scrollLeft = -clamped;
    } else {
        track.scrollLeft = maxScroll - clamped;
    }
}

detectScrollMode();
targetScrollLeft = getNormalizedScrollLeft();

// الكمبيوتر: حركة ببكرة الماوس فقط
window.addEventListener(
    'wheel',
    (e) => {
        if (isMobileView() || !track) return;
        const maxScroll = getMaxScroll();
        if (maxScroll <= 0) return;

        const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
        const multiplier = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
        targetScrollLeft = Math.min(
            maxScroll,
            Math.max(0, targetScrollLeft + delta * multiplier * 1.2)
        );
        e.preventDefault();
    },
    { passive: false }
);

function updateScrollProgress() {
    if (isMobileView()) {
        const docMax = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        scrollProgress = Math.min(1, Math.max(0, window.scrollY / docMax));
    } else if (track) {
        const maxScroll = getMaxScroll();
        const currentNorm = getNormalizedScrollLeft();
        const nextNorm = currentNorm + (targetScrollLeft - currentNorm) * 0.12;

        if (maxScroll > 0) {
            setNormalizedScrollLeft(nextNorm);
            scrollProgress = Math.min(1, Math.max(0, nextNorm / maxScroll));
        } else {
            scrollProgress = 0;
        }
    }

    if (scrollBar) {
        scrollBar.style.width = `${(scrollProgress * 100).toFixed(2)}%`;
    }
}

window.addEventListener('mousemove', (e) => {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.active = true;
});

window.addEventListener('mouseleave', () => {
    mouse.active = false;
});

function lerp(a, b, t) {
    return a + (b - a) * t;
}

function getAutoCyclingColor(time) {
    const cycleSpeed = 0.12;
    const scaled = (Math.sin(time * cycleSpeed) + 1) * 0.5 * (colorPalettes.length - 1);

    const i = Math.floor(scaled);
    const localT = scaled - i;

    const c1 = colorPalettes[i];
    const c2 = colorPalettes[(i + 1) % colorPalettes.length];

    return {
        r: Math.round(lerp(c1.r, c2.r, localT)),
        g: Math.round(lerp(c1.g, c2.g, localT)),
        b: Math.round(lerp(c1.b, c2.b, localT)),
        accent1: localT < 0.5 ? c1.accent1 : c2.accent1,
        accent2: localT < 0.5 ? c1.accent2 : c2.accent2
    };
}

function randomEdgePoint() {
    const edge = Math.floor(Math.random() * 4);
    const pad = 24;
    if (edge === 0) return { x: Math.random() * width, y: -pad };
    if (edge === 1) return { x: width + pad, y: Math.random() * height };
    if (edge === 2) return { x: Math.random() * width, y: height + pad };
    return { x: -pad, y: Math.random() * height };
}

function getFilledHeartPoint(t, fillRatio, zSide) {
    const baseX = 16 * Math.pow(Math.sin(t), 3);
    const baseY = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
    const x = baseX * fillRatio;
    const y = baseY * fillRatio;
    const zThickness = Math.sqrt(Math.max(0, 1 - fillRatio * 0.6)) * 12;
    const z = zSide < 0 ? -Math.abs(zSide) * zThickness - 1.5 : zSide * zThickness * 0.55;
    return { x, y, z };
}

class NameDrop {
    constructor(initial = false) {
        this.reset(initial);
    }
    reset(initial = false) {
        this.x = Math.random() * (width + 200) - 100;
        this.y = initial ? Math.random() * height : -80 - Math.random() * 140;
        this.size = Math.random() * 20 + 22;
        this.speedY = Math.random() * 0.8 + 0.35;
        this.speedX = -this.speedY * 0.32;
        this.alpha = Math.random() * 0.12 + 0.08;
        this.angle = -0.32;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.y > height + 100 || this.x < -220) {
            this.reset(false);
        }
    }
    draw(currentName, rainFade) {
        if (rainFade <= 0.01) return;
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.angle);
        ctx.font = `${this.size}px 'Great Vibes', cursive`;
        ctx.fillStyle = `rgba(255, 224, 236, ${this.alpha * rainFade})`;
        ctx.fillText(currentName, 0, 0);
        ctx.restore();
    }
}

class Particle {
    constructor(index) {
        this.index = index;
        const start = randomEdgePoint();
        this.x = start.x;
        this.y = start.y;

        this.t = Math.random() * Math.PI * 2;
        const isEdge = Math.random() < 0.52;
        this.fillRatio = isEdge ? 0.94 + Math.random() * 0.08 : Math.sqrt(Math.random()) * 0.94;
        this.zSide = isEdge ? (Math.random() - 0.5) * 1.5 : -Math.random() * 1.7;

        this.size = isEdge ? Math.random() * 0.8 + 0.35 : Math.random() * 0.65 + 0.28;
        this.speed = Math.random() * 0.048 + 0.025;
        this.depthScale = 1;
        this.sparkle = 0;
    }

    update(pulse, rotY, rotX, morphToYear) {
        const p3d = getFilledHeartPoint(this.t, this.fillRatio, this.zSide);
        const baseScale = (Math.min(width, height) / 27) * pulse;

        const x = p3d.x * baseScale;
        const y = p3d.y * baseScale;
        const z = p3d.z * (baseScale * 0.78);

        const cosY = Math.cos(rotY);
        const sinY = Math.sin(rotY);
        const x1 = x * cosY - z * sinY;
        const z1 = x * sinY + z * cosY;

        const cosX = Math.cos(rotX);
        const sinX = Math.sin(rotX);
        const y2 = y * cosX - z1 * sinX;
        const z2 = y * sinX + z1 * cosX;

        const fov = 560;
        this.depthScale = fov / (fov + z2 + 180);
        const heartX = width / 2 + x1 * this.depthScale;
        const heartY = height / 2 + y2 * this.depthScale;

        const yearPt = yearTargets[this.index % yearTargets.length];
        const targetX = lerp(heartX, yearPt.x, morphToYear);
        const targetY = lerp(heartY, yearPt.y, morphToYear);

        this.x += (targetX - this.x) * this.speed;
        this.y += (targetY - this.y) * this.speed;

        this.sparkle = 0;
        if (mouse.active) {
            const dx = mouse.x - this.x;
            const dy = mouse.y - this.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 175 && dist > 0.001) {
                const pull = (1 - dist / 175) * 2.4;
                this.x += (dx / dist) * pull;
                this.y += (dy / dist) * pull;
                this.sparkle = 1 - dist / 175;
            }
        }
    }

    draw(col) {
        const r = Math.round(lerp(col.r, 255, this.sparkle * 0.75));
        const g = Math.round(lerp(col.g, 240, this.sparkle * 0.75));
        const b = Math.round(lerp(col.b, 245, this.sparkle * 0.75));
        const alpha = Math.min(1, Math.max(0.32, this.depthScale * 0.9 + this.sparkle * 0.25));

        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size * Math.max(0.65, this.depthScale) * (1 + this.sparkle * 0.4), 0, Math.PI * 2);
        ctx.fill();
    }
}

if (centerNameEl) {
    const observer = new MutationObserver(syncBackgroundName);
    observer.observe(centerNameEl, { childList: true, characterData: true, subtree: true });
}

for (let i = 0; i < nameDropCount; i++) nameRain.push(new NameDrop(true));
for (let i = 0; i < particleCount; i++) particles.push(new Particle(i));

let time = 0;
let lastPaletteKey = '';

function animate() {
    updateScrollProgress();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    ctx.fillRect(0, 0, width, height);

    time += 0.022;
    const pulse = 1 + Math.sin(time * 1.1) * 0.045 + Math.sin(time * 2.2) * 0.012;
    const rotY = Math.sin(time * 0.48) * 0.42;
    const rotX = Math.cos(time * 0.38) * 0.18;

    const morphToYear = Math.min(1, Math.max(0, (scrollProgress - 0.72) / 0.22));
    const rainFade = Math.max(0, 1 - scrollProgress * 1.6);

    const col = getAutoCyclingColor(time);
    const paletteKey = `${col.accent1}-${col.accent2}`;
    if (paletteKey !== lastPaletteKey) {
        lastPaletteKey = paletteKey;
        document.documentElement.style.setProperty('--accent-1', col.accent1);
        document.documentElement.style.setProperty('--accent-2', col.accent2);
    }

    const currentName = syncBackgroundName();

    for (let i = 0; i < nameRain.length; i++) {
        nameRain[i].update();
        nameRain[i].draw(currentName, rainFade);
    }

    if (textContainer) {
        const mouseTiltY = mouse.active ? ((mouse.x / width) - 0.5) * 28 : 0;
        const mouseTiltX = mouse.active ? -((mouse.y / height) - 0.5) * 22 : 0;
        const degY = (rotY * 180) / Math.PI * 0.55 + mouseTiltY;
        const degX = -(rotX * 180) / Math.PI * 0.65 + mouseTiltX;
        const depthZ = 20 + Math.sin(time * 1.4) * 18;
        textContainer.style.transform = `perspective(900px) rotateY(${degY.toFixed(2)}deg) rotateX(${degX.toFixed(2)}deg) translateZ(${depthZ.toFixed(1)}px)`;
    }

    for (let i = 0; i < particles.length; i++) {
        particles[i].update(pulse, rotY, rotX, morphToYear);
        particles[i].draw(col);
    }

    requestAnimationFrame(animate);
}

if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(buildYearTargets);
}

animate();