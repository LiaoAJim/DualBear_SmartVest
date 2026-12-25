/**
 * 【雙熊量化共用元件】圖表面板水平高度拉桿控制器 (SSOT)
 * 職責：
 * 1. 統一主圖、內建副圖與 SubCharts Hub 的垂直高度拖曳縮放行為。
 * 2. 嚴格遵守零行內 style 原則：僅透過 classList 切換拖曳狀態，並以 LWC chart.resize() 調整高度。
 */
(function (global) {
  'use strict';

  var PRESETS = {
    main: { min: 160, max: 1500 },
    sub: { min: 60, max: 600 }
  };

  function clampHeight(val, min, max) {
    return Math.max(min, Math.min(max, Math.round(val)));
  }

  function loadHeight(storageKey, fallback, min, max) {
    var safeMin = typeof min === 'number' ? min : 60;
    var safeMax = typeof max === 'number' ? max : 1500;
    if (storageKey) {
      try {
        var raw = localStorage.getItem(storageKey);
        if (raw !== null && raw !== '') {
          var parsed = parseInt(raw, 10);
          if (!isNaN(parsed)) {
            return clampHeight(parsed, safeMin, safeMax);
          }
        }
      } catch (e) {
        // 忽略無痕模式或 storage 禁用例外
      }
    }
    return clampHeight(fallback, safeMin, safeMax);
  }

  function bind(options) {
    if (!options || !options.resizerEl || !options.boxEl) return;
    var resizerEl = options.resizerEl;
    var boxEl = options.boxEl;
    if (resizerEl._dbPanelResizerBound) return;
    resizerEl._dbPanelResizerBound = true;

    var preset = (options.preset && PRESETS[options.preset]) ? PRESETS[options.preset] : PRESETS.sub;
    var min = typeof options.min === 'number' ? options.min : preset.min;
    var max = typeof options.max === 'number' ? options.max : preset.max;
    var getChart = typeof options.getChart === 'function' ? options.getChart : null;
    var getHeight = typeof options.getHeight === 'function'
      ? options.getHeight
      : function () { return boxEl.clientHeight || min; };
    var setHeight = typeof options.setHeight === 'function' ? options.setHeight : null;
    var onResize = typeof options.onResize === 'function' ? options.onResize : null;
    var isVisible = typeof options.isVisible === 'function' ? options.isVisible : null;
    var storageKey = options.storageKey || '';

    var isDragging = false;
    var startY = 0;
    var startH = 0;

    function onPointerMove(e) {
      if (!isDragging) return;
      if (isVisible && !isVisible()) return;
      var newH = clampHeight(startH + (e.clientY - startY), min, max);
      if (setHeight) setHeight(newH);
      if (getChart) {
        var chart = getChart();
        if (chart && typeof chart.resize === 'function') {
          var width = boxEl.clientWidth > 50 ? boxEl.clientWidth : 800;
          chart.resize(width, newH);
        }
      }
      if (onResize) onResize(newH);
    }

    function onPointerUp() {
      if (!isDragging) return;
      isDragging = false;
      resizerEl.classList.remove('is-dragging');
      document.body.classList.remove('is-chart-resizing');
      global.removeEventListener('pointermove', onPointerMove);
      global.removeEventListener('pointerup', onPointerUp);
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, String(getHeight()));
        } catch (e) {
          // 忽略 storage 例外
        }
      }
    }

    resizerEl.addEventListener('pointerdown', function (e) {
      if (isVisible && !isVisible()) return;
      isDragging = true;
      startY = e.clientY;
      startH = getHeight();
      resizerEl.classList.add('is-dragging');
      document.body.classList.add('is-chart-resizing');
      global.addEventListener('pointermove', onPointerMove);
      global.addEventListener('pointerup', onPointerUp);
      e.preventDefault();
      e.stopPropagation();
    });
  }

  global.DualBearPanelResizer = {
    PRESETS: PRESETS,
    bind: bind,
    loadHeight: loadHeight
  };
})(window);
