(function (global) {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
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

  function render(container, summary) {
    if (!container || !summary || !summary.chart) {
      return;
    }

    var calc = global.BudgetCalc;
    var formatCurrency =
      calc && typeof calc.formatCurrency === 'function'
        ? calc.formatCurrency
        : function (v) {
            return 'NT$ ' + Math.round(v);
          };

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

    // 底層淡灰圓環（當無支出或單一分類未滿時保持完整視覺結構）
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

  global.BudgetChart = {
    render: render
  };
})(window);
