// 粒子背景：纯 Canvas 2D 复现 React/OGL Particles 组件效果
// 对应参数：particleCount=200 / speed=0.1 / particleBaseSize=100(柔和大光点)
//          moveParticlesOnHover=true / disableRotation=false(整体缓慢旋转漂移)
const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');
let particles = [];
let W, H;

// 白天四色：深青苹果绿 / 深黄 / 深橙 / 天蓝（在纯白底上更清晰）
const COLORS_LIGHT = ['#6BA82E', '#E0A800', '#D9701A', '#3DA5D9'];
const COLORS_DARK = ['#7FCBA3', '#A5DCC0', '#E8C06B', '#6EC5E9'];
function palette() {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? COLORS_DARK : COLORS_LIGHT;
}
const PARTICLE_COUNT = 80;
const SPEED = 0.1;              // 对应 speed=0.1，缓慢飘动
const CONNECT_DIST = 130;       // 连线距离阈值
const HOVER_RADIUS = 140;       // 鼠标扰动半径（moveParticlesOnHover）

// 鼠标位置（用于 hover 扰动，交互与渲染解耦）
const mouse = { x: -9999, y: -9999 };

function resize() {
  W = canvas.width = window.innerWidth;
  H = canvas.height = window.innerHeight;
}
resize();
window.addEventListener('resize', resize);

window.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
});
window.addEventListener('mouseout', () => {
  mouse.x = -9999;
  mouse.y = -9999;
});

class Particle {
  constructor() { this.reset(); }
  reset() {
    this.x = Math.random() * W;
    this.y = Math.random() * H;
    this.r = Math.random() * 2.5 + 1.5;       // 光点半径
    this.baseVx = (Math.random() - 0.5) * SPEED * 4;
    this.baseVy = (Math.random() - 0.5) * SPEED * 4;
    this.vx = this.baseVx;
    this.vy = this.baseVy;
    this.colorIdx = Math.floor(Math.random() * palette().length);
    this.alpha = Math.random() * 0.5 + 0.35;
    this.seed = Math.random() * Math.PI * 2;    // 随机种子，差异化飘动
  }
  update(t) {
    // 时间驱动的正弦飘动（对应着色器里 uTime + sin 的效果）
    const drift = Math.sin(t * 0.0005 + this.seed) * 0.15;
    this.x += this.baseVx + drift;
    this.y += this.baseVy + Math.cos(t * 0.0005 + this.seed) * 0.15;

    // 鼠标悬停扰动：附近粒子被推开（moveParticlesOnHover=true）
    const dx = this.x - mouse.x;
    const dy = this.y - mouse.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < HOVER_RADIUS) {
      const force = (1 - dist / HOVER_RADIUS) * 1.6;
      this.x += (dx / dist) * force;
      this.y += (dy / dist) * force;
    }

    // 边界回环
    if (this.x < -20) this.x = W + 20;
    if (this.x > W + 20) this.x = -20;
    if (this.y < -20) this.y = H + 20;
    if (this.y > H + 20) this.y = -20;
  }
  draw() {
    // 实心圆点（alphaParticles=false）——颜色随主题切换
    const pal = palette();
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
    ctx.fillStyle = pal[this.colorIdx];
    ctx.globalAlpha = Math.min(this.alpha + 0.3, 1);
    ctx.fill();
  }
}

for (let i = 0; i < PARTICLE_COUNT; i++) particles.push(new Particle());

function connect() {
  const pal = palette();
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < CONNECT_DIST) {
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = pal[particles[i].colorIdx];
        ctx.globalAlpha = (1 - dist / CONNECT_DIST) * 0.18;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }
}

function animate(t) {
  ctx.clearRect(0, 0, W, H);
  particles.forEach(p => { p.update(t); p.draw(); });
  connect();
  ctx.globalAlpha = 1;
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);

document.getElementById('lang-toggle').addEventListener('click', () => {
  applyI18n(currentLang === 'zh' ? 'en' : 'zh');
});

document.querySelectorAll('.real-photo').forEach(img => {
  img.addEventListener('error', () => {
    img.style.display = 'none';
    const placeholder = img.previousElementSibling;
    if (placeholder && placeholder.classList.contains('photo-placeholder')) {
      placeholder.style.display = 'flex';
    }
  });
  img.addEventListener('load', () => {
    img.classList.add('loaded');
    const placeholder = img.previousElementSibling;
    if (placeholder && placeholder.classList.contains('photo-placeholder')) {
      placeholder.style.display = 'none';
    }
  });
  if (img.complete && img.naturalWidth > 0) {
    img.classList.add('loaded');
    const placeholder = img.previousElementSibling;
    if (placeholder && placeholder.classList.contains('photo-placeholder')) {
      placeholder.style.display = 'none';
    }
  }
});

