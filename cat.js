(function () {
  'use strict';

  const ROOT_ID = '__desktop_bookmarklet_cat_root__';
  const STYLE_ID = '__desktop_bookmarklet_cat_style__';

  // すでに起動中なら削除して終了（ブックマークレットを押すたびに ON / OFF 切り替え）
  const existingRoot = document.getElementById(ROOT_ID);
  if (existingRoot) {
    existingRoot.remove();
    const existingStyle = document.getElementById(STYLE_ID);
    if (existingStyle) existingStyle.remove();
    if (window.__desktopCatCleanup) {
      window.__desktopCatCleanup();
      delete window.__desktopCatCleanup;
    }
    return;
  }

  // 1. 他サイトのCSS干渉を防ぐための独立スタイル注入
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = `
    #${ROOT_ID} {
      position: fixed;
      inset: 0;
      pointer-events: none;
      z-index: 2147483647;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #${ROOT_ID} * {
      box-sizing: border-box;
    }
    .__bm_cat_actor__ {
      position: fixed;
      left: 0;
      top: 0;
      width: 44px;
      height: 36px;
      pointer-events: auto;
      cursor: grab;
      user-select: none;
      transform-origin: center bottom;
      will-change: transform;
      filter: drop-shadow(0 3px 4px rgba(0,0,0,0.22));
    }
    .__bm_cat_actor__:active {
      cursor: grabbing;
    }
    .__bm_cat_bubble__ {
      position: fixed;
      background: #ffffff;
      color: #333333;
      border: 2px solid #333333;
      border-radius: 12px;
      padding: 3px 8px;
      font-size: 12px;
      font-weight: bold;
      white-space: nowrap;
      pointer-events: none;
      opacity: 0;
      transition: opacity 0.2s ease, transform 0.2s ease;
      box-shadow: 0 2px 6px rgba(0,0,0,0.15);
    }
    .__bm_cat_bubble__.show {
      opacity: 1;
    }
    .__bm_cat_yarn__ {
      position: fixed;
      left: 0;
      top: 0;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #ff7b9c, #d93860);
      border: 2px solid #8a1c38;
      box-shadow: 0 3px 6px rgba(0,0,0,0.25);
      pointer-events: auto;
      cursor: pointer;
      will-change: transform;
    }
    .__bm_cat_yarn__::after {
      content: "";
      position: absolute;
      inset: 3px;
      border-radius: 50%;
      border: 1.5px dashed rgba(255,255,255,0.65);
    }
    .__bm_cat_hud__ {
      position: fixed;
      right: 14px;
      bottom: 14px;
      display: flex;
      gap: 6px;
      pointer-events: auto;
      background: rgba(255, 255, 255, 0.92);
      border: 1.5px solid #333;
      border-radius: 999px;
      padding: 4px 10px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      font-size: 12px;
      align-items: center;
    }
    .__bm_cat_hud__ button {
      all: unset;
      cursor: pointer;
      padding: 3px 7px;
      border-radius: 999px;
      font-weight: 600;
      color: #333;
      background: #f2f2f2;
      transition: background 0.15s;
    }
    .__bm_cat_hud__ button:hover {
      background: #ffe0e8;
    }
  `;
  document.head.appendChild(style);

  // 2. ルートコンテナとキャラクターSVGの生成
  const root = document.createElement('div');
  root.id = ROOT_ID;

  const catEl = document.createElement('div');
  catEl.className = '__bm_cat_actor__';
  catEl.title = 'クリックでなでる / ドラッグで持ち上げる';
  catEl.innerHTML = `
    <svg viewBox="0 0 64 52" width="44" height="36" style="overflow:visible; display:block;">
      <!-- しっぽ -->
      <path class="cat-tail" d="M 14 36 Q 2 28 6 16" fill="none" stroke="#333" stroke-width="5" stroke-linecap="round"/>
      <!-- 後ろ足 -->
      <ellipse class="leg-bl" cx="20" cy="44" rx="4.5" ry="5" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <ellipse class="leg-br" cx="27" cy="44" rx="4.5" ry="5" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <!-- 体 -->
      <rect x="14" y="24" width="32" height="20" rx="10" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <!-- ぶち模様 -->
      <ellipse cx="25" cy="29" rx="6" ry="4" fill="#444"/>
      <!-- 前足 -->
      <ellipse class="leg-fl" cx="37" cy="44" rx="4.5" ry="5" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <ellipse class="leg-fr" cx="43" cy="44" rx="4.5" ry="5" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <!-- 頭 -->
      <circle cx="44" cy="22" r="13" fill="#fff" stroke="#333" stroke-width="2.5"/>
      <!-- 耳 -->
      <polygon points="34,13 36,3 43,10" fill="#444" stroke="#333" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="46,10 53,3 54,13" fill="#fff" stroke="#333" stroke-width="2" stroke-linejoin="round"/>
      <!-- 目 -->
      <circle class="eye-l" cx="41" cy="21" r="2" fill="#333"/>
      <circle class="eye-r" cx="50" cy="21" r="2" fill="#333"/>
      <!-- 鼻・口 -->
      <polygon points="45,24 47,24 46,26" fill="#ff8da1"/>
      <path d="M 43 27 Q 46 29 46 26 Q 46 29 49 27" fill="none" stroke="#333" stroke-width="1.5" stroke-linecap="round"/>
      <!-- ひげ -->
      <line x1="32" y1="22" x2="37" y2="23" stroke="#333" stroke-width="1.2"/>
      <line x1="32" y1="25" x2="37" y2="25" stroke="#333" stroke-width="1.2"/>
      <line x1="53" y1="23" x2="58" y2="22" stroke="#333" stroke-width="1.2"/>
      <line x1="53" y1="25" x2="58" y2="25" stroke="#333" stroke-width="1.2"/>
    </svg>
  `;

  const bubbleEl = document.createElement('div');
  bubbleEl.className = '__bm_cat_bubble__';

  // ミニ操作バー（毛糸玉を投げる / 消す）
  const hudEl = document.createElement('div');
  hudEl.className = '__bm_cat_hud__';
  hudEl.innerHTML = `
    <span>🐾</span>
    <button type="button" data-act="yarn">🧶 毛糸玉</button>
    <button type="button" data-act="jump">⬆️ ジャンプ</button>
    <button type="button" data-act="close">✕</button>
  `;

  root.appendChild(catEl);
  root.appendChild(bubbleEl);
  root.appendChild(hudEl);
  document.body.appendChild(root);

  // 3. 汎用Webサイト用のUI足場スキャナ
  let platforms = [];
  function scanUiPlatforms() {
    const found = [];
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 画面下端は常に地面
    found.push({ left: -200, right: vw + 200, top: vh, bottom: vh + 100, isWall: false });

    // 一般的なUI要素・カード・画像・入力欄などをスキャン
    const candidates = document.querySelectorAll(
      'button, [role="button"], a, input, select, textarea, img, video, header, nav, article, section, aside, table, pre, blockquote, [class*="card"], [class*="btn"], [class*="box"], [class*="panel"], [class*="header"], [class*="nav"]'
    );

    for (let i = 0; i < candidates.length; i++) {
      const el = candidates[i];
      if (root.contains(el)) continue;

      const rect = el.getBoundingClientRect();
      // 画面外や極端に小さい/大きすぎる要素は除外
      if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) continue;
      if (rect.width < 28 || rect.height < 16) continue;
      if (rect.width > vw * 0.95 && rect.height > vh * 0.85) continue;

      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.2) continue;

      // divやsectionなどは背景色か枠線がある場合のみ「箱」として足場化
      const tag = el.tagName.toLowerCase();
      if (tag === 'section' || tag === 'article' || tag === 'aside' || tag === 'a') {
        const hasBg = style.backgroundColor && style.backgroundColor !== 'rgba(0, 0, 0, 0)' && style.backgroundColor !== 'transparent';
        const hasBorder = parseFloat(style.borderTopWidth) > 0 || parseFloat(style.borderBottomWidth) > 0;
        if (!hasBg && !hasBorder && tag !== 'a') continue;
      }

      found.push({
        left: rect.left,
        right: rect.right,
        top: rect.top,
        bottom: rect.bottom,
        isWall: rect.height >= 26 && rect.width >= 30
      });
    }

    platforms = found;
  }

  // 4. 猫の物理・AIステート
  const cat = {
    x: window.innerWidth * 0.5,
    y: 80,
    vx: 0,
    vy: 0,
    w: 44,
    h: 36,
    dir: 1,         // 1: 右向き, -1: 左向き
    grounded: false,
    climbing: false,
    dragging: false,
    state: 'walk',  // 'walk' | 'idle' | 'sleep' | 'climb' | 'chase'
    stateTimer: 120,
    animFrame: 0
  };

  let yarn = null;
  let bubbleTimer = null;

  function say(text, duration = 1800) {
    bubbleEl.textContent = text;
    bubbleEl.classList.add('show');
    clearTimeout(bubbleTimer);
    bubbleTimer = setTimeout(() => {
      bubbleEl.classList.remove('show');
    }, duration);
  }

  function spawnYarn() {
    if (yarn && yarn.el) yarn.el.remove();
    const el = document.createElement('div');
    el.className = '__bm_cat_yarn__';
    root.appendChild(el);
    yarn = {
      el,
      x: Math.random() * (window.innerWidth - 100) + 50,
      y: 40,
      vx: (Math.random() - 0.5) * 8,
      vy: -2,
      r: 11
    };
    say('🧶 なんだあれ！');
  }

  // HUDボタン操作
  hudEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const act = btn.dataset.act;
    if (act === 'yarn') {
      spawnYarn();
    } else if (act === 'jump') {
      cat.vy = -10.5;
      cat.grounded = false;
      cat.climbing = false;
      say('ぴょん！');
    } else if (act === 'close') {
      document.getElementById(ROOT_ID)?.click();
      // トグル終了呼び出し
      const s = document.createElement('script');
      s.textContent = `document.getElementById('${ROOT_ID}')?.remove(); document.getElementById('${STYLE_ID}')?.remove();`;
      document.body.appendChild(s);
      s.remove();
      if (window.__desktopCatCleanup) window.__desktopCatCleanup();
    }
  });

  // ドラッグ＆なでなで操作
  let dragOffsetX = 0;
  let dragOffsetY = 0;
  let downPos = { x: 0, y: 0 };

  catEl.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    catEl.setPointerCapture(e.pointerId);
    cat.dragging = true;
    cat.grounded = false;
    cat.climbing = false;
    cat.vx = 0;
    cat.vy = 0;
    downPos = { x: e.clientX, y: e.clientY };
    dragOffsetX = e.clientX - cat.x;
    dragOffsetY = e.clientY - cat.y;
    say('にゃっ！？');
  });

  catEl.addEventListener('pointermove', (e) => {
    if (!cat.dragging) return;
    const prevX = cat.x;
    cat.x = e.clientX - dragOffsetX;
    cat.y = e.clientY - dragOffsetY;
    cat.vx = (cat.x - prevX) * 0.5;
  });

  catEl.addEventListener('pointerup', (e) => {
    if (!cat.dragging) return;
    cat.dragging = false;
    const moved = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    if (moved < 6) {
      // クリック（なでなで）
      cat.vy = -4.5;
      say(['ごろごろ…💕', 'にゃ〜ん♪', 'なでなで好き…'][Math.floor(Math.random() * 3)]);
    }
  });

  // 5. メイン物理＆アニメーションループ
  const GRAVITY = 0.48;
  let scanCounter = 0;
  let rafId = null;

  const legFL = catEl.querySelector('.leg-fl');
  const legFR = catEl.querySelector('.leg-fr');
  const legBL = catEl.querySelector('.leg-bl');
  const legBR = catEl.querySelector('.leg-br');
  const tail = catEl.querySelector('.cat-tail');

  function step() {
    scanCounter++;
    if (scanCounter % 30 === 1) {
      scanUiPlatforms();
    }

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // --- 毛糸玉の物理更新 ---
    if (yarn) {
      yarn.vy += GRAVITY * 0.85;
      yarn.x += yarn.vx;
      yarn.y += yarn.vy;
      yarn.vx *= 0.992;

      if (yarn.x < yarn.r) { yarn.x = yarn.r; yarn.vx *= -0.75; }
      if (yarn.x > vw - yarn.r) { yarn.x = vw - yarn.r; yarn.vx *= -0.75; }

      // 足場とのバウンド
      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        if (
          yarn.vy > 0 &&
          yarn.x >= p.left &&
          yarn.x <= p.right &&
          yarn.y + yarn.r >= p.top &&
          yarn.y + yarn.r - yarn.vy <= p.top + 10
        ) {
          yarn.y = p.top - yarn.r;
          yarn.vy *= -0.62;
          yarn.vx *= 0.92;
          if (Math.abs(yarn.vy) < 1.2) yarn.vy = 0;
        }
      }

      yarn.el.style.transform = `translate3d(${yarn.x - yarn.r}px, ${yarn.y - yarn.r}px, 0) rotate(${yarn.x * 4}deg)`;
    }

    // --- 猫のAI・物理更新 ---
    if (!cat.dragging) {
      // 毛糸玉があるときは追いかける
      if (yarn) {
        cat.state = 'chase';
        const dx = yarn.x - (cat.x + cat.w * 0.5);
        cat.dir = dx >= 0 ? 1 : -1;
        cat.vx = cat.dir * 3.1;

        // 毛糸玉にタッチしたら弾き飛ばす
        if (Math.hypot(dx, yarn.y - (cat.y + cat.h * 0.5)) < 32) {
          yarn.vx = cat.dir * (5 + Math.random() * 4);
          yarn.vy = -6 - Math.random() * 3;
          say('えいっ！🐾');
        }
      } else {
        cat.stateTimer--;
        if (cat.stateTimer <= 0 && cat.grounded) {
          const r = Math.random();
          if (r < 0.55) {
            cat.state = 'walk';
            cat.dir = Math.random() < 0.5 ? 1 : -1;
            cat.stateTimer = 90 + Math.floor(Math.random() * 140);
          } else if (r < 0.85) {
            cat.state = 'idle';
            cat.vx = 0;
            cat.stateTimer = 60 + Math.floor(Math.random() * 100);
          } else {
            cat.state = 'sleep';
            cat.vx = 0;
            cat.stateTimer = 180 + Math.floor(Math.random() * 180);
            say('zzZ…');
          }
        }

        if (cat.state === 'walk') {
          cat.vx = cat.dir * 1.6;
          // 気まぐれジャンプ
          if (cat.grounded && Math.random() < 0.008) {
            cat.vy = -9.5;
            cat.grounded = false;
          }
        }
      }

      // 画面端での折り返し
      if (cat.x <= 4) {
        cat.x = 4;
        cat.dir = 1;
      } else if (cat.x + cat.w >= vw - 4) {
        cat.x = vw - 4 - cat.w;
        cat.dir = -1;
      }

      // 壁登り判定
      cat.climbing = false;
      if (cat.state === 'walk' || cat.state === 'chase') {
        for (let i = 0; i < platforms.length; i++) {
          const p = platforms[i];
          if (!p.isWall) continue;
          const catBottom = cat.y + cat.h;
          const catTop = cat.y;
          if (catBottom > p.top + 6 && catTop < p.bottom - 4) {
            // 右向きで左壁に接触 or 左向きで右壁に接触
            if (cat.dir === 1 && Math.abs((cat.x + cat.w) - p.left) < 5) {
              cat.climbing = true;
              cat.vy = -2.2;
              break;
            }
            if (cat.dir === -1 && Math.abs(cat.x - p.right) < 5) {
              cat.climbing = true;
              cat.vy = -2.2;
              break;
            }
          }
        }
      }

      if (!cat.climbing) {
        cat.vy += GRAVITY;
      }

      const prevBottom = cat.y + cat.h;
      cat.x += cat.vx;
      cat.y += cat.vy;

      // 床への着地判定
      cat.grounded = false;
      if (cat.vy >= 0) {
        const footX = cat.x + cat.w * 0.5;
        const nextBottom = cat.y + cat.h;
        for (let i = 0; i < platforms.length; i++) {
          const p = platforms[i];
          if (
            footX >= p.left &&
            footX <= p.right &&
            prevBottom <= p.top + 8 &&
            nextBottom >= p.top
          ) {
            cat.y = p.top - cat.h;
            cat.vy = 0;
            cat.grounded = true;
            break;
          }
        }
      }
    }

    // --- 描画＆アニメーション更新 ---
    cat.animFrame += Math.abs(cat.vx) * 0.18 + 0.06;
    const swing = (cat.grounded && Math.abs(cat.vx) > 0.2) ? Math.sin(cat.animFrame * 3) * 3 : 0;
    legFL.setAttribute('cy', 44 + swing);
    legFR.setAttribute('cy', 44 - swing);
    legBL.setAttribute('cy', 44 - swing);
    legBR.setAttribute('cy', 44 + swing);

    const tailSway = Math.sin(cat.animFrame * 1.5) * 4;
    tail.setAttribute('d', `M 14 36 Q ${2 + tailSway} 28 ${6 - tailSway} 16`);

    const climbTilt = cat.climbing ? (cat.dir === 1 ? -75 : 75) : 0;
    catEl.style.transform = `translate3d(${cat.x}px, ${cat.y}px, 0) scaleX(${cat.dir}) rotate(${climbTilt}deg)`;

    // 吹き出し位置追従
    bubbleEl.style.left = `${Math.min(vw - 120, Math.max(8, cat.x))}px`;
    bubbleEl.style.top = `${Math.max(8, cat.y - 28)}px`;

    rafId = requestAnimationFrame(step);
  }

  scanUiPlatforms();
  say('にゃー！（お邪魔します🐾）', 2200);
  rafId = requestAnimationFrame(step);

  // クリーンアップ関数登録
  window.__desktopCatCleanup = function () {
    if (rafId) cancelAnimationFrame(rafId);
  };
})();
