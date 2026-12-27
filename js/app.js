(function (global) {
  'use strict';

  var Data = global.BudgetData;
  var Calc = global.BudgetCalc;

  var state = null;
  var systemNotice = null;
  var dom = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function cacheDom() {
    dom.alertBanner = byId('alert-banner');
    dom.alertBannerText = byId('alert-banner-text');

    dom.btnLoadCaseA = byId('btn-load-case-a');
    dom.btnLoadCaseB = byId('btn-load-case-b');
    dom.btnResetData = byId('btn-reset-data');

    dom.inputIncome = byId('input-monthly-income');
    dom.inputEmergencyFund = byId('input-emergency-fund');

    dom.kpiIncome = byId('kpi-income');
    dom.kpiExpense = byId('kpi-expense');
    dom.kpiBalance = byId('kpi-balance');
    dom.kpiBalanceCard = byId('kpi-balance-card');
    dom.kpiSavingsRate = byId('kpi-savings-rate');
    dom.kpiSavingsRateCard = byId('kpi-savings-rate-card');

    dom.rules = {};
    ['needs', 'wants', 'savings'].forEach(function (key) {
      dom.rules[key] = {
        row: document.querySelector('.rule-item[data-category="' + key + '"]'),
        badge: byId('rule-badge-' + key),
        amount: byId('rule-amount-' + key),
        percent: byId('rule-percent-' + key),
        bar: byId('rule-bar-' + key),
        hint: byId('rule-hint-' + key),
        legendValue: byId('legend-value-' + key)
      };
    });

    dom.chartContainer = byId('chart-container');

    dom.efCurrentDisplay = byId('ef-current-display');
    dom.efMonthlyNeedsDisplay = byId('ef-monthly-needs-display');
    dom.efZeroNotice = byId('ef-zero-notice');
    dom.efGoals = {
      m3: {
        target: byId('ef-target-3m'),
        badge: byId('ef-badge-3m'),
        bar: byId('ef-bar-3m'),
        note: byId('ef-note-3m'),
        percent: byId('ef-percent-3m')
      },
      m6: {
        target: byId('ef-target-6m'),
        badge: byId('ef-badge-6m'),
        bar: byId('ef-bar-6m'),
        note: byId('ef-note-6m'),
        percent: byId('ef-percent-6m')
      }
    };

    dom.recordForm = byId('record-form');
    dom.recordTitle = byId('record-title');
    dom.recordCategory = byId('record-category');
    dom.recordAmount = byId('record-amount');
    dom.recordNote = byId('record-note');
    dom.recordFormError = byId('record-form-error');
    dom.recordCount = byId('record-count');
    dom.recordTotal = byId('record-total');
    dom.tableWrapper = document.querySelector('.table-wrapper');
    dom.recordsTbody = byId('records-tbody');
    dom.recordsEmpty = byId('records-empty');
  }

  function persistState() {
    var result = Data.saveState(state);
    if (!result.ok) {
      systemNotice = {
        type: 'save-error',
        level: 'warning',
        message: result.error
      };
    } else if (systemNotice && systemNotice.type === 'save-error') {
      systemNotice = null;
    }
  }

  function syncSettingInputs() {
    dom.inputIncome.value = String(state.monthlyIncome);
    dom.inputEmergencyFund.value = String(state.emergencyFund);
  }

  function showFormError(message) {
    if (!message) {
      dom.recordFormError.textContent = '';
      dom.recordFormError.hidden = true;
      return;
    }
    dom.recordFormError.textContent = message;
    dom.recordFormError.hidden = false;
  }

  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function renderAlertBanner(summary) {
    var messages = [];
    var hasDanger = false;

    if (systemNotice && systemNotice.message) {
      messages.push(systemNotice.message);
      if (systemNotice.level === 'danger') {
        hasDanger = true;
      }
    }

    for (var i = 0; i < summary.alerts.length; i += 1) {
      var item = summary.alerts[i];
      messages.push(item.message);
      if (item.level === 'danger') {
        hasDanger = true;
      }
    }

    if (messages.length === 0) {
      dom.alertBannerText.textContent = '';
      dom.alertBanner.classList.remove('is-warning');
      dom.alertBanner.hidden = true;
      return;
    }

    dom.alertBannerText.textContent = messages.join(' ｜ ');
    dom.alertBanner.classList.toggle('is-warning', !hasDanger);
    dom.alertBanner.hidden = false;
  }

  function renderKpis(summary) {
    dom.kpiIncome.textContent = Calc.formatCurrency(summary.monthlyIncome);
    dom.kpiExpense.textContent = Calc.formatCurrency(summary.totalExpense);
    dom.kpiBalance.textContent = Calc.formatCurrency(summary.balance);
    dom.kpiSavingsRate.textContent = summary.savingsRateDisplay;

    dom.kpiBalanceCard.classList.toggle('is-danger', summary.isOverspending);
    dom.kpiBalanceCard.classList.toggle(
      'is-healthy',
      !summary.isOverspending && summary.balance > 0
    );

    dom.kpiSavingsRateCard.classList.toggle('is-danger', summary.isOverspending);
    dom.kpiSavingsRateCard.classList.toggle(
      'is-healthy',
      !summary.isOverspending && summary.monthlyIncome > 0 && summary.savingsRate >= 20
    );
  }

  function setStatusBadgeClass(el, status) {
    el.className = 'status-badge status-' + status;
  }

  function renderRules(summary) {
    ['needs', 'wants', 'savings'].forEach(function (key) {
      var rule = summary.rules[key];
      var refs = dom.rules[key];

      refs.amount.textContent = Calc.formatCurrency(rule.amount);
      refs.percent.textContent = rule.ratioDisplay;
      refs.badge.textContent = rule.badgeText;
      setStatusBadgeClass(refs.badge, rule.status);
      refs.hint.textContent = rule.hintText;

      refs.bar.style.width = rule.barWidth.toFixed(1) + '%';
      refs.bar.className = 'progress-fill ';
      if (rule.status === 'danger') {
        refs.bar.className += 'fill-danger';
      } else if (rule.status === 'warning') {
        refs.bar.className += 'fill-warning';
      } else {
        refs.bar.className += 'fill-' + key;
      }

      refs.row.classList.toggle('is-danger', rule.status === 'danger');
      refs.row.classList.toggle('is-warning', rule.status === 'warning');
    });

    // 更新圖例文字數值與 SVG 甜甜圈圖
    summary.chart.segments.forEach(function (segment) {
      var refs = dom.rules[segment.category];
      if (refs && refs.legendValue) {
        refs.legendValue.textContent =
          Calc.formatCurrency(segment.amount) + '（' + segment.shareDisplay + '）';
      }
    });

    if (global.BudgetChart && typeof global.BudgetChart.render === 'function') {
      global.BudgetChart.render(dom.chartContainer, summary);
    }
  }

  function renderEmergencyFund(summary) {
    var ef = summary.emergency;
    dom.efCurrentDisplay.textContent = Calc.formatCurrency(ef.currentFund);
    dom.efMonthlyNeedsDisplay.textContent = Calc.formatCurrency(ef.monthlyNeeds);
    dom.efZeroNotice.hidden = ef.hasNeeds;

    ['m3', 'm6'].forEach(function (goalKey) {
      var goal = ef.goals[goalKey];
      var refs = dom.efGoals[goalKey];

      refs.target.textContent = Calc.formatCurrency(goal.target);
      refs.badge.textContent = goal.badgeText;
      setStatusBadgeClass(refs.badge, goal.status);
      refs.note.textContent = goal.noteText;
      refs.percent.textContent = goal.progressDisplay;

      refs.bar.style.width = goal.progress.toFixed(1) + '%';
      if (goal.status === 'danger') {
        refs.bar.className = 'progress-fill fill-danger';
      } else if (goal.status === 'warning') {
        refs.bar.className = 'progress-fill fill-warning';
      } else if (goal.status === 'ok') {
        refs.bar.className = 'progress-fill fill-savings';
      } else {
        refs.bar.className =
          goalKey === 'm3' ? 'progress-fill fill-brand' : 'progress-fill fill-savings';
      }
    });
  }

  function buildRecordRow(record) {
    var meta = Data.CATEGORY_META[record.category] || Data.CATEGORY_META.needs;
    var tr = document.createElement('tr');

    var tdTitle = document.createElement('td');
    tdTitle.setAttribute('data-label', '項目名稱');
    tdTitle.textContent = record.title;

    var tdCategory = document.createElement('td');
    tdCategory.setAttribute('data-label', '分類');
    var badge = document.createElement('span');
    badge.className = 'cat-badge cat-badge-' + meta.key;
    var dot = document.createElement('span');
    dot.className = 'cat-dot cat-' + meta.key;
    dot.setAttribute('aria-hidden', 'true');
    var badgeLabel = document.createElement('span');
    badgeLabel.textContent = meta.label;
    badge.appendChild(dot);
    badge.appendChild(badgeLabel);
    tdCategory.appendChild(badge);

    var tdNote = document.createElement('td');
    tdNote.className = 'note-cell';
    tdNote.setAttribute('data-label', '備註');
    tdNote.textContent = record.note ? record.note : '—';

    var tdAmount = document.createElement('td');
    tdAmount.className = 'col-amount';
    tdAmount.setAttribute('data-label', '金額');
    tdAmount.textContent = Calc.formatCurrency(record.amount);

    var tdAction = document.createElement('td');
    tdAction.className = 'col-action';
    tdAction.setAttribute('data-label', '操作');
    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger-ghost';
    delBtn.setAttribute('data-action', 'delete-record');
    delBtn.setAttribute('data-record-id', record.id);
    delBtn.setAttribute('aria-label', '刪除 ' + record.title);
    delBtn.textContent = '刪除';
    tdAction.appendChild(delBtn);

    tr.appendChild(tdTitle);
    tr.appendChild(tdCategory);
    tr.appendChild(tdNote);
    tr.appendChild(tdAmount);
    tr.appendChild(tdAction);

    return tr;
  }

  function renderRecords(summary) {
    var records = state.records;
    dom.recordCount.textContent = String(records.length);
    dom.recordTotal.textContent = Calc.formatCurrency(summary.totalExpense);

    clearChildren(dom.recordsTbody);

    var hasRecords = records.length > 0;
    dom.tableWrapper.hidden = !hasRecords;
    dom.recordsEmpty.hidden = hasRecords;

    if (!hasRecords) {
      return;
    }

    var fragment = document.createDocumentFragment();
    for (var i = 0; i < records.length; i += 1) {
      fragment.appendChild(buildRecordRow(records[i]));
    }
    dom.recordsTbody.appendChild(fragment);
  }

  function renderAll() {
    var summary = Calc.calculateSummary(state);
    renderAlertBanner(summary);
    renderKpis(summary);
    renderRules(summary);
    renderEmergencyFund(summary);
    renderRecords(summary);
  }

  function applyPreset(presetState) {
    state = Data.cloneState(presetState);
    systemNotice = null;
    persistState();
    syncSettingInputs();
    showFormError('');
    renderAll();
  }

  function handleIncomeInput() {
    state.monthlyIncome = Data.toNonNegativeInt(dom.inputIncome.value);
    persistState();
    renderAll();
  }

  function handleEmergencyFundInput() {
    state.emergencyFund = Data.toNonNegativeInt(dom.inputEmergencyFund.value);
    persistState();
    renderAll();
  }

  function handleIncomeBlur() {
    dom.inputIncome.value = String(state.monthlyIncome);
  }

  function handleEmergencyFundBlur() {
    dom.inputEmergencyFund.value = String(state.emergencyFund);
  }

  function handleRecordSubmit(event) {
    event.preventDefault();

    var result = Data.createRecord({
      title: dom.recordTitle.value,
      category: dom.recordCategory.value,
      amount: dom.recordAmount.value,
      note: dom.recordNote.value
    });

    if (!result.ok) {
      showFormError(result.error);
      return;
    }

    showFormError('');
    state.records.unshift(result.record);
    persistState();
    renderAll();

    dom.recordTitle.value = '';
    dom.recordAmount.value = '';
    dom.recordNote.value = '';
    dom.recordTitle.focus();
  }

  function handleRecordsClick(event) {
    var target = event.target;
    if (!target || typeof target.closest !== 'function') {
      return;
    }
    var deleteBtn = target.closest('button[data-action="delete-record"]');
    if (!deleteBtn) {
      return;
    }

    var recordId = deleteBtn.getAttribute('data-record-id');
    if (!recordId) {
      return;
    }

    state.records = state.records.filter(function (rec) {
      return rec.id !== recordId;
    });
    persistState();
    renderAll();
  }

  function bindEvents() {
    dom.btnLoadCaseA.addEventListener('click', function () {
      applyPreset(Data.getCaseAPreset());
    });
    dom.btnLoadCaseB.addEventListener('click', function () {
      applyPreset(Data.getCaseBPreset());
    });
    dom.btnResetData.addEventListener('click', function () {
      applyPreset(Data.getDefaultState());
    });

    dom.inputIncome.addEventListener('input', handleIncomeInput);
    dom.inputIncome.addEventListener('blur', handleIncomeBlur);
    dom.inputEmergencyFund.addEventListener('input', handleEmergencyFundInput);
    dom.inputEmergencyFund.addEventListener('blur', handleEmergencyFundBlur);

    dom.recordForm.addEventListener('submit', handleRecordSubmit);
    dom.recordsTbody.addEventListener('click', handleRecordsClick);
  }

  function init() {
    if (!Data || !Calc) {
      return;
    }

    cacheDom();

    var loaded = Data.loadState();
    state = loaded.state;
    if (loaded.warning) {
      systemNotice = {
        type: 'load-warning',
        level: 'warning',
        message: loaded.warning
      };
    }

    if (loaded.source === 'default') {
      persistState();
    }

    syncSettingInputs();
    bindEvents();
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
