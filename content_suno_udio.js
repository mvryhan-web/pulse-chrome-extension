(function () {
  'use strict';

  if (window.__pulseSunoUdioBridgeMounted) return;
  window.__pulseSunoUdioBridgeMounted = true;

  var host = String(window.location.hostname || '').toLowerCase();
  var platform = host.indexOf('udio') !== -1 ? 'udio' : 'suno';
  var platformLabel = platform === 'udio' ? 'Udio' : 'Suno';
  var utm = '?utm_source=' + platform + '_bridge&utm_medium=extension_overlay&utm_campaign=v110';
  var STORAGE_KEY = 'pulse_bridge_minimized_v1';

  function getRuntime() {
    if (typeof browser !== 'undefined' && browser.runtime) return browser.runtime;
    if (typeof chrome !== 'undefined' && chrome.runtime) return chrome.runtime;
    return null;
  }

  function storageGet(defaults, cb) {
    try {
      if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
        browser.storage.local.get(defaults).then(function (d) { cb(d || defaults); }, function () { cb(defaults); });
      } else if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.get(defaults, function (d) { cb(d || defaults); });
      } else {
        cb(defaults);
      }
    } catch (_) {
      cb(defaults);
    }
  }

  function storageSet(obj) {
    try {
      if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
        browser.storage.local.set(obj).catch(function () {});
      } else if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
        chrome.storage.local.set(obj);
      }
    } catch (_) {}
  }

  function detectTrackTitle() {
    var path = String(window.location.pathname || '');
    var isSongPage = /\/(song|songs|track)\//i.test(path);
    var raw = '';
    if (isSongPage) {
      var h1 = document.querySelector('h1');
      if (h1 && h1.textContent) raw = h1.textContent.trim();
    }
    if (!raw && document.title) {
      raw = String(document.title)
        .replace(/\s*\|\s*Suno.*$/i, '')
        .replace(/\s*-\s*Suno.*$/i, '')
        .replace(/\s*\|\s*Udio.*$/i, '')
        .replace(/\s*-\s*Udio.*$/i, '')
        .trim();
    }
    if (!raw || /^(suno|udio|home|create|explore|library|my music)$/i.test(raw)) {
      return '';
    }
    return raw.slice(0, 64);
  }

  var rootHost = document.createElement('div');
  rootHost.id = 'pulse-suno-udio-bridge-host';
  rootHost.style.position = 'fixed';
  rootHost.style.right = '18px';
  rootHost.style.bottom = '94px';
  rootHost.style.zIndex = '2147483000';
  rootHost.style.fontFamily = 'Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif';

  var shadow = rootHost.attachShadow ? rootHost.attachShadow({ mode: 'open' }) : rootHost;

  var style = document.createElement('style');
  style.textContent = [
    ':host { all: initial; font-family: Inter, -apple-system, BlinkMacSystemFont, Segoe UI, sans-serif; }',
    '.wrap { position: relative; display: flex; flex-direction: column; align-items: flex-end; gap: 10px; }',
    '.pill { display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px 9px 10px; border-radius: 999px; background: linear-gradient(135deg, #0D111A 0%, #141B29 100%); color: #F5F7FA; border: 1px solid rgba(0, 240, 118, 0.48); box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55), 0 0 22px rgba(0, 240, 118, 0.18); cursor: pointer; font-size: 12.5px; font-weight: 800; letter-spacing: 0.01em; transition: transform 0.16s ease, border-color 0.16s ease, box-shadow 0.16s ease; }',
    '.pill:hover { transform: translateY(-2px); border-color: #00F076; box-shadow: 0 14px 36px rgba(0, 0, 0, 0.65), 0 0 28px rgba(0, 240, 118, 0.30); }',
    '.pill.mini { padding: 7px; border-radius: 50%; width: 42px; height: 42px; justify-content: center; }',
    '.ico { width: 22px; height: 22px; border-radius: 6px; display: block; flex-shrink: 0; }',
    '.dot { width: 7px; height: 7px; border-radius: 50%; background: #00F076; box-shadow: 0 0 8px #00F076; flex-shrink: 0; }',
    '.label { white-space: nowrap; }',
    '.miniBtn { margin-left: 2px; background: rgba(255,255,255,0.08); color: #9CA3AF; border: none; border-radius: 50%; width: 19px; height: 19px; font-size: 12px; line-height: 19px; text-align: center; cursor: pointer; padding: 0; }',
    '.miniBtn:hover { background: rgba(255,255,255,0.18); color: #fff; }',
    '.panel { width: 296px; border-radius: 18px; background: linear-gradient(180deg, #111622 0%, #090C13 100%); border: 1px solid rgba(0, 240, 118, 0.38); box-shadow: 0 22px 54px rgba(0, 0, 0, 0.72), 0 0 32px rgba(0, 240, 118, 0.14); padding: 14px; color: #E5E7EB; display: none; }',
    '.panel.open { display: block; }',
    '.pHead { display: flex; align-items: center; justify-content: space-between; margin-bottom: 10px; padding-bottom: 9px; border-bottom: 1px solid rgba(255,255,255,0.08); }',
    '.pBrand { display: flex; align-items: center; gap: 8px; }',
    '.pTitle { font-size: 13px; font-weight: 900; color: #FFFFFF; }',
    '.pSub { font-size: 10.5px; color: #7BF7B6; font-weight: 700; }',
    '.closeBtn { background: rgba(255,255,255,0.07); border: none; color: #9CA3AF; width: 24px; height: 24px; border-radius: 8px; cursor: pointer; font-size: 14px; font-weight: 700; }',
    '.closeBtn:hover { background: rgba(255,255,255,0.16); color: #fff; }',
    '.trackCtx { background: rgba(245, 196, 81, 0.09); border: 1px solid rgba(245, 196, 81, 0.28); border-radius: 10px; padding: 8px 10px; margin-bottom: 10px; display: none; }',
    '.trackCtx.show { display: block; }',
    '.trackLbl { font-size: 10px; font-weight: 800; color: #FDE68A; text-transform: uppercase; letter-spacing: 0.05em; }',
    '.trackName { font-size: 12px; font-weight: 800; color: #fff; margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    '.copyRow { margin-top: 6px; display: flex; gap: 6px; }',
    '.copyBtn { flex: 1; background: rgba(245, 196, 81, 0.16); border: 1px solid rgba(245, 196, 81, 0.42); color: #FDE68A; font-size: 11px; font-weight: 800; border-radius: 8px; padding: 5px 8px; cursor: pointer; }',
    '.copyBtn:hover { background: rgba(245, 196, 81, 0.26); }',
    '.actions { display: flex; flex-direction: column; gap: 7px; }',
    '.act { display: flex; align-items: center; justify-content: space-between; text-decoration: none; padding: 9px 11px; border-radius: 11px; font-size: 12px; font-weight: 800; transition: background 0.14s ease, border-color 0.14s ease; }',
    '.act.primary { background: linear-gradient(135deg, #00F076 0%, #10B981 100%); color: #05110A; }',
    '.act.primary:hover { filter: brightness(1.06); }',
    '.act.sec { background: rgba(255,255,255,0.045); border: 1px solid rgba(255,255,255,0.09); color: #E5E7EB; }',
    '.act.sec:hover { background: rgba(0, 240, 118, 0.12); border-color: rgba(0, 240, 118, 0.42); color: #FFFFFF; }',
    '.tag { font-size: 10px; font-weight: 800; opacity: 0.85; }',
    '.foot { margin-top: 10px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,0.07); display: flex; align-items: center; justify-content: space-between; font-size: 10.5px; color: #9CA3AF; }',
    '.foot a { color: #7BF7B6; text-decoration: none; font-weight: 700; }',
    '.foot a:hover { text-decoration: underline; }'
  ].join('\n');
  shadow.appendChild(style);

  var wrap = document.createElement('div');
  wrap.className = 'wrap';

  var panel = document.createElement('div');
  panel.className = 'panel';

  var pHead = document.createElement('div');
  pHead.className = 'pHead';

  var pBrand = document.createElement('div');
  pBrand.className = 'pBrand';

  var rt = getRuntime();
  var iconUrl = rt && rt.getURL ? rt.getURL('icons/icon48.png') : '';

  if (iconUrl) {
    var headIco = document.createElement('img');
    headIco.className = 'ico';
    headIco.src = iconUrl;
    headIco.alt = 'PULSE';
    pBrand.appendChild(headIco);
  }

  var titleBox = document.createElement('div');
  var pTitle = document.createElement('div');
  pTitle.className = 'pTitle';
  pTitle.textContent = 'PULSE Bridge · ' + platformLabel;
  var pSub = document.createElement('div');
  pSub.className = 'pSub';
  pSub.textContent = '100% Free · Zero Uploads · Zero AI Training';
  titleBox.appendChild(pTitle);
  titleBox.appendChild(pSub);
  pBrand.appendChild(titleBox);

  var closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'closeBtn';
  closeBtn.title = 'Close panel';
  closeBtn.textContent = 'x';
  pHead.appendChild(pBrand);
  pHead.appendChild(closeBtn);
  panel.appendChild(pHead);

  var trackCtx = document.createElement('div');
  trackCtx.className = 'trackCtx';
  var trackLbl = document.createElement('div');
  trackLbl.className = 'trackLbl';
  trackLbl.textContent = 'Detected ' + platformLabel + ' Track';
  var trackName = document.createElement('div');
  trackName.className = 'trackName';
  var copyRow = document.createElement('div');
  copyRow.className = 'copyRow';
  var copyBtn = document.createElement('button');
  copyBtn.type = 'button';
  copyBtn.className = 'copyBtn';
  copyBtn.textContent = 'Copy Title for PULSE Upload';
  copyRow.appendChild(copyBtn);
  trackCtx.appendChild(trackLbl);
  trackCtx.appendChild(trackName);
  trackCtx.appendChild(copyRow);
  panel.appendChild(trackCtx);

  var actions = document.createElement('div');
  actions.className = 'actions';

  var links = [
    {
      label: 'Enter 1v1 Blind Music Battle',
      tag: 'FREE LIVE',
      href: 'https://pulse.deepsyq.app/battles' + utm,
      primary: true
    },
    {
      label: 'Check LUFS & True Peak (-14 Spotify)',
      tag: 'LOCAL DSP',
      href: 'https://pulse.deepsyq.app/tools/lufs-loudness-checker' + utm,
      primary: false
    },
    {
      label: 'Blind Master A vs Master B Test',
      tag: '50/50 VOTE',
      href: 'https://pulse.deepsyq.app/ab' + utm,
      primary: false
    },
    {
      label: '5-Second Hit-Score 9:16 Card',
      tag: 'PNG EXPORT',
      href: 'https://pulse.deepsyq.app/rate' + utm,
      primary: false
    },
    {
      label: 'BPM, Key & 15s Hook Cutter Tools',
      tag: '6 FREE TOOLS',
      href: 'https://pulse.deepsyq.app/tools' + utm,
      primary: false
    }
  ];

  links.forEach(function (item) {
    var a = document.createElement('a');
    a.className = 'act ' + (item.primary ? 'primary' : 'sec');
    a.href = item.href;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    var spL = document.createElement('span');
    spL.textContent = item.label;
    var spR = document.createElement('span');
    spR.className = 'tag';
    spR.textContent = item.tag;
    a.appendChild(spL);
    a.appendChild(spR);
    actions.appendChild(a);
  });
  panel.appendChild(actions);

  var foot = document.createElement('div');
  foot.className = 'foot';
  var fLeft = document.createElement('span');
  fLeft.textContent = '0% rights taken · PULSE by DeepSyQ';
  var fLink = document.createElement('a');
  fLink.href = 'https://pulse.deepsyq.app/faq' + utm;
  fLink.target = '_blank';
  fLink.rel = 'noopener noreferrer';
  fLink.textContent = 'Artist FAQ';
  foot.appendChild(fLeft);
  foot.appendChild(fLink);
  panel.appendChild(foot);

  var pill = document.createElement('button');
  pill.type = 'button';
  pill.className = 'pill';
  pill.title = 'PULSE Bridge: Check LUFS & 1v1 Battle';

  if (iconUrl) {
    var pIco = document.createElement('img');
    pIco.className = 'ico';
    pIco.src = iconUrl;
    pIco.alt = 'PULSE';
    pill.appendChild(pIco);
  }
  var dot = document.createElement('span');
  dot.className = 'dot';
  pill.appendChild(dot);

  var pillLabel = document.createElement('span');
  pillLabel.className = 'label';
  pillLabel.textContent = 'PULSE · LUFS & 1v1 Battle';
  pill.appendChild(pillLabel);

  var miniBtn = document.createElement('span');
  miniBtn.className = 'miniBtn';
  miniBtn.title = 'Minimize button';
  miniBtn.textContent = '-';
  pill.appendChild(miniBtn);

  wrap.appendChild(panel);
  wrap.appendChild(pill);
  shadow.appendChild(wrap);

  var isMinimized = false;
  var currentTitle = '';

  function refreshTrackContext() {
    currentTitle = detectTrackTitle();
    if (currentTitle) {
      trackName.textContent = currentTitle;
      trackCtx.classList.add('show');
    } else {
      trackCtx.classList.remove('show');
    }
  }

  function applyMinimized(min) {
    isMinimized = !!min;
    if (isMinimized) {
      pill.classList.add('mini');
      dot.style.display = 'none';
      pillLabel.style.display = 'none';
      miniBtn.style.display = 'none';
      panel.classList.remove('open');
    } else {
      pill.classList.remove('mini');
      dot.style.display = '';
      pillLabel.style.display = '';
      miniBtn.style.display = '';
    }
  }

  pill.addEventListener('click', function (ev) {
    if (ev.target === miniBtn) {
      ev.stopPropagation();
      applyMinimized(true);
      var saveObj = {};
      saveObj[STORAGE_KEY] = true;
      storageSet(saveObj);
      return;
    }
    if (isMinimized) {
      applyMinimized(false);
      var saveObj2 = {};
      saveObj2[STORAGE_KEY] = false;
      storageSet(saveObj2);
    }
    refreshTrackContext();
    panel.classList.toggle('open');
  });

  closeBtn.addEventListener('click', function () {
    panel.classList.remove('open');
  });

  copyBtn.addEventListener('click', function () {
    if (!currentTitle) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(currentTitle).then(function () {
        copyBtn.textContent = 'Copied! Opening PULSE...';
        setTimeout(function () { copyBtn.textContent = 'Copy Title for PULSE Upload'; }, 2000);
      }).catch(function () {});
    }
  });

  var initDef = {};
  initDef[STORAGE_KEY] = false;
  storageGet(initDef, function (data) {
    applyMinimized(!!(data && data[STORAGE_KEY]));
  });

  function mount() {
    if (!document.body) return;
    if (!document.getElementById('pulse-suno-udio-bridge-host')) {
      document.body.appendChild(rootHost);
      refreshTrackContext();
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }

  var lastHref = window.location.href;
  setInterval(function () {
    if (!document.getElementById('pulse-suno-udio-bridge-host') && document.body) {
      document.body.appendChild(rootHost);
    }
    if (window.location.href !== lastHref) {
      lastHref = window.location.href;
      refreshTrackContext();
    }
  }, 2000);
})();
