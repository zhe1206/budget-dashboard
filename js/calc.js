(function (global) {
  'use strict';

  var EPS = 1e-9;

  var CURRENCY_FORMATTER = new Intl.NumberFormat('zh-TW', {
    maximumFractionDigits: 0
  });

  var RULE_CONFIG = {
    needs: { label: '必要開支', target: 50, ruleType: 'max' },
    wants: { label: '娛樂想要', target: 30, ruleType: 'max' },
    savings: { label: '儲蓄投資', target: 20, ruleType: 'min' }
  };

  function toSafeNumber(value) {
    var num = Number(value);
    return Number.isFinite(num) ? num : 0;
  }

  function toNonNegativeInt(value) {
    var num = toSafeNumber(value);
    return num > 0 ? Math.round(num) : 0;
  }

  function clamp(value, min, max) {
    var num = toSafeNumber(value);
    if (num < min) {
      return min;
    }
    if (num > max) {
      return max;
    }
    return num;
  }

  function safePercent(numerator, denominator) {
    var num = toSafeNumber(numerator);
    var den = toSafeNumber(denominator);
    if (den <= 0) {
      return 0;
    }
    return (num / den) * 100;
  }

  function formatCurrency(value) {
    var rounded = Math.round(toSafeNumber(value));
    if (Object.is(rounded, -0)) {
      rounded = 0;
    }
    if (rounded < 0) {
      return '-NT$ ' + CURRENCY_FORMATTER.format(Math.abs(rounded));
    }
    return 'NT$ ' + CURRENCY_FORMATTER.format(rounded);
  }

  function formatPercent(value) {
    var num = toSafeNumber(value);
    var fixed = num.toFixed(1);
    if (fixed === '-0.0') {
      fixed = '0.0';
    }
    return fixed + '%';
  }

  function evaluateRule(categoryKey, amount, monthlyIncome) {
    var config = RULE_CONFIG[categoryKey];
    var ratio = safePercent(amount, monthlyIncome);
    var barWidth = clamp(ratio, 0, 100);

    var status = 'neutral';
    var badgeText = '尚無收入';
    var hintText =
      config.ruleType === 'max'
        ? '建議上限 ' + config.target.toFixed(1) + '%（請先輸入月收入以評估）'
        : '建議下限 ' + config.target.toFixed(1) + '%（請先輸入月收入以評估）';

    if (monthlyIncome > 0) {
      if (config.ruleType === 'max') {
        if (ratio > config.target + EPS) {
          status = 'danger';
          badgeText = '超過上限';
          hintText =
            '已超出建議上限 ' +
            formatPercent(ratio - config.target) +
            '，建議檢視支出項目。';
        } else {
          status = 'ok';
          badgeText = '符合建議';
          hintText =
            '距離建議上限還有 ' +
            formatPercent(Math.max(0, config.target - ratio)) +
            ' 緩衝空間。';
        }
      } else {
        if (ratio < config.target - EPS) {
          status = 'warning';
          badgeText = '未達下限';
          hintText =
            '距離建議下限還差 ' +
            formatPercent(config.target - ratio) +
            '，建議適度提高儲蓄投資。';
        } else {
          status = 'ok';
          badgeText = '已達標';
          hintText =
            ratio > config.target + EPS
              ? '高於建議下限 ' + formatPercent(ratio - config.target) + '，配置良好。'
              : '剛好達成 20.0% 儲蓄投資建議下限。';
        }
      }
    }

    return {
      key: categoryKey,
      label: config.label,
      amount: amount,
      ratio: ratio,
      ratioDisplay: formatPercent(ratio),
      target: config.target,
      ruleType: config.ruleType,
      barWidth: barWidth,
      status: status,
      badgeText: badgeText,
      hintText: hintText
    };
  }

  function evaluateEmergencyGoal(months, monthlyNeeds, emergencyFund) {
    var hasNeeds = monthlyNeeds > 0;
    var target = hasNeeds ? monthlyNeeds * months : 0;
    var progress = hasNeeds ? clamp(safePercent(emergencyFund, target), 0, 100) : 0;
    var shortfall = hasNeeds ? Math.max(0, target - emergencyFund) : 0;
    var achieved = hasNeeds && emergencyFund >= target;

    var status = 'neutral';
    var badgeText = '尚無必要開支';
    var noteText = '尚無必要開支，暫無法計算目標';

    if (hasNeeds) {
      if (achieved) {
        status = 'ok';
        badgeText = '已達成';
        var surplus = emergencyFund - target;
        noteText =
          surplus > 0
            ? '已超出目標 ' + formatCurrency(surplus)
            : '剛好達成 ' + months + ' 個月目標水位';
      } else if (progress >= 50) {
        status = 'warning';
        badgeText = '累積中';
        noteText = '距離目標尚缺 ' + formatCurrency(shortfall);
      } else {
        status = 'danger';
        badgeText = '待補強';
        noteText = '距離目標尚缺 ' + formatCurrency(shortfall);
      }
    }

    return {
      months: months,
      target: target,
      progress: progress,
      progressDisplay: formatPercent(progress),
      shortfall: shortfall,
      achieved: achieved,
      status: status,
      badgeText: badgeText,
      noteText: noteText
    };
  }

  function calculateSummary(state) {
    var safeState = state && typeof state === 'object' ? state : {};
    var monthlyIncome = toNonNegativeInt(safeState.monthlyIncome);
    var emergencyFund = toNonNegativeInt(safeState.emergencyFund);
    var records = Array.isArray(safeState.records) ? safeState.records : [];

    var totals = {
      needs: 0,
      wants: 0,
      savings: 0
    };

    for (var i = 0; i < records.length; i += 1) {
      var rec = records[i];
      if (!rec || typeof rec !== 'object') {
        continue;
      }
      if (Object.prototype.hasOwnProperty.call(totals, rec.category)) {
        totals[rec.category] += toNonNegativeInt(rec.amount);
      }
    }

    var totalExpense = totals.needs + totals.wants + totals.savings;
    var balance = monthlyIncome - totalExpense;
    var isOverspending = balance < 0;
    var savingsRate = monthlyIncome > 0 ? (balance / monthlyIncome) * 100 : 0;

    var rules = {
      needs: evaluateRule('needs', totals.needs, monthlyIncome),
      wants: evaluateRule('wants', totals.wants, monthlyIncome),
      savings: evaluateRule('savings', totals.savings, monthlyIncome)
    };

    var emergency = {
      monthlyNeeds: totals.needs,
      hasNeeds: totals.needs > 0,
      currentFund: emergencyFund,
      goals: {
        m3: evaluateEmergencyGoal(3, totals.needs, emergencyFund),
        m6: evaluateEmergencyGoal(6, totals.needs, emergencyFund)
      }
    };

    var chartSegments = ['needs', 'wants', 'savings'].map(function (key) {
      var share = safePercent(totals[key], totalExpense);
      return {
        category: key,
        label: RULE_CONFIG[key].label,
        amount: totals[key],
        share: share,
        shareDisplay: formatPercent(share)
      };
    });

    var alerts = [];
    if (isOverspending) {
      alerts.push({
        level: 'danger',
        message: '本月已超支 ' + formatCurrency(Math.abs(balance)) + '（總流出大於月收入）。'
      });
    }
    if (rules.needs.status === 'danger') {
      alerts.push({
        level: 'danger',
        message: '必要開支佔比 ' + rules.needs.ratioDisplay + '，超過 50.0% 建議上限。'
      });
    }
    if (rules.wants.status === 'danger') {
      alerts.push({
        level: 'danger',
        message: '娛樂想要佔比 ' + rules.wants.ratioDisplay + '，超過 30.0% 建議上限。'
      });
    }
    if (rules.savings.status === 'warning') {
      alerts.push({
        level: 'warning',
        message: '儲蓄投資佔比 ' + rules.savings.ratioDisplay + '，低於 20.0% 建議下限。'
      });
    }

    return {
      monthlyIncome: monthlyIncome,
      emergencyFund: emergencyFund,
      totals: totals,
      totalExpense: totalExpense,
      balance: balance,
      isOverspending: isOverspending,
      savingsRate: savingsRate,
      savingsRateDisplay: formatPercent(savingsRate),
      rules: rules,
      emergency: emergency,
      chart: {
        total: totalExpense,
        segments: chartSegments
      },
      alerts: alerts
    };
  }

  function simulateGoal(goal, baselineMonthly, acceleratedMonthly) {
    if (!goal || !goal.target) {
      return {
        months: goal ? goal.months : 0,
        target: 0,
        shortfall: 0,
        achieved: false,
        hasNeeds: false,
        status: 'no-needs',
        baselineMonths: null,
        acceleratedMonths: null,
        monthsSaved: null
      };
    }

    if (goal.achieved || goal.shortfall <= 0) {
      return {
        months: goal.months,
        target: goal.target,
        shortfall: 0,
        achieved: true,
        hasNeeds: true,
        status: 'achieved',
        baselineMonths: 0,
        acceleratedMonths: 0,
        monthsSaved: 0
      };
    }

    var baselineMonths =
      baselineMonthly > 0 ? Math.ceil(goal.shortfall / baselineMonthly) : null;
    var acceleratedMonths =
      acceleratedMonthly > 0 ? Math.ceil(goal.shortfall / acceleratedMonthly) : null;
    var monthsSaved =
      baselineMonths !== null && acceleratedMonths !== null
        ? Math.max(0, baselineMonths - acceleratedMonths)
        : null;

    return {
      months: goal.months,
      target: goal.target,
      shortfall: goal.shortfall,
      achieved: false,
      hasNeeds: true,
      status: acceleratedMonths !== null ? 'reachable' : 'unreachable',
      baselineMonths: baselineMonths,
      acceleratedMonths: acceleratedMonths,
      monthsSaved: monthsSaved
    };
  }

  function calculateEmergencySimulation(summary, extraMonthlyContribution) {
    var safeSummary =
      summary && summary.emergency && summary.emergency.goals ? summary : null;
    var rawBalance = safeSummary ? toSafeNumber(safeSummary.balance) : 0;
    var baselineMonthly = rawBalance > 0 ? Math.round(rawBalance) : 0;
    var extraMonthly = toNonNegativeInt(extraMonthlyContribution);
    var acceleratedMonthly = baselineMonthly + extraMonthly;

    if (!safeSummary) {
      return {
        rawBalance: 0,
        baselineMonthly: 0,
        extraMonthly: extraMonthly,
        acceleratedMonthly: acceleratedMonthly,
        hasNeeds: false,
        m3: simulateGoal(null, 0, acceleratedMonthly),
        m6: simulateGoal(null, 0, acceleratedMonthly)
      };
    }

    return {
      rawBalance: Math.round(rawBalance),
      baselineMonthly: baselineMonthly,
      extraMonthly: extraMonthly,
      acceleratedMonthly: acceleratedMonthly,
      hasNeeds: safeSummary.emergency.hasNeeds,
      m3: simulateGoal(safeSummary.emergency.goals.m3, baselineMonthly, acceleratedMonthly),
      m6: simulateGoal(safeSummary.emergency.goals.m6, baselineMonthly, acceleratedMonthly)
    };
  }

  function formatShortMonth(monthKey) {
    if (typeof monthKey !== 'string' || monthKey.length !== 7) {
      return String(monthKey || '');
    }
    return monthKey.slice(2, 4) + '/' + monthKey.slice(5, 7);
  }

  function calculateTrendSeries(store) {
    if (!store || !store.months || typeof store.months !== 'object') {
      return [];
    }

    var monthKeys = Object.keys(store.months)
      .filter(function (k) {
        return /^\d{4}-(0[1-9]|1[0-2])$/.test(k);
      })
      .sort();

    var emergencyFund = toNonNegativeInt(store.emergencyFund);

    return monthKeys.map(function (key) {
      var monthData = store.months[key] || {};
      var summary = calculateSummary({
        monthlyIncome: monthData.monthlyIncome,
        emergencyFund: emergencyFund,
        records: monthData.records
      });

      return {
        monthKey: key,
        shortLabel: formatShortMonth(key),
        monthlyIncome: summary.monthlyIncome,
        totalExpense: summary.totalExpense,
        balance: summary.balance,
        savingsRate: summary.savingsRate,
        savingsRateDisplay: summary.savingsRateDisplay
      };
    });
  }

  global.BudgetCalc = {
    safePercent: safePercent,
    clamp: clamp,
    formatCurrency: formatCurrency,
    formatPercent: formatPercent,
    calculateSummary: calculateSummary,
    calculateEmergencySimulation: calculateEmergencySimulation,
    calculateTrendSeries: calculateTrendSeries
  };
})(window);
