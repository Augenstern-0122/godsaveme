/* =========================================================================
 * 自定义光标拖尾 —— TextCursor (react-three/drei) 原生 JS 复刻版
 * 仅供 index-neo.html 使用（新丑风 · 红苹果）
 *
 * 参数对应关系：
 *   text="🍎"（SVG 手绘红苹果）  spacing=80   maxPoints=10
 *   removalInterval=20ms          exitDuration=0.3s
 *   followMouseDirection          randomFloat
 *
 * 行为说明：
 *   - 鼠标每移动 80px 生成一颗苹果
 *   - 达到 10 颗上限后，每 20ms 淘汰最老的一颗（0.3s 淡出缩小）
 *   - 鼠标静止超过 250ms，拖尾自动清空，不留残影
 *   - 苹果朝向跟随鼠标运动方向旋转；每颗随机轻微浮动
 *   - 硬投影颜色在四种碰撞色中轮换
 * ========================================================================= */
(function () {
  'use strict';

  const layer = document.getElementById('neo-cursor-layer');
  // 非新丑风页面（无该层）时不运行，保证不影响经典版 index.html
  if (!layer) return;

  // ---- 可调参数（对应原组件） ----
  const SPACING = 80;            // spacing：相邻符号间距(px)
  const MAX_POINTS = 10;         // maxPoints：最大同时存在数量
  const REMOVAL_INTERVAL = 20;   // removalInterval：淘汰间隔(ms)
  const EXIT_DURATION = 300;     // exitDuration：淡出时长(ms)
  const IDLE_CLEAR = 250;        // 鼠标静止多久后开始清空(ms)
  const SIZE = 30;               // 苹果渲染尺寸(px)

  // 碰撞色轮换（新丑风四色）
  const SHADOW_COLORS = ['#A3E635', '#FDE047', '#38BDF8', '#C084FC'];

  // ---- 状态 ----
  const queue = [];              // 已生成但未退场的元素（FIFO）
  let colorIdx = 0;
  let lastX = null, lastY = null;
  let lastMoveAt = 0;
  let prevX = null, prevY = null;

  // 硬边红苹果 SVG（粗黑描边 + 红果身 + 绿叶子 + 棕果柄）
  const APPLE_SVG =
    '<svg viewBox="0 0 48 48" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M24 14 C24 14 25 8 22 6 C19 4 12 6 12 12 C12 18 18 25 24 34 ' +
    'C30 25 36 18 36 12 C36 6 29 4 26 6 C23 8 24 14 24 14 Z" ' +
    'fill="#FF3B30" stroke="#111111" stroke-width="3" stroke-linejoin="round"/>' +
    '<path d="M24 13 C24 10 25 7 27 5" fill="none" stroke="#8B5A2B" ' +
    'stroke-width="3" stroke-linecap="round"/>' +
    '<path d="M27 6 C31 3 36 4 37 8 C33 10 29 10 27 6 Z" fill="#22C55E" ' +
    'stroke="#111111" stroke-width="2.5" stroke-linejoin="round"/>' +
    '</svg>';

  function spawn(x, y, angle) {
    const el = document.createElement('div');
    el.className = 'neo-cursor-item';
    el.innerHTML = APPLE_SVG;

    // 定位 / 方向 / 硬投影色 / 随机浮动节奏
    el.style.setProperty('--x', x + 'px');
    el.style.setProperty('--y', y + 'px');
    el.style.setProperty('--rot', angle + 'deg');
    el.style.setProperty('--shadow', SHADOW_COLORS[colorIdx % SHADOW_COLORS.length]);
    el.style.setProperty('--fd', (0.55 + Math.random() * 0.5).toFixed(2) + 's');
    colorIdx++;

    layer.appendChild(el);
    queue.push(el);
  }

  function removeOldest() {
    const el = queue.shift();
    if (!el) return;
    el.classList.add('exiting');
    // 淡出动画结束（或超时兜底）后移除 DOM
    setTimeout(() => { if (el.parentNode) el.parentNode.removeChild(el); }, EXIT_DURATION);
  }

  // 每 removalInterval 检查一次：
  // 1) 超过上限 → 淘汰最老（维持拖尾长度）
  // 2) 鼠标静止 → 逐步清空，不留残影
  setInterval(() => {
    if (queue.length > MAX_POINTS) {
      removeOldest();
    } else if (queue.length > 0 && Date.now() - lastMoveAt > IDLE_CLEAR) {
      removeOldest();
    }
  }, REMOVAL_INTERVAL);

  // 鼠标移动：按间距生成苹果，方向跟随移动角度（followMouseDirection）
  window.addEventListener('mousemove', (e) => {
    const x = e.clientX;
    const y = e.clientY;
    lastMoveAt = Date.now();

    if (lastX === null) {
      lastX = x; lastY = y;
      prevX = x; prevY = y;
      return;
    }

    const dx = x - lastX;
    const dy = y - lastY;
    const dist = Math.hypot(dx, dy);

    // 到达间距阈值 → 生成一颗；朝向 = 两点连线方向
    if (dist >= SPACING) {
      const angle = (Math.atan2(y - prevY, x - prevX) * 180) / Math.PI;
      spawn(x, y, angle);
      lastX = x; lastY = y;
    }
    prevX = x; prevY = y;
  });

  // 离开页面时清掉所有残留
  document.addEventListener('mouseleave', () => {
    while (queue.length) removeOldest();
  });
})();
