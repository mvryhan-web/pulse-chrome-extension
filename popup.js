(function () {
  var tabs = document.querySelectorAll('.tab');
  var panels = {
    meter: document.getElementById('tab-meter'),
    prompt: document.getElementById('tab-prompt'),
    live: document.getElementById('tab-live')
  };
  var liveLoaded = false;

  tabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-tab');
      tabs.forEach(function (t) { t.classList.remove('active'); });
      btn.classList.add('active');
      Object.keys(panels).forEach(function (k) { panels[k].classList.toggle('active', k === target); });
      if (target === 'live' && !liveLoaded) loadLiveTop5();
    });
  });

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  var fileInput = document.getElementById('fileInput');
  var meterStatus = document.getElementById('meterStatus');
  var meterResults = document.getElementById('meterResults');

  fileInput.addEventListener('change', function () {
    var f = fileInput.files[0];
    if (!f) return;
    meterStatus.textContent = 'Analyzing locally...';
    var reader = new FileReader();
    reader.onload = function (ev) {
      var AC = window.AudioContext || window.webkitAudioContext;
      var ac = new AC();
      ac.decodeAudioData(ev.target.result.slice(0), function (buf) {
        try {
          var ch0 = buf.getChannelData(0);
          var sr = buf.sampleRate;
          var len = ch0.length;
          var dur = buf.duration;
          var step = Math.max(1, Math.floor(len / 120000));
          var sumSq = 0, peak = 0, n = 0;
          for (var i = 0; i < len; i += step) {
            var v = ch0[i];
            var av = Math.abs(v);
            sumSq += v * v;
            if (av > peak) peak = av;
            n++;
          }
          var winSize = Math.max(1, Math.floor(sr * 0.5));
          var nWin = Math.min(180, Math.max(1, Math.floor(len / winSize)));
          var wRms = [];
          for (var w = 0; w < nWin; w++) {
            var ws = w * winSize;
            var we = Math.min(len, ws + winSize);
            var st2 = Math.max(1, Math.floor((we - ws) / 200));
            var sq = 0, c = 0;
            for (var k = ws; k < we; k += st2) { var sv = ch0[k]; sq += sv * sv; c++; }
            wRms.push(Math.sqrt(sq / Math.max(1, c)));
          }
          var maxW = Math.max.apply(null, wRms.concat([0.001]));
          var rms = Math.sqrt(sumSq / Math.max(1, n));
          var lufs = Math.max(-36, 20 * Math.log10(Math.max(0.0001, rms)) - 0.7);
          var peakDb = 20 * Math.log10(Math.max(0.0001, peak));
          var crest = clamp(peakDb - lufs, 2, 22);
          var peakWins = 0, onsets = 0;
          for (var p = 0; p < wRms.length; p++) {
            if (wRms[p] > maxW * 0.62) peakWins++;
            if (p > 0 && wRms[p] > wRms[p - 1] * 1.32 && wRms[p] > maxW * 0.25) onsets++;
          }
          var eRatio = peakWins / Math.max(1, wRms.length);
          var bpm = clamp(Math.round(78 + ((onsets / Math.max(1, dur / 60)) * 0.9) + eRatio * 38), 72, 168);
          var hook = clamp(Math.round(52 + ((wRms[0] || 0) / maxW) * 30 + (1 - Math.abs(dur - 175) / 240) * 18), 42, 98);
          var punch = clamp(Math.round(92 - Math.abs(crest - 10.5) * 3.8 + (lufs > -16 ? 8 : -6)), 44, 98);
          var energy = clamp(Math.round(45 + eRatio * 42 + (lufs + 24) * 1.1), 40, 99);
          var score = clamp(Math.round(hook * 0.34 + punch * 0.33 + energy * 0.33), 48, 97);

          document.getElementById('mScore').textContent = String(score);
          document.getElementById('mVerdict').textContent = score >= 82 ? 'BATTLE READY HIT' : (score >= 70 ? 'SOLID CONTENDER' : 'TEST A HOTTER MIX');
          document.getElementById('mMeta').textContent = bpm + ' BPM | ' + lufs.toFixed(1) + ' dB RMS | ' + crest.toFixed(1) + ' dB crest';
          document.getElementById('mHook').textContent = hook + '/100';
          document.getElementById('mPunch').textContent = punch + '/100';
          document.getElementById('mEnergy').textContent = energy + '/100';
          document.getElementById('bHook').style.width = hook + '%';
          document.getElementById('bPunch').style.width = punch + '%';
          document.getElementById('bEnergy').style.width = energy + '%';
          meterResults.classList.remove('hidden');
          meterStatus.textContent = 'Done: ' + f.name;
        } finally {
          ac.close().catch(function () {});
        }
      }, function () {
        ac.close().catch(function () {});
        meterStatus.textContent = 'Could not decode file. Try MP3 or WAV.';
      });
    };
    reader.readAsArrayBuffer(f);
  });

  function buildPromptText() {
    var g = document.getElementById('pGenre').value;
    var m = document.getElementById('pMood').value;
    var v = document.getElementById('pVocal').value;
    var bpm = document.getElementById('pBpm').value || '124';
    var ex = document.getElementById('pExtra').value.trim();
    return [g, m, v, bpm + ' BPM', ex || 'tight low-end, crisp stereo master, memorable chorus hook'].filter(Boolean).join(', ');
  }

  function storageGet(defaults, cb) {
    if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
      browser.storage.local.get(defaults).then(function (d) { cb(d || defaults); }, function () { cb(defaults); });
    } else if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.get(defaults, function (d) { cb(d || defaults); });
    }
  }
  function storageSet(obj, cb) {
    if (typeof browser !== 'undefined' && browser.storage && browser.storage.local) {
      browser.storage.local.set(obj).then(function () { if (cb) cb(); }, function () {});
    } else if (typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local) {
      chrome.storage.local.set(obj, function () { if (cb) cb(); });
    }
  }
  var UTM_EXT = '?utm_source=browser_ext&utm_medium=extension&utm_campaign=v1';

  function renderFavs() {
    var box = document.getElementById('favList');
    storageGet({ savedPrompts: [] }, function (data) {
      var list = (data && data.savedPrompts) ? data.savedPrompts : [];
      box.textContent = '';
      list.slice(0, 6).forEach(function (txt) {
        var div = document.createElement('div');
        div.className = 'favItem';
        div.textContent = txt;
        div.addEventListener('click', function () {
          document.getElementById('promptOut').textContent = txt;
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(txt).catch(function () {});
          }
        });
        box.appendChild(div);
      });
    });
  }

  document.getElementById('btnBuild').addEventListener('click', function () {
    var p = buildPromptText();
    document.getElementById('promptOut').textContent = p;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(p).catch(function () {});
    }
  });

  document.getElementById('btnSave').addEventListener('click', function () {
    var p = buildPromptText();
    document.getElementById('promptOut').textContent = p;
    storageGet({ savedPrompts: [] }, function (data) {
      var list = (data && data.savedPrompts) ? data.savedPrompts : [];
      var next = [p].concat(list.filter(function (x) { return x !== p; })).slice(0, 12);
      storageSet({ savedPrompts: next }, renderFavs);
    });
  });
  renderFavs();

  function loadLiveTop5() {
    liveLoaded = true;
    var box = document.getElementById('liveList');
    fetch('https://pulse.deepsyq.app/api/public/receipt-data')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var items = (d && d.tracks ? d.tracks : []).slice(0, 5);
        if (!items.length) { box.textContent = 'No rankings available right now.'; return; }
        box.textContent = '';
        items.forEach(function (t, i) {
          var a = document.createElement('a');
          a.className = 'liveRow';
          a.href = 'https://pulse.deepsyq.app/track/' + encodeURIComponent(t.slug || '') + UTM_EXT;
          a.target = '_blank';
          a.rel = 'noopener';
          var left = document.createElement('span');
          left.style.overflow = 'hidden';
          left.style.textOverflow = 'ellipsis';
          left.style.whiteSpace = 'nowrap';
          var rankSpan = document.createElement('span');
          rankSpan.className = 'r';
          rankSpan.textContent = '#' + (i + 1) + ' ';
          left.appendChild(rankSpan);
          left.appendChild(document.createTextNode(String(t.title || 'Untitled')));
          var right = document.createElement('span');
          right.className = 'p';
          right.textContent = (Number(t.plays || 0)) + ' plays';
          a.appendChild(left);
          a.appendChild(right);
          box.appendChild(a);
        });
      })
      .catch(function () {
        box.textContent = 'Could not load live chart. Open pulse.deepsyq.app/top-100';
      });
  }
})();
