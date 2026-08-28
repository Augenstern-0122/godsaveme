/* =========================================================================
 * 点击种苹果 —— 互动彩蛋（纯 JS + 动态注入 CSS，独立运行）
 * 仅供 index.html（新丑风）使用，不影响任何现有功能
 *
 * 功能：
 *   - 点击/触摸页面空白处（非链接/按钮）→ 在点击位置种一颗苹果
 *   - 苹果从点击处弹起 60-80px 并旋转 360° → 自然下落 → 落地轻弹 1-2 次
 *   - 带一条半透明彩色细线轨迹（碰撞色轮换）
 *   - 右下角计数："🍎 已种 X 颗"；第 5/10/15 颗有彩蛋文案，2 秒后消失
 *   - 最多 30 颗，超出移除最早一颗
 *   - 兼容鼠标与触摸（统一走 click 事件）
 * ========================================================================= */
(function () {
  'use strict';

  // ---------- 动态注入样式（不动 neo-style.css） ----------
  var style = document.createElement('style');
  style.textContent =
    '#apple-plant-layer{' +
      'position:fixed;inset:0;pointer-events:none;z-index:9997;overflow:hidden;' +
    '}' +
    '.apple-plant{' +
      'position:fixed;left:0;top:0;font-size:26px;line-height:1;' +
      'transform:translate(-50%,-50%);pointer-events:none;' +
      'will-change:transform,opacity;' +
    '}' +
    '.apple-trail{' +
      'position:fixed;width:3px;height:70px;border-radius:2px;' +
      'background:linear-gradient(to top,transparent,var(--tc,#A3E635));' +
      'transform-origin:bottom center;pointer-events:none;' +
      'will-change:transform,opacity;' +
    '}' +
    '#apple-counter{' +
      'position:fixed;right:12px;bottom:16px;z-index:9999;' +
      'padding:8px 14px;background:#FFFDF0;border:2px solid #111;' +
      'box-shadow:3px 3px 0 0 #111;font-size:14px;font-weight:800;color:#111;' +
      'font-family:"Space Grotesk","Microsoft YaHei",sans-serif;' +
      'opacity:0;transform:translateY(8px);pointer-events:none;' +
      'transition:opacity .25s,transform .25s;' +
    '}' +
    '#apple-counter.show{opacity:1;transform:translateY(0);}' +
    '.apple-hint{' +
      'position:fixed;right:12px;bottom:64px;z-index:9999;' +
      'padding:7px 13px;background:#FFFDF0;border:2px solid #111;' +
      'box-shadow:3px 3px 0 0 #111;font-size:12px;font-weight:800;color:#111;' +
      'font-family:"Space Grotesk","Microsoft YaHei",sans-serif;' +
      'transform:rotate(-2deg);pointer-events:none;' +
      'transition:opacity .4s,transform .4s;' +
    '}' +
    '.apple-hint.hide{opacity:0;transform:rotate(-2deg) translateY(6px);}';
  document.head.appendChild(style);

  // ---------- 层（追加到 body，不缩放的全屏层） ----------
  var layer = document.createElement('div');
  layer.id = 'apple-plant-layer';
  document.body.appendChild(layer);

  var counter = document.createElement('div');
  counter.id = 'apple-counter';
  document.body.appendChild(counter);

  // 小提醒贴纸："点击空白处有惊喜"（首次点出苹果后自动隐藏）
  var hint = document.createElement('div');
  hint.className = 'apple-hint';
  hint.textContent = '💡 点击空白处有惊喜';
  document.body.appendChild(hint);

  // ---------- 参数 ----------
  var MAX = 30;                    // 最多 30 颗，超出移除最早
  var TRAIL_HEIGHT = 70;           // 轨迹长度（与最大弹起高度匹配）
  var DURATION = 900;              // 苹果动画时长 ms
  var count = 0;
  var planted = [];                // 当前存在的苹果元素（FIFO）
  var colors = ['#A3E635', '#FDE047', '#38BDF8', '#C084FC', '#FB7FB4'];
  var hideTimer = null;

  // ---------- 排除：点击链接/按钮/可交互元素不种苹果 ----------
  function isInteractive(target) {
    return !!target.closest(
      'a, button, [role="button"], .lightbox, .copy-btn, .hello-btn, ' +
      '.project-play-btn, .nav-item, .tag, .stack-card, .skill-card, ' +
      '.cert-photo, .project-real-photo, .toast'
    );
  }

  // ---------- 种一颗苹果 ----------
  function plant(x, y) {
    // 首次种出苹果后，隐藏"点击空白处有惊喜"提示
    if (hint && !hint.classList.contains('hide')) hint.classList.add('hide');

    // 性能限制：超过 30 颗移除最早一颗
    if (planted.length >= MAX) {
      var oldest = planted.shift();
      if (oldest) oldest.remove();
    }

    // 苹果本体（emoji，保持与红苹果光标一致的红苹果形象）
    var apple = document.createElement('div');
    apple.className = 'apple-plant';
    apple.textContent = '🍎';
    apple.style.left = x + 'px';
    apple.style.top = y + 'px';
    layer.appendChild(apple);
    planted.push(apple);

    // 半透明彩色轨迹（碰撞色轮换）
    var color = colors[count % colors.length];
    var trail = document.createElement('div');
    trail.className = 'apple-trail';
    trail.style.left = x + 'px';
    trail.style.top = y + 'px';
    trail.style.setProperty('--tc', color);
    layer.appendChild(trail);

    // 弹起高度：60-80px 随机
    var rise = 60 + Math.random() * 20;

    // 苹果动画：弹起+旋转360° → 下落 → 弹跳 1-2 次
    var anim = apple.animate([
      { transform: 'translate(-50%,-50%) translate(0,0) rotate(0deg)', offset: 0 },
      { transform: 'translate(-50%,-50%) translate(0,' + (-rise) + 'px) rotate(360deg)', offset: 0.5 },
      { transform: 'translate(-50%,-50%) translate(0,0) rotate(360deg)', offset: 0.72 },
      { transform: 'translate(-50%,-50%) translate(0,' + (-rise * 0.18) + 'px) rotate(360deg)', offset: 0.84 },
      { transform: 'translate(-50%,-50%) translate(0,0) rotate(360deg)', offset: 0.93 },
      { transform: 'translate(-50%,-50%) translate(0,' + (-rise * 0.08) + 'px) rotate(360deg)', offset: 1 }
    ], { duration: DURATION, easing: 'cubic-bezier(.33,.11,.32,.9)' });
    anim.onfinish = function () {
      apple.style.transition = 'opacity .4s';
      apple.style.opacity = '0';
      setTimeout(function () { apple.remove(); }, 400);
    };

    // 轨迹动画：从点击点向上展开并淡出
    trail.animate([
      { transform: 'translate(-50%,-100%) scaleY(0.15)', opacity: 0.1, offset: 0 },
      { transform: 'translate(-50%,-100%) scaleY(1)', opacity: 0.75, offset: 0.5 },
      { transform: 'translate(-50%,-100%) scaleY(1)', opacity: 0, offset: 1 }
    ], { duration: DURATION, easing: 'ease-out' }).onfinish = function () {
      if (trail.parentNode) trail.parentNode.removeChild(trail);
    };

    // ---------- 计数反馈（右下角） ----------
    count++;
    showCounter();
  }

  function showCounter() {
    var text = '🍎 已种 ' + count + ' 颗';
    if (count === 5) text = '🌱 种子已发芽';
    else if (count === 10) text = '🌳 像一片小果园';
    else if (count === 15) text = '🖼️ 你正在创造风景';
    else if (count === 100) text = '🏆 恭喜你成为苹果庄园主！';
    counter.textContent = text;
    counter.classList.add('show');
    clearTimeout(hideTimer);
    hideTimer = setTimeout(function () {
      counter.classList.remove('show');
    }, 2000);                       // 每句显示 2 秒
  }

  // ---------- 事件：鼠标 + 触摸统一走 click ----------
  document.addEventListener('click', function (e) {
    if (isInteractive(e.target)) return;
    plant(e.clientX, e.clientY);
  });
})();
