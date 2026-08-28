/* =========================================================================
 * 移动端等比缩放 —— 页面宽度撑满手机屏幕，可上下滚动
 * 仅供 index.html（新丑风）使用
 *
 * 逻辑：
 *   - 仅当设备视口 < 769px 时生效（桌面完全不受影响）
 *   - scale = 手机屏宽 / 1180（设计基准宽度），整个页面等比缩小
 *   - 页面宽度正好铺满屏幕（左右无空隙、无背景色露出）
 *   - 高度按比例自动：内容多高就多高，超出部分正常上下滚动
 *   - body 点状背景同步缩小，保持与页面同样的疏密比例
 *   - 桌面保持原样
 * ========================================================================= */
(function () {
  'use strict';

  // 桌面视口直接跳过：视口 ≥ 1180（真正的电脑大屏）不缩放。
  // 注意：不用 matchMedia / device-width 判断（微信内置浏览器 X5 内核
  // 会把页面当"桌面"渲染，device-width 伪造成 980，matchMedia 判断会出错），
  // 直接看实际 CSS 像素宽度最可靠——任何 <1180 的视口都缩放铺满。
  if (window.innerWidth >= 1180) return;

  var DESIGN_WIDTH = 1180;          // 设计基准宽度
  var page = document.getElementById('page');
  if (!page) return;

  var body = document.body;

  function apply() {
    // 先加 mobile-zoom 类（让 #page/.section min-height auto 生效，
    // 页面总高 = 内容自然总高，不被 100vh 撑成多屏）
    body.classList.add('mobile-zoom');

    var scale = Math.min(1, window.innerWidth / DESIGN_WIDTH);
    if (scale >= 1) return;

    page.style.transformOrigin = '0 0';
    page.style.transform = 'scale(' + scale + ')';
    // 关键：强制 #page layout 宽度 = 1180px（覆盖 CSS width:100%），
    // 否则缩放基准变成 body 360px，#page 视觉只占屏幕 30%，内容溢出散乱
    page.style.width = DESIGN_WIDTH + 'px';
    page.style.margin = '0';

    // body 高度 = 缩放后页面总高 → 可正常滚动看完整个页面
    body.style.height = page.getBoundingClientRect().height + 'px';
    body.style.overflow = '';        // 允许滚动（不锁死）

    // 点状背景：间距固定 20px（与电脑版一致，保证"间距感"）
    // 点本身大小在 .mobile-zoom body CSS 里覆盖为 0.8px（缩小一半）
    body.style.backgroundSize = '20px 20px';
  }

  apply();
  window.addEventListener('resize', apply);
  window.addEventListener('orientationchange', apply);
})();