// 图片灯箱：点击已加载的照片放大查看，点击遮罩/关闭按钮/Esc 退出
const lightbox = document.getElementById('lightbox');
const lightboxImg = document.getElementById('lightboxImg');
const lightboxClose = document.getElementById('lightboxClose');

function openLightbox(src, alt) {
  if (!lightbox) return;
  lightboxImg.src = src;
  lightboxImg.alt = alt || '查看大图';
  lightbox.classList.add('open');
  lightbox.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
}
function closeLightbox() {
  if (!lightbox) return;
  lightbox.classList.remove('open');
  lightbox.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
}

document.querySelectorAll('.zoomable').forEach(img => {
  img.addEventListener('click', () => {
    // 仅在真实图片已加载成功时才放大（占位图不弹）
    if (img.classList.contains('loaded')) openLightbox(img.currentSrc || img.src, img.alt);
  });
});

if (lightbox) {
  lightboxClose.addEventListener('click', closeLightbox);
  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox(); // 点击遮罩空白处关闭
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox.classList.contains('open')) closeLightbox();
  });
}

const navLinks = document.querySelectorAll('.nav-item');
const navSlider = document.getElementById('navSlider');
const sections = document.querySelectorAll('.section');

// 把滑块移动到指定导航项下方
function moveSliderTo(link) {
  if (!link || !navSlider) return;
  navSlider.style.width = link.offsetWidth + 'px';
  navSlider.style.left = link.offsetLeft + 'px';
}

// 根据当前激活项更新滑块与文字高亮
let lastActiveId = '';
function updateNav() {
  let current = '';
  sections.forEach(sec => {
    const top = sec.offsetTop - 120;
    if (window.scrollY >= top) current = sec.id;
  });
  // 激活项没变则不动滑块，避免滚动时来回晃
  if (current === lastActiveId) return;
  lastActiveId = current;
  let activeLink = null;
  navLinks.forEach(link => {
    const isActive = link.getAttribute('href') === '#' + current;
    link.classList.toggle('active', isActive);
    if (isActive) activeLink = link;
  });
  if (activeLink) moveSliderTo(activeLink);
}

window.addEventListener('scroll', updateNav);
window.addEventListener('resize', () => {
  const active = document.querySelector('.nav-item.active') || navLinks[0];
  moveSliderTo(active);
});

// 初始化滑块位置（首屏默认第一项）
window.addEventListener('load', () => {
  const active = document.querySelector('.nav-item.active') || navLinks[0];
  moveSliderTo(active);
});
updateNav();

// 白天/黑夜主题切换（记忆用户选择）
const themeToggle = document.getElementById('theme-toggle');
const savedTheme = localStorage.getItem('theme');
if (savedTheme === 'dark') document.documentElement.setAttribute('data-theme', 'dark');

if (themeToggle) {
  themeToggle.addEventListener('click', () => {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (isDark) {
      document.documentElement.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    } else {
      document.documentElement.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    }
    // 主题切换后重新定位滑块（背景色过渡不影响布局，此处仅保险）
    const active = document.querySelector('.nav-item.active') || navLinks[0];
    moveSliderTo(active);
  });
}

// 技能卡：进入视口时进度条填充 + 百分比数字递增（只触发一次）
const skillGrid = document.getElementById('skillGrid');
if (skillGrid) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function fillSkills() {
    skillGrid.querySelectorAll('.bar-fill').forEach(bar => {
      bar.style.width = (bar.dataset.target || 0) + '%';
    });
    skillGrid.querySelectorAll('.skill-pct').forEach(pct => {
      const target = parseInt(pct.dataset.target || '0', 10);
      if (reduceMotion) { pct.textContent = target + '%'; return; }
      // 数字从 0 递增到目标值，约 1.1s 与进度条同步
      const duration = 1100;
      const start = performance.now();
      function tick(now) {
        const p = Math.min((now - start) / duration, 1);
        // easeOutCubic，与进度条缓动接近
        const eased = 1 - Math.pow(1 - p, 3);
        pct.textContent = Math.round(target * eased) + '%';
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }

  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        fillSkills();
        io.disconnect(); // 只触发一次
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  io.observe(skillGrid);

  // 翻面：所有设备统一用点击/回车翻面（避免 hover 与点击冲突、兼容 hover 检测不准的设备）
  function flipCard(card) {
    // 翻转进行时才提升为合成层，transitionend 后移除，低端手机不长期占内存
    card.classList.add('is-animating');
    card.classList.toggle('flipped');
  }
  skillGrid.querySelectorAll('.skill-card').forEach(card => {
    card.addEventListener('click', () => flipCard(card));
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        flipCard(card);
      }
    });
    // 翻转动画结束后释放合成层，回收内存
    const inner = card.querySelector('.flip-inner');
    if (inner) {
      inner.addEventListener('transitionend', (e) => {
        if (e.propertyName === 'transform') card.classList.remove('is-animating');
      });
    }
  });
}

