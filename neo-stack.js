/* =========================================================================
 * 特质堆叠卡片 —— Stack (reactbits) 原生 JS 复刻版
 * 仅供 index.html（新丑风）「个人特质与兴趣」板块使用
 *
 * 参数对应关系：
 *   randomRotation=false   sendToBackOnClick=true
 *   sensitivity=200        autoplay / autoplayDelay=3000(用户选 3s) / pauseOnHover
 *
 * 行为说明：
 *   - 卡片完全叠放，只露出下缘硬边（像一叠纸）
 *   - 点击顶部卡片 → 滑到底部，露出下一张（sendToBackOnClick）
 *   - 桌面：鼠标悬停时顶卡随鼠标 3D 倾斜（sensitivity=200），悬停暂停自动轮换
 *   - 每 3 秒自动把顶卡送到底（autoplay），触屏设备同样生效
 * ========================================================================= */
(function () {
  'use strict';

  const wrap = document.getElementById('traitsStack');
  if (!wrap) return;
  const cards = Array.from(wrap.querySelectorAll('.stack-card'));
  const N = cards.length;
  if (N < 2) return;

  const AUTOPLAY_DELAY = 3000;   // autoplayDelay（用户选 3 秒）
  const SENSITIVITY = 200;       // sensitivity：数值越大，鼠标倾斜越轻微
  const MAX_TILT = 12;           // 顶卡最大 3D 倾斜角（deg）
  const LEAVE_MS = 340;          // 顶卡滑到底的动画时长

  let active = 0;                // 当前顶部卡片在数组中的下标
  let autoTimer = null;
  let animating = false;
  const isTouch = window.matchMedia && window.matchMedia('(hover: none)').matches;

  // 相对顶卡的位置：0=顶卡，1=第二张，……（环形）
  function relOf(i) { return (i - active + N) % N; }

  // 重排所有卡片的层叠与位置
  function applyStack() {
    cards.forEach((card, i) => {
      const rel = relOf(i);
      card.style.zIndex = String(N - rel);
      card.style.opacity = '1';
      card.classList.remove('stack-leave');
      if (rel === 0) {
        card.style.transform = 'perspective(620px) rotateX(0deg) rotateY(0deg)';
      } else {
        // 下层的卡片向右下错位、轻微旋转，露出硬边（间距大，层叠感强）
        const ox = rel * 16;
        const oy = rel * 24;
        const rot = (rel % 2 === 0 ? 1 : -1) * 1.5;
        card.style.transform =
          'translate(' + ox + 'px, ' + oy + 'px) rotate(' + rot + 'deg)';
      }
    });
  }

  // 点击顶卡 → 送到底部（sendToBackOnClick）
  function sendToBack() {
    if (animating) return;
    animating = true;
    const top = cards[active];
    top.classList.add('stack-leave');          // CSS 过渡：滑到底
    setTimeout(() => {
      active = (active + 1) % N;
      applyStack();
      animating = false;
    }, LEAVE_MS);
  }

  function startAuto() {
    if (autoTimer) return;
    autoTimer = setInterval(sendToBack, AUTOPLAY_DELAY);
  }
  function stopAuto() {
    if (autoTimer) { clearInterval(autoTimer); autoTimer = null; }
  }

  // 点击整叠卡片中的顶卡 → 翻卡（桌面/移动统一）
  wrap.addEventListener('click', (e) => {
    const card = e.target.closest('.stack-card');
    if (card && card === cards[active]) sendToBack();
  });

  if (isTouch) {
    // 触屏：无 hover，保持自动轮换 + 点击翻卡
    startAuto();
  } else {
    // 桌面：自动轮换 + 悬停暂停 + 鼠标 3D 倾斜
    startAuto();
    wrap.addEventListener('mouseenter', stopAuto);   // pauseOnHover
    wrap.addEventListener('mouseleave', startAuto);

    wrap.addEventListener('mousemove', (e) => {
      if (animating) return;
      const r = wrap.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5;   // -0.5 ~ 0.5
      const ny = (e.clientY - r.top) / r.height - 0.5;
      // sensitivity=200 对应满幅倾斜 MAX_TILT
      const rx = (-ny * MAX_TILT * 2).toFixed(2);
      const ry = (nx * MAX_TILT * 2).toFixed(2);
      cards[active].style.transform =
        'perspective(620px) rotateX(' + rx + 'deg) rotateY(' + ry + 'deg)';
    });
    wrap.addEventListener('mouseleave', () => {
      cards[active].style.transform =
        'perspective(620px) rotateX(0deg) rotateY(0deg)';
    });
  }

  applyStack();
})();
