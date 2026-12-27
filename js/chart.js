(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';

  // ---- 甜甜圈圖常數 ----
  var SIZE = 220;
  var CENTER = SIZE / 2;
  var RADIUS = 78;
  var STROKE_WIDTH = 28;
  var CIRCUMFERENCE = 2 * Math.PI * RADIUS;

  var DEFAULT_COLORS = {
    needs: '#2563eb',
    wants: '#d97706',
    savings: '#059669'
  };

  // ---- 趨勢圖常數 ----
  var TREND_W = 760;
  var TREND_H = 292;
  var TREND_PAD = { top: 32, right: 62, bottom: 48, left: 72 };
  var TREND_COLORS = {
    income: '#0f766e',
    expense: '#64748b',
    expenseDanger: '#dc2626',
    rate: '#2563eb',
    rateDanger: '#dc2626',
    grid: '#e2e8f0',
    zeroLine: '#94a3b8',
    axisText: '#64748b',
    activeBg: '#f0fdfa',
    activeBorder: '#99f6e4'
  };

  function createSvgEl(tag, attrs) {
    var el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      var keys = Object.keys(attrs);
      for (var i = 0; i < keys.length; i += 1) {
        el.setAttribute(keys[i], String(attrs[keys[i]]));
      }
    }
    return el;
  }

  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function getCategoryColor(categoryKey) {
    var data = global.BudgetData;
    if (
      data &&
      data.CATEGORY_META &&
      data.CATEGORY_META[categoryKey] &&
      data.CATEGORY_META[categoryKey].color
    ) {
      return data.CATEGORY_META[categoryKey].color;
    }
    return DEFAULT_COLORS[categoryKey] || '#64748b';
  }

  function formatTotalFontSize(text) {
    if (text.length >= 13) {
      return '15';
    }
    if (text.length >= 11) {
      return '17';
    }
    return '19';
  }

  function getFormatCurrency() {
    var calc = global.BudgetCalc;
    return calc && typeof calc.formatCurrency === 'function'
      ? calc.formatCurrency
      : function (v) {
          return 'NT$ ' + Math.round(v);
        };
  }

  function formatAxisAmount(value) {
    var num = Math.round(Number(value) || 0);
    return new Intl.NumberFormat('zh-TW', { maximumFractionDigits: 0 }).format(num);
  }

  function computeNiceMax(maxVal) {
    if (!Number.isFinite(maxVal) || maxVal <= 0) {
      return 10000;
    }
    var rawStep = maxVal / 4;
    var magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
    var normalized = rawStep / magnitude;
    var niceStep;
    if (normalized <= 1) {
      niceStep = 1 * magnitude;
    } else if (normalized <= 2) {
      niceStep = 2 * magnitude;
    } else if (normalized <= 2.5) {
      niceStep = 2.5 * magnitude;
    } else if (normalized <= 5) {
      niceStep = 5 * magnitude;
    } else {
      niceStep = 10 * magnitude;
    }
    return Math.ceil(maxVal / niceStep) * niceStep;
  }

  function computeRateBounds(series) {
    var minRate = 0;
    var maxRate = 20;

    for (var i = 0; i < series.length; i += 1) {
      var rate = Number(series[i].savingsRate);
      if (!Number.isFinite(rate)) {
        continue;
      }
      if (rate < minRate) {
        minRate = rate;
      }
      if (rate > maxRate) {
        maxRate = rate;
      }
    }

    var rateMin = minRate < 0 ? Math.floor((minRate - 5) / 10) * 10 : 0;
    var rateMax = Math.ceil((maxRate + 5) / 10) * 10;

    if (rateMax - rateMin < 20) {
      rateMax = rateMin + 20;
    }

    return {
      min: rateMin,
      max: rateMax
    };
  }

  function render(container, summary) {
    if (!container || !summary || !summary.chart) {
      return;
    }

    var formatCurrency = getFormatCurrency();
    var total = Number(summary.chart.total) || 0;
    var segments = Array.isArray(summary.chart.segments)
      ? summary.chart.segments
      : [];

    clearChildren(container);

    var svg = createSvgEl('svg', {
      viewBox: '0 0 ' + SIZE + ' ' + SIZE,
      width: SIZE,
      height: SIZE,
      class: 'donut-svg',
      'aria-hidden': 'true'
    });

    svg.appendChild(
      createSvgEl('circle', {
        cx: CENTER,
        cy: CENTER,
        r: RADIUS,
        fill: 'none',
        stroke: '#eef2f6',
        'stroke-width': STROKE_WIDTH
      })
    );

    var ariaParts = [];

    if (total > 0) {
      var ringGroup = createSvgEl('g', {
        transform: 'rotate(-90 ' + CENTER + ' ' + CENTER + ')'
      });

      var cumulativeLen = 0;

      for (var i = 0; i < segments.length; i += 1) {
        var seg = segments[i];
        var amount = Number(seg.amount) || 0;
        ariaParts.push(seg.label + ' ' + seg.shareDisplay);

        if (amount <= 0) {
          continue;
        }

        var fraction = amount / total;
        var dashLen = Math.max(0, Math.min(CIRCUMFERENCE, fraction * CIRCUMFERENCE));
        var color = getCategoryColor(seg.category);

        var circle = createSvgEl('circle', {
          cx: CENTER,
          cy: CENTER,
          r: RADIUS,
          fill: 'none',
          stroke: color,
          'stroke-width': STROKE_WIDTH,
          'stroke-linecap': 'butt',
          'stroke-dasharray': dashLen.toFixed(3) + ' ' + CIRCUMFERENCE.toFixed(3),
          'stroke-dashoffset': (-cumulativeLen).toFixed(3),
          class: 'donut-segment'
        });

        var titleEl = createSvgEl('title');
        titleEl.textContent =
          seg.label + '：' + formatCurrency(amount) + '（' + seg.shareDisplay + '）';
        circle.appendChild(titleEl);

        ringGroup.appendChild(circle);
        cumulativeLen += dashLen;
      }

      svg.appendChild(ringGroup);
      container.setAttribute(
        'aria-label',
        '三大分類支出佔比甜甜圈圖：' + ariaParts.join('、')
      );
    } else {
      container.setAttribute('aria-label', '三大分類支出佔比甜甜圈圖：目前尚無支出紀錄');
    }

    var totalText = formatCurrency(total);

    var centerLabel = createSvgEl('text', {
      x: CENTER,
      y: CENTER - 8,
      'text-anchor': 'middle',
      class: 'donut-center-label'
    });
    centerLabel.textContent = total > 0 ? '總流出' : '尚無支出';

    var centerValue = createSvgEl('text', {
      x: CENTER,
      y: CENTER + 18,
      'text-anchor': 'middle',
      'font-size': formatTotalFontSize(totalText),
      class: 'donut-center-value'
    });
    centerValue.textContent = totalText;

    svg.appendChild(centerLabel);
    svg.appendChild(centerValue);

    container.appendChild(svg);
  }

  function createLegendBadge(labelText, colorClass) {
    var item = document.createElement('span');
    item.className = 'trend-legend-item';

    var swatch = document.createElement('span');
    swatch.className = 'trend-legend-swatch ' + colorClass;
    swatch.setAttribute('aria-hidden', 'true');

    var label = document.createElement('span');
    label.textContent = labelText;

    item.appendChild(swatch);
    item.appendChild(label);
    return item;
  }

  function renderTrend(container, series, activeMonth) {
    if (!container) {
      return;
    }

    clearChildren(container);

    var safeSeries = Array.isArray(series) ? series : [];
    if (safeSeries.length === 0) {
      container.className = 'trend-placeholder';
      container.setAttribute('aria-label', '多月份收支與儲蓄率趨勢圖：目前尚無月份資料');
      var emptyMsg = document.createElement('p');
      emptyMsg.className = 'placeholder-title';
      emptyMsg.textContent = '目前尚無月份資料可繪製趨勢圖';
      container.appendChild(emptyMsg);
      return;
    }

    container.className = 'trend-chart-wrapper';

    var formatCurrency = getFormatCurrency();
    var plotW = TREND_W - TREND_PAD.left - TREND_PAD.right;
    var plotH = TREND_H - TREND_PAD.top - TREND_PAD.bottom;
    var count = safeSeries.length;

    // 計算左 Y 軸（金額）上限
    var maxAmount = 0;
    for (var i = 0; i < count; i += 1) {
      var inc = Math.max(0, Number(safeSeries[i].monthlyIncome) || 0);
      var exp = Math.max(0, Number(safeSeries[i].totalExpense) || 0);
      if (inc > maxAmount) {
        maxAmount = inc;
      }
      if (exp > maxAmount) {
        maxAmount = exp;
      }
    }
    var niceMaxAmount = computeNiceMax(maxAmount);

    // 計算右 Y 軸（儲蓄率 %）上下限
    var rateBounds = computeRateBounds(safeSeries);
    var rateSpan = rateBounds.max - rateBounds.min;

    function yAmount(val) {
      var safeVal = Math.max(0, Number(val) || 0);
      return TREND_PAD.top + plotH - (safeVal / niceMaxAmount) * plotH;
    }

    function yRate(val) {
      var safeVal = Number.isFinite(Number(val)) ? Number(val) : 0;
      return TREND_PAD.top + plotH - ((safeVal - rateBounds.min) / rateSpan) * plotH;
    }

    // 圖例
    var legend = document.createElement('div');
    legend.className = 'trend-legend';
    legend.appendChild(createLegendBadge('月收入', 'swatch-income'));
    legend.appendChild(createLegendBadge('總流出（紅＝超支）', 'swatch-expense'));
    legend.appendChild(createLegendBadge('儲蓄率（%）', 'swatch-rate'));
    container.appendChild(legend);

    // SVG 捲動包裝（月份超過 8 個時在窄螢幕仍可舒適捲動）
    var scrollWrap = document.createElement('div');
    scrollWrap.className = 'trend-svg-scroll';

    var svg = createSvgEl('svg', {
      viewBox: '0 0 ' + TREND_W + ' ' + TREND_H,
      class: count > 8 ? 'trend-svg is-wide' : 'trend-svg',
      'aria-hidden': 'true'
    });

    // 水平格線與左右 Y 軸刻度
    var steps = 4;
    for (var s = 0; s <= steps; s += 1) {
      var y = TREND_PAD.top + (plotH * s) / steps;
      var amountTickVal = niceMaxAmount * (1 - s / steps);
      var rateTickVal = rateBounds.max - (rateSpan * s) / steps;

      svg.appendChild(
        createSvgEl('line', {
          x1: TREND_PAD.left,
          y1: y.toFixed(1),
          x2: TREND_W - TREND_PAD.right,
          y2: y.toFixed(1),
          stroke: TREND_COLORS.grid,
          'stroke-width': 1
        })
      );

      var leftLabel = createSvgEl('text', {
        x: TREND_PAD.left - 10,
        y: (y + 4).toFixed(1),
        'text-anchor': 'end',
        class: 'trend-axis-text'
      });
      leftLabel.textContent = formatAxisAmount(amountTickVal);
      svg.appendChild(leftLabel);

      var rightLabel = createSvgEl('text', {
        x: TREND_W - TREND_PAD.right + 10,
        y: (y + 4).toFixed(1),
        'text-anchor': 'start',
        class: 'trend-axis-text trend-axis-rate'
      });
      rightLabel.textContent = rateTickVal.toFixed(0) + '%';
      svg.appendChild(rightLabel);
    }

    // Y 軸單位標題
    var leftUnit = createSvgEl('text', {
      x: TREND_PAD.left,
      y: 16,
      'text-anchor': 'start',
      class: 'trend-axis-unit'
    });
    leftUnit.textContent = '金額（NT$）';
    svg.appendChild(leftUnit);

    var rightUnit = createSvgEl('text', {
      x: TREND_W - TREND_PAD.right,
      y: 16,
      'text-anchor': 'end',
      class: 'trend-axis-unit trend-axis-rate'
    });
    rightUnit.textContent = '儲蓄率（%）';
    svg.appendChild(rightUnit);

    // 若包含負儲蓄率，繪製 0% 基準虛線
    if (rateBounds.min < 0) {
      var zeroY = yRate(0);
      svg.appendChild(
        createSvgEl('line', {
          x1: TREND_PAD.left,
          y1: zeroY.toFixed(1),
          x2: TREND_W - TREND_PAD.right,
          y2: zeroY.toFixed(1),
          stroke: TREND_COLORS.zeroLine,
          'stroke-width': 1.2,
          'stroke-dasharray': '5 4'
        })
      );
    }

    // 各月份欄位寬度與長條寬度
    var slotW = plotW / count;
    var barGap = count > 8 ? 3 : 6;
    var barW = Math.max(8, Math.min(28, (slotW * 0.56 - barGap) / 2));
    var useShortLabel = count > 7;

    var barGroup = createSvgEl('g');
    var linePoints = [];
    var ariaParts = [];

    for (var idx = 0; idx < count; idx += 1) {
      var item = safeSeries[idx];
      var centerX = TREND_PAD.left + slotW * idx + slotW / 2;
      var isActive = item.monthKey === activeMonth;
      var isOver = Number(item.balance) < 0;

      ariaParts.push(
        item.monthKey +
          ' 收入 ' +
          formatCurrency(item.monthlyIncome) +
          ' 支出 ' +
          formatCurrency(item.totalExpense) +
          ' 儲蓄率 ' +
          item.savingsRateDisplay
      );

      // 當前選中月份淡色背景高亮
      if (isActive) {
        var bgWidth = Math.max(barW * 2 + barGap + 24, Math.min(slotW - 8, 96));
        svg.appendChild(
          createSvgEl('rect', {
            x: (centerX - bgWidth / 2).toFixed(1),
            y: TREND_PAD.top - 4,
            width: bgWidth.toFixed(1),
            height: plotH + 8,
            rx: 8,
            fill: TREND_COLORS.activeBg,
            stroke: TREND_COLORS.activeBorder,
            'stroke-width': 1
          })
        );
      }

      var baseBottom = TREND_PAD.top + plotH;

      // 月收入長條
      var incY = yAmount(item.monthlyIncome);
      var incH = Math.max(0, baseBottom - incY);
      var incRect = createSvgEl('rect', {
        x: (centerX - barGap / 2 - barW).toFixed(1),
        y: incY.toFixed(1),
        width: barW.toFixed(1),
        height: incH.toFixed(1),
        rx: Math.min(4, barW / 2).toFixed(1),
        fill: TREND_COLORS.income,
        class: 'trend-bar'
      });
      var incTitle = createSvgEl('title');
      incTitle.textContent =
        item.monthKey + '｜月收入：' + formatCurrency(item.monthlyIncome);
      incRect.appendChild(incTitle);
      barGroup.appendChild(incRect);

      // 總流出長條（超支月份以紅字色標示）
      var expY = yAmount(item.totalExpense);
      var expH = Math.max(0, baseBottom - expY);
      var expRect = createSvgEl('rect', {
        x: (centerX + barGap / 2).toFixed(1),
        y: expY.toFixed(1),
        width: barW.toFixed(1),
        height: expH.toFixed(1),
        rx: Math.min(4, barW / 2).toFixed(1),
        fill: isOver ? TREND_COLORS.expenseDanger : TREND_COLORS.expense,
        class: 'trend-bar'
      });
      var expTitle = createSvgEl('title');
      expTitle.textContent =
        item.monthKey +
        '｜總流出：' +
        formatCurrency(item.totalExpense) +
        (isOver ? '（超支）' : '');
      expRect.appendChild(expTitle);
      barGroup.appendChild(expRect);

      // X 軸月份文字
      var xLabel = createSvgEl('text', {
        x: centerX.toFixed(1),
        y: TREND_PAD.top + plotH + 24,
        'text-anchor': 'middle',
        class: isActive ? 'trend-x-label is-active' : 'trend-x-label'
      });
      xLabel.textContent = useShortLabel ? item.shortLabel : item.monthKey;
      svg.appendChild(xLabel);

      // 收集儲蓄率折線座標
      linePoints.push({
        x: centerX,
        y: yRate(item.savingsRate),
        item: item
      });
    }

    svg.appendChild(barGroup);

    // 繪製儲蓄率折線（2 個月以上才連線）
    if (linePoints.length >= 2) {
      var ptsStr = linePoints
        .map(function (pt) {
          return pt.x.toFixed(1) + ',' + pt.y.toFixed(1);
        })
        .join(' ');

      svg.appendChild(
        createSvgEl('polyline', {
          points: ptsStr,
          fill: 'none',
          stroke: TREND_COLORS.rate,
          'stroke-width': 2.5,
          'stroke-linejoin': 'round',
          'stroke-linecap': 'round'
        })
      );
    }

    // 繪製儲蓄率節點與數值標籤
    var pointGroup = createSvgEl('g');
    for (var p = 0; p < linePoints.length; p += 1) {
      var pt = linePoints[p];
      var rateVal = Number(pt.item.savingsRate) || 0;
      var isNeg = rateVal < 0;

      var dot = createSvgEl('circle', {
        cx: pt.x.toFixed(1),
        cy: pt.y.toFixed(1),
        r: 5.5,
        fill: isNeg ? TREND_COLORS.rateDanger : TREND_COLORS.rate,
        stroke: '#ffffff',
        'stroke-width': 2,
        class: 'trend-point'
      });

      var dotTitle = createSvgEl('title');
      dotTitle.textContent =
        pt.item.monthKey +
        '｜月收入 ' +
        formatCurrency(pt.item.monthlyIncome) +
        '｜總流出 ' +
        formatCurrency(pt.item.totalExpense) +
        '｜結餘 ' +
        formatCurrency(pt.item.balance) +
        '｜儲蓄率 ' +
        pt.item.savingsRateDisplay;
      dot.appendChild(dotTitle);
      pointGroup.appendChild(dot);

      // 數值標籤避開上下邊界
      var labelY = pt.y - 12;
      if (labelY < TREND_PAD.top + 8) {
        labelY = pt.y + 18;
      } else if (isNeg && pt.y + 18 < TREND_PAD.top + plotH - 2) {
        labelY = pt.y + 18;
      }

      var rateLabel = createSvgEl('text', {
        x: pt.x.toFixed(1),
        y: labelY.toFixed(1),
        'text-anchor': 'middle',
        class: isNeg ? 'trend-rate-label is-danger' : 'trend-rate-label'
      });
      rateLabel.textContent = pt.item.savingsRateDisplay;
      pointGroup.appendChild(rateLabel);
    }

    svg.appendChild(pointGroup);
    scrollWrap.appendChild(svg);
    container.appendChild(scrollWrap);

    container.setAttribute(
      'aria-label',
      '多月份收支與儲蓄率趨勢圖：' + ariaParts.join('；')
    );
  }

  global.BudgetChart = {
    render: render,
    renderTrend: renderTrend
  };
})(window);