// 教育时间线：滚动联动进度条 + 节点点亮（还原 Aceternity scroll-linked timeline）
const eduTimeline = document.getElementById('eduTimeline');
const eduProgress = document.getElementById('eduProgress');
if (eduTimeline && eduProgress) {
  // 进度条高度随时间线在视口中的滚动进度增长
  function updateProgress() {
    const rect = eduTimeline.getBoundingClientRect();
    const vh = window.innerHeight;
    // 触发线放在视口偏上处：时间线还在屏幕中上部时进度条就填满，不用划到下一板块
    const start = vh * 0.1;
    const total = rect.height;
    const scrolled = start - rect.top;
    let ratio = scrolled / total;
    ratio = Math.max(0, Math.min(1, ratio));
    // 刚从「关于」滚到教育板块时就直接填起底进度，剩下随滚动增长
    const BASE = 0.2;
    const display = BASE + (1 - BASE) * ratio;
    eduProgress.style.height = (display * total) + 'px';
  }
  window.addEventListener('scroll', updateProgress, { passive: true });
  window.addEventListener('resize', updateProgress);
  updateProgress();

  // 节点进入视口时点亮
  const items = eduTimeline.querySelectorAll('.timeline-item');
  const io = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('in-view');
    });
  }, { threshold: 0.4 });
  items.forEach(item => io.observe(item));
}

applyI18n('zh');

/* ============================================================
   动态叙事与交互增强（纯原生 JS，无第三方阻塞库）
   ============================================================ */

// —— 1. 顶部全局滚动进度条 ——
const scrollProgress = document.getElementById('scrollProgress');
if (scrollProgress) {
  function updateScrollBar() {
    const doc = document.documentElement;
    const scrollable = doc.scrollHeight - doc.clientHeight;
    const pct = scrollable > 0 ? (doc.scrollTop / scrollable) * 100 : 0;
    scrollProgress.style.width = pct + '%';
  }
  window.addEventListener('scroll', updateScrollBar, { passive: true });
  window.addEventListener('resize', updateScrollBar);
  updateScrollBar();
}

// —— 2. 首屏打字机叙事（读 i18n 数组，支持中英切换）——
const typingEl = document.getElementById('typingText');
if (typingEl && typeof translations !== 'undefined') {
  let words = [];
  let wi = 0, ci = 0, deleting = false, typingTimer = null;

  function loadWords() {
    const list = translations[currentLang] && translations[currentLang]['hero.typing'];
    words = Array.isArray(list) ? list : [];
  }
  function typeLoop() {
    if (!words.length) return;
    const word = words[wi % words.length];
    typingEl.textContent = deleting ? word.slice(0, ci--) : word.slice(0, ci++);
    let delay = deleting ? 55 : 110;
    if (!deleting && ci > word.length) {       // 打完一词，停顿后开始删
      delay = 1400; deleting = true; ci = word.length;
    } else if (deleting && ci < 0) {           // 删完，切换下一词
      deleting = false; ci = 0; wi++; delay = 320;
    }
    typingTimer = setTimeout(typeLoop, delay);
  }
  function restartTyping() {
    clearTimeout(typingTimer);
    loadWords(); wi = 0; ci = 0; deleting = false;
    typeLoop();
  }
  restartTyping();
  // 语言切换时重载词库（额外监听，不影响 i18n 原有逻辑）
  const langBtn = document.getElementById('lang-toggle');
  if (langBtn) langBtn.addEventListener('click', () => setTimeout(restartTyping, 0));
}

