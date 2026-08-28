/* =========================================================================
 * 点击火花 —— ClickSpark (reactbits) 原生 JS 复刻版
 * 仅供 index-neo.html 使用（新丑风）
 *
 * 参数对应关系：
 *   sparkColor="#FF3B30"（与红苹果光标同色）
 *   sparkSize=32   sparkRadius=70   sparkCount=8   duration=400ms
 *
 * 行为说明：
 *   - 点击页面任意位置，从点击点向四周迸发 8 颗红色四角星火花
 *   - 火花沿 8 个方向（带随机抖动）飞散约 70px，400ms 内缩小淡出
 *   - pointer-events: none，完全不干扰页面原有交互
 * ========================================================================= */
(function () {
  'use strict';

  const layer = document.getElementById('click-spark-layer');
  // 非新丑风页面（无该层）时不运行，保证不影响经典版 index.html
  if (!layer) return;

  // ---- 可调参数（对应原组件） ----
  const SPARK_COLOR = '#FF3B30';   // sparkColor：火花颜色
  const SPARK_SIZE = 32;           // sparkSize：火花尺寸(px)
  const SPARK_RADIUS = 70;         // sparkRadius：飞散半径(px)
  const SPARK_COUNT = 8;           // sparkCount：每次点击的火花数量
  const DURATION = 400;            // duration：动画时长(ms)

  // 四角星（sparkle）SVG，硬边新丑风
  const SPARK_SVG =
    '<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M12 0 C12.8 7.2 16.8 11.2 24 12 C16.8 12.8 12.8 16.8 12 24 ' +
    'C11.2 16.8 7.2 12.8 0 12 C7.2 11.2 11.2 7.2 12 0 Z" fill="' + SPARK_COLOR + '"/>' +
    '</svg>';

  document.addEventListener('click', (e) => {
    const x = e.clientX;
    const y = e.clientY;

    for (let i = 0; i < SPARK_COUNT; i++) {
      const el = document.createElement('div');
      el.className = 'click-spark';
      el.style.width = SPARK_SIZE + 'px';
      el.style.height = SPARK_SIZE + 'px';
      el.innerHTML = SPARK_SVG;

      // 方向：均分圆周 + 随机抖动；距离：半径附近随机（更自然）
      const angle = (i / SPARK_COUNT) * Math.PI * 2 + (Math.random() - 0.5) * 0.6;
      const dist = SPARK_RADIUS * (0.6 + Math.random() * 0.5);
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      const spin = (Math.random() - 0.5) * 200;   // 随机自旋

      layer.appendChild(el);

      // Web Animations API：从点击点向外飞散 + 缩小 + 淡出
      const anim = el.animate(
        [
          {
            transform: 'translate(' + x + 'px, ' + y + 'px) translate(-50%, -50%) ' +
                       'scale(1) rotate(0deg)',
            opacity: 1
          },
          {
            transform: 'translate(' + (x + dx) + 'px, ' + (y + dy) + 'px) translate(-50%, -50%) ' +
                       'scale(0.15) rotate(' + spin + 'deg)',
            opacity: 0
          }
        ],
        { duration: DURATION, easing: 'cubic-bezier(0.15, 0.6, 0.35, 1)' }
      );
      anim.onfinish = () => { if (el.parentNode) el.parentNode.removeChild(el); };
    }
  });
})();