// —— 3. 卡片滚动渐入（IntersectionObserver；先加 .reveal-init 保证脚本没跑时默认可见）——
const revealTargets = document.querySelectorAll(
  '.timeline-item, .project-card, .trait-card, .plan-card, .about-content, .contact-item'
);
if (revealTargets.length && 'IntersectionObserver' in window) {
  const revealIO = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry, idx) => {
      if (entry.isIntersecting) {
        // 依次上浮，产生错落节奏
        entry.target.style.transitionDelay = (idx * 60) + 'ms';
        entry.target.classList.add('revealed');
        obs.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' });

  revealTargets.forEach(el => {
    el.classList.add('reveal-init'); // 此刻才隐藏；若脚本未执行则元素保持默认可见
    revealIO.observe(el);
  });
}

// —— 4. 原生 Canvas 彩带（Confetti）——
const confettiCanvas = document.getElementById('confetti-canvas');
let confettiCtx = null, confettiPieces = [], confettiRAF = null;
if (confettiCanvas) {
  confettiCtx = confettiCanvas.getContext('2d');
  function sizeConfetti() {
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  sizeConfetti();
  window.addEventListener('resize', sizeConfetti);
}
function fireConfetti(x, y) {
  if (!confettiCtx) return;
  const colors = ['#73B894', '#5A9B78', '#E08A5B', '#A78BC4', '#8CC63F', '#E0A800'];
  for (let i = 0; i < 90; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 8 + 3;
    confettiPieces.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 4,
      size: Math.random() * 7 + 4,
      color: colors[Math.floor(Math.random() * colors.length)],
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      life: 1
    });
  }
  if (!confettiRAF) confettiRAF = requestAnimationFrame(renderConfetti);
}
function renderConfetti() {
  confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
  confettiPieces.forEach(p => {
    p.vy += 0.22;            // 重力
    p.x += p.vx; p.y += p.vy;
    p.vx *= 0.99;
    p.rot += p.vr;
    p.life -= 0.012;
    confettiCtx.save();
    confettiCtx.translate(p.x, p.y);
    confettiCtx.rotate(p.rot);
    confettiCtx.globalAlpha = Math.max(0, p.life);
    confettiCtx.fillStyle = p.color;
    confettiCtx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
    confettiCtx.restore();
  });
  confettiPieces = confettiPieces.filter(p => p.life > 0 && p.y < confettiCanvas.height + 40);
  if (confettiPieces.length) {
    confettiRAF = requestAnimationFrame(renderConfetti);
  } else {
    confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    confettiRAF = null;
  }
}

// —— 5. 毛玻璃 Toast ——
const toastEl = document.getElementById('toast');
let toastTimer = null;
function showToast(msg) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}
function t(key, fallback) {
  return (translations[currentLang] && translations[currentLang][key]) || fallback;
}

// —— 6. 复制邮箱：剪贴板 + 彩带 + Toast ——
document.querySelectorAll('.copy-btn').forEach((copyBtn) => {
  copyBtn.addEventListener('click', async (e) => {
    const text = copyBtn.getAttribute('data-copy');
    let ok = false;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        ok = true;
      } else {
        // 降级：临时 textarea + execCommand
        const ta = document.createElement('textarea');
        ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
        document.body.appendChild(ta); ta.select();
        ok = document.execCommand('copy');
        document.body.removeChild(ta);
      }
    } catch (_) { ok = false; }
    fireConfetti(e.clientX, e.clientY);
    showToast(ok ? t('contact.copied', '已复制 ✓') : t('contact.copyFail', '复制失败'));
  });
});

// —— 7. 打招呼按钮：彩带 + Toast ——
const helloBtn = document.getElementById('helloBtn');
if (helloBtn) {
  helloBtn.addEventListener('click', (e) => {
    const rect = helloBtn.getBoundingClientRect();
    fireConfetti(rect.left + rect.width / 2, rect.top + rect.height / 2);
    showToast(t('contact.helloToast', '很高兴认识你！'));
  });
}

// —— 8. 联系方式条：点击时"弹一下"（每次点击重新触发动画） ——
document.querySelectorAll('.contact-item').forEach((item) => {
  item.addEventListener('click', (e) => {
    // 点击内部的复制按钮时不触发整条弹跳，避免动画叠加
    if (e.target.closest('.copy-btn')) return;
    item.classList.remove('pop');
    // 强制回流，让 remove/add 之间动画能重新播放
    void item.offsetWidth;
    item.classList.add('pop');
  });
  item.addEventListener('animationend', () => item.classList.remove('pop'));
});
