(function (global) {
  'use strict';

  var Data = global.BudgetData;
  var Calc = global.BudgetCalc;

  var store = null;
  var activeTab = 'overview';
  var systemNotice = null;
  var editingRecordId = null;
  var filterCategory = 'all';
  var filterKeyword = '';
  var sortOrder = 'default';
  var simExtraMonthly = 0;
  var lastModalTrigger = null;
  var dom = {};

  function byId(id) {
    return document.getElementById(id);
  }

  function cacheDom() {
    dom.monthSelect = byId('month-select');
    dom.inputNewMonth = byId('input-new-month');
    dom.btnAddMonth = byId('btn-add-month');
    dom.monthFeedback = byId('month-feedback');
    dom.hdrBtnCaseA = byId('hdr-btn-case-a');
    dom.hdrBtnCaseB = byId('hdr-btn-case-b');
    dom.hdrBtnOpenPresets = byId('hdr-btn-open-presets');
    dom.hdrBtnReset = byId('hdr-btn-reset');
    dom.quickFeedback = byId('quick-feedback');

    dom.presetModal = byId('preset-modal');
    dom.modalActiveMonth = byId('modal-active-month');
    dom.btnClosePresetModal = byId('btn-close-preset-modal');
    dom.presetModalButtons = Array.prototype.slice.call(
      document.querySelectorAll('#preset-modal button[data-preset]')
    );

    dom.confirmResetModal = byId('confirm-reset-modal');
    dom.btnCloseResetModal = byId('btn-close-reset-modal');
    dom.btnCancelReset = byId('btn-cancel-reset');
    dom.btnConfirmReset = byId('btn-confirm-reset');

    dom.tabButtons = Array.prototype.slice.call(
      document.querySelectorAll('.tab-btn[data-tab]')
    );
    dom.tabPanels = {
      overview: byId('panel-overview'),
      records: byId('panel-records'),
      emergency: byId('panel-emergency'),
      backup: byId('panel-backup')
    };

    dom.alertBanner = byId('alert-banner');
    dom.alertBannerText = byId('alert-banner-text');

    dom.settingsMonthLabel = byId('settings-month-label');
    dom.recordsMonthLabel = byId('records-month-label');
    dom.efMonthLabel = byId('ef-month-label');
    dom.backupMonthLabel = byId('backup-month-label');

    dom.btnLoadCaseA = byId('btn-load-case-a');
    dom.btnLoadCaseB = byId('btn-load-case-b');
    dom.btnResetData = byId('btn-reset-data');
    dom.backupFeedback = byId('backup-feedback');
    dom.backupMonthCount = byId('backup-month-count');
    dom.backupRecordCount = byId('backup-record-count');
    dom.ioCsvMonthLabel = byId('io-csv-month-label');
    dom.btnExportCsv = byId('btn-export-csv');
    dom.btnExportJson = byId('btn-export-json');
    dom.btnTriggerImport = byId('btn-trigger-import');
    dom.inputImportJson = byId('input-import-json');
    dom.ioFeedback = byId('io-feedback');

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
    dom.trendChartContainer = byId('trend-chart-container');
    dom.trendMonthCount = byId('trend-month-count');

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
    dom.editModeBanner = byId('edit-mode-banner');
    dom.editModeText = byId('edit-mode-text');
    dom.recordTitle = byId('record-title');
    dom.recordCategory = byId('record-category');
    dom.recordAmount = byId('record-amount');
    dom.recordNote = byId('record-note');
    dom.btnAddRecord = byId('btn-add-record');
    dom.btnCancelEdit = byId('btn-cancel-edit');
    dom.recordFormError = byId('record-form-error');
    dom.filterCategory = byId('filter-category');
    dom.filterSearch = byId('filter-search');
    dom.sortAmount = byId('sort-amount');
    dom.btnClearFilters = byId('btn-clear-filters');
    dom.recordCount = byId('record-count');
    dom.recordTotal = byId('record-total');
    dom.tableWrapper = document.querySelector('.table-wrapper');
    dom.recordsTbody = byId('records-tbody');
    dom.recordsEmpty = byId('records-empty');
    dom.recordsEmptyTitle = byId('records-empty-title');
    dom.recordsEmptyDesc = byId('records-empty-desc');

    dom.simBaselineDisplay = byId('sim-baseline-display');
    dom.simAcceleratedDisplay = byId('sim-accelerated-display');
    dom.simExtraDisplay = byId('sim-extra-display');
    dom.simExtraSlider = byId('sim-extra-slider');
    dom.simGoals = {
      m3: {
        badge: byId('sim-m3-badge'),
        baseline: byId('sim-m3-baseline'),
        accelerated: byId('sim-m3-accelerated'),
        saved: byId('sim-m3-saved')
      },
      m6: {
        badge: byId('sim-m6-badge'),
        baseline: byId('sim-m6-baseline'),
        accelerated: byId('sim-m6-accelerated'),
        saved: byId('sim-m6-saved')
      }
    };
  }

  function clearChildren(node) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
  }

  function getActiveMonthData() {
    var activeKey = store.activeMonth;
    if (!store.months[activeKey]) {
      var keys = Data.getSortedMonthKeys(store);
      activeKey = keys.length > 0 ? keys[keys.length - 1] : Data.DEFAULT_MONTH;
      if (!store.months[activeKey]) {
        store.months[activeKey] = Data.createEmptyMonthData(0);
      }
      store.activeMonth = activeKey;
    }
    return store.months[activeKey];
  }

  function persistStore() {
    var result = Data.saveStore(store);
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

  function showInlineMessage(el, message, isError) {
    if (!el) {
      return;
    }
    if (!message) {
      el.textContent = '';
      el.classList.remove('is-error');
      el.hidden = true;
      return;
    }
    el.textContent = message;
    el.classList.toggle('is-error', Boolean(isError));
    el.hidden = false;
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

  function switchTab(tabKey, focusButton) {
    if (!dom.tabPanels[tabKey]) {
      return;
    }
    activeTab = tabKey;

    dom.tabButtons.forEach(function (btn) {
      var isSelected = btn.getAttribute('data-tab') === tabKey;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', isSelected ? 'true' : 'false');
      btn.setAttribute('tabindex', isSelected ? '0' : '-1');
      if (isSelected && focusButton) {
        btn.focus();
      }
    });

    Object.keys(dom.tabPanels).forEach(function (key) {
      dom.tabPanels[key].hidden = key !== tabKey;
    });
  }

  function syncSettingInputs() {
    var monthData = getActiveMonthData();
    dom.inputIncome.value = String(monthData.monthlyIncome);
    dom.inputEmergencyFund.value = String(store.emergencyFund);
  }

  function renderMonthSelect() {
    var keys = Data.getSortedMonthKeys(store);
    clearChildren(dom.monthSelect);

    for (var i = 0; i < keys.length; i += 1) {
      var key = keys[i];
      var option = document.createElement('option');
      option.value = key;
      option.textContent = key;
      if (key === store.activeMonth) {
        option.selected = true;
      }
      dom.monthSelect.appendChild(option);
    }

    dom.settingsMonthLabel.textContent = store.activeMonth;
    dom.recordsMonthLabel.textContent = store.activeMonth;
    dom.efMonthLabel.textContent = store.activeMonth;
    dom.backupMonthLabel.textContent = store.activeMonth;
    if (dom.modalActiveMonth) {
      dom.modalActiveMonth.textContent = store.activeMonth;
    }
    if (dom.ioCsvMonthLabel) {
      dom.ioCsvMonthLabel.textContent = store.activeMonth;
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

  function renderTrendChart() {
    var series = Calc.calculateTrendSeries(store);
    dom.trendMonthCount.textContent = String(series.length);

    if (global.BudgetChart && typeof global.BudgetChart.renderTrend === 'function') {
      global.BudgetChart.renderTrend(
        dom.trendChartContainer,
        series,
        store.activeMonth
      );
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

  function exitEditMode(clearFields) {
    editingRecordId = null;
    dom.recordForm.classList.remove('is-editing');
    dom.editModeBanner.hidden = true;
    dom.editModeText.textContent = '';
    dom.btnAddRecord.textContent = '＋ 新增紀錄';
    dom.btnCancelEdit.hidden = true;
    if (clearFields) {
      dom.recordTitle.value = '';
      dom.recordAmount.value = '';
      dom.recordNote.value = '';
    }
    showFormError('');
  }

  function enterEditMode(record) {
    editingRecordId = record.id;
    dom.recordTitle.value = record.title;
    dom.recordCategory.value = record.category;
    dom.recordAmount.value = String(record.amount);
    dom.recordNote.value = record.note || '';

    dom.recordForm.classList.add('is-editing');
    dom.editModeText.textContent = '正在編輯：「' + record.title + '」';
    dom.editModeBanner.hidden = false;
    dom.btnAddRecord.textContent = '儲存變更';
    dom.btnCancelEdit.hidden = false;
    showFormError('');

    renderAll();
    dom.recordTitle.focus();
  }

  function getFilteredAndSortedRecords(records) {
    var keyword = filterKeyword.trim().toLowerCase();

    var filtered = records.filter(function (rec) {
      if (filterCategory !== 'all' && rec.category !== filterCategory) {
        return false;
      }
      if (keyword) {
        var inTitle = rec.title.toLowerCase().indexOf(keyword) !== -1;
        var inNote = (rec.note || '').toLowerCase().indexOf(keyword) !== -1;
        if (!inTitle && !inNote) {
          return false;
        }
      }
      return true;
    });

    if (sortOrder === 'desc') {
      filtered.sort(function (a, b) {
        return b.amount - a.amount;
      });
    } else if (sortOrder === 'asc') {
      filtered.sort(function (a, b) {
        return a.amount - b.amount;
      });
    }

    return filtered;
  }

  function renderSimulatorGoal(refs, simGoal) {
    if (simGoal.status === 'no-needs') {
      setStatusBadgeClass(refs.badge, 'neutral');
      refs.badge.textContent = '尚無必要開支';
      refs.baseline.textContent = '無法估算';
      refs.accelerated.textContent = '無法估算';
      refs.saved.textContent = '請先在「收支明細管理」新增必要開支。';
      refs.saved.className = 'sim-saved-note';
      return;
    }

    if (simGoal.status === 'achieved') {
      setStatusBadgeClass(refs.badge, 'ok');
      refs.badge.textContent = '已達成';
      refs.baseline.textContent = '0 個月（已達成）';
      refs.accelerated.textContent = '0 個月（已達成）';
      refs.saved.textContent = '目前已達標，無需額外提撥等待。';
      refs.saved.className = 'sim-saved-note is-positive';
      return;
    }

    refs.baseline.textContent =
      simGoal.baselineMonths !== null
        ? simGoal.baselineMonths + ' 個月'
        : '無法靠結餘達成';

    if (simGoal.acceleratedMonths === null) {
      setStatusBadgeClass(refs.badge, 'danger');
      refs.badge.textContent = '需提高提撥';
      refs.accelerated.textContent = '無法達成';
      refs.saved.textContent = '目前月結餘為 0 或負數，請拖動上方拉桿試算額外提撥。';
      refs.saved.className = 'sim-saved-note is-danger';
      return;
    }

    setStatusBadgeClass(
      refs.badge,
      simGoal.monthsSaved !== null && simGoal.monthsSaved > 0 ? 'ok' : 'warning'
    );
    refs.badge.textContent =
      simGoal.baselineMonths === null
        ? '提撥可達成'
        : simGoal.monthsSaved > 0
        ? '縮短 ' + simGoal.monthsSaved + ' 個月'
        : '依目前步調';

    refs.accelerated.textContent = simGoal.acceleratedMonths + ' 個月';

    if (simGoal.baselineMonths === null) {
      refs.saved.textContent =
        '原本無法靠結餘累積；加上額外提撥後可於 ' +
        simGoal.acceleratedMonths +
        ' 個月達標。';
      refs.saved.className = 'sim-saved-note is-positive';
    } else if (simGoal.monthsSaved > 0) {
      refs.saved.textContent =
        '可縮短 ' + simGoal.monthsSaved + ' 個月達成目標！';
      refs.saved.className = 'sim-saved-note is-positive';
    } else {
      refs.saved.textContent = '拖動拉桿提高每月額外提撥金額，即可縮短達成時間。';
      refs.saved.className = 'sim-saved-note';
    }
  }

  function renderSimulator(summary) {
    var sim = Calc.calculateEmergencySimulation(summary, simExtraMonthly);
    dom.simBaselineDisplay.textContent = Calc.formatCurrency(sim.rawBalance);
    dom.simExtraDisplay.textContent = Calc.formatCurrency(sim.extraMonthly);
    dom.simAcceleratedDisplay.textContent = Calc.formatCurrency(sim.acceleratedMonthly);

    renderSimulatorGoal(dom.simGoals.m3, sim.m3);
    renderSimulatorGoal(dom.simGoals.m6, sim.m6);
  }

  function buildRecordRow(record) {
    var meta = Data.CATEGORY_META[record.category] || Data.CATEGORY_META.needs;
    var tr = document.createElement('tr');
    if (record.id === editingRecordId) {
      tr.className = 'is-editing-row';
    }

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

    var btnGroup = document.createElement('div');
    btnGroup.className = 'action-btn-group';

    var editBtn = document.createElement('button');
    editBtn.type = 'button';
    editBtn.className = 'btn btn-edit-ghost';
    editBtn.setAttribute('data-action', 'edit-record');
    editBtn.setAttribute('data-record-id', record.id);
    editBtn.setAttribute('aria-label', '編輯 ' + record.title);
    editBtn.textContent = '編輯';

    var delBtn = document.createElement('button');
    delBtn.type = 'button';
    delBtn.className = 'btn btn-danger-ghost';
    delBtn.setAttribute('data-action', 'delete-record');
    delBtn.setAttribute('data-record-id', record.id);
    delBtn.setAttribute('aria-label', '刪除 ' + record.title);
    delBtn.textContent = '刪除';

    btnGroup.appendChild(editBtn);
    btnGroup.appendChild(delBtn);
    tdAction.appendChild(btnGroup);

    tr.appendChild(tdTitle);
    tr.appendChild(tdCategory);
    tr.appendChild(tdNote);
    tr.appendChild(tdAmount);
    tr.appendChild(tdAction);

    return tr;
  }

  function renderRecords(summary, slice) {
    var allRecords = slice.records;
    var visibleRecords = getFilteredAndSortedRecords(allRecords);
    var isFiltered = filterCategory !== 'all' || filterKeyword.trim() !== '';

    var visibleTotal = 0;
    for (var t = 0; t < visibleRecords.length; t += 1) {
      visibleTotal += Data.toNonNegativeInt(visibleRecords[t].amount);
    }

    dom.recordCount.textContent = isFiltered
      ? visibleRecords.length + ' / ' + allRecords.length
      : String(allRecords.length);
    dom.recordTotal.textContent = Calc.formatCurrency(
      isFiltered ? visibleTotal : summary.totalExpense
    );

    clearChildren(dom.recordsTbody);

    var hasVisible = visibleRecords.length > 0;
    dom.tableWrapper.hidden = !hasVisible;
    dom.recordsEmpty.hidden = hasVisible;

    if (!hasVisible) {
      if (allRecords.length === 0) {
        dom.recordsEmptyTitle.textContent = '此月份目前尚無收支紀錄';
        dom.recordsEmptyDesc.textContent =
          '請使用上方表單新增一筆紀錄，或切換至「資料與備份」分頁載入案例假資料。';
      } else {
        dom.recordsEmptyTitle.textContent = '找不到符合篩選條件的紀錄';
        dom.recordsEmptyDesc.textContent =
          '請調整分類篩選或關鍵字，或點擊「清除條件」檢視全部明細。';
      }
      return;
    }

    var fragment = document.createDocumentFragment();
    for (var i = 0; i < visibleRecords.length; i += 1) {
      fragment.appendChild(buildRecordRow(visibleRecords[i]));
    }
    dom.recordsTbody.appendChild(fragment);
  }

  function renderBackupStats() {
    var keys = Data.getSortedMonthKeys(store);
    var totalRecords = 0;
    for (var i = 0; i < keys.length; i += 1) {
      var m = store.months[keys[i]];
      if (m && Array.isArray(m.records)) {
        totalRecords += m.records.length;
      }
    }
    dom.backupMonthCount.textContent = String(keys.length);
    dom.backupRecordCount.textContent = String(totalRecords);
  }

  function renderAll() {
    var slice = Data.getMonthSlice(store, store.activeMonth);
    var summary = Calc.calculateSummary(slice);

    renderMonthSelect();
    renderAlertBanner(summary);
    renderKpis(summary);
    renderRules(summary);
    renderTrendChart();
    renderEmergencyFund(summary);
    renderSimulator(summary);
    renderRecords(summary, slice);
    renderBackupStats();
  }

  function handleMonthChange() {
    var selected = dom.monthSelect.value;
    if (!Data.isValidMonthKey(selected) || !store.months[selected]) {
      return;
    }
    store.activeMonth = selected;
    exitEditMode(true);
    persistStore();
    syncSettingInputs();
    showInlineMessage(dom.monthFeedback, '已切換至月份 ' + selected + '。', false);
    renderAll();
  }

  function handleAddMonth() {
    var rawMonth = (dom.inputNewMonth.value || '').trim();
    if (!Data.isValidMonthKey(rawMonth)) {
      showInlineMessage(
        dom.monthFeedback,
        '請選擇或輸入有效的月份格式（YYYY-MM，例如 2027-01）。',
        true
      );
      return;
    }

    var result = Data.addOrSelectMonth(store, rawMonth, true);
    if (!result.ok) {
      showInlineMessage(dom.monthFeedback, result.error, true);
      return;
    }

    exitEditMode(true);
    persistStore();
    syncSettingInputs();
    dom.inputNewMonth.value = '';

    var msg = result.created
      ? '已新增月份 ' + result.monthKey + '（已帶入前次月收入基準）。'
      : '已切換至既有月份 ' + result.monthKey + '。';
    showInlineMessage(dom.monthFeedback, msg, false);
    renderAll();
  }

  function syncModalBodyLock() {
    var anyOpen = !dom.presetModal.hidden || !dom.confirmResetModal.hidden;
    document.body.classList.toggle('modal-open', anyOpen);
  }

  function openPresetModal(triggerEl) {
    lastModalTrigger = triggerEl || document.activeElement;
    dom.modalActiveMonth.textContent = store.activeMonth;
    dom.presetModal.hidden = false;
    syncModalBodyLock();
    dom.btnClosePresetModal.focus();
  }

  function closePresetModal() {
    if (dom.presetModal.hidden) {
      return;
    }
    dom.presetModal.hidden = true;
    syncModalBodyLock();
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus();
      lastModalTrigger = null;
    }
  }

  function openResetConfirmModal(triggerEl) {
    lastModalTrigger = triggerEl || document.activeElement;
    dom.confirmResetModal.hidden = false;
    syncModalBodyLock();
    dom.btnCancelReset.focus();
  }

  function closeResetConfirmModal() {
    if (dom.confirmResetModal.hidden) {
      return;
    }
    dom.confirmResetModal.hidden = true;
    syncModalBodyLock();
    if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
      lastModalTrigger.focus();
      lastModalTrigger = null;
    }
  }

  function handleApplyPreset(presetKey) {
    Data.applyPresetToActiveMonth(store, presetKey);
    systemNotice = null;
    exitEditMode(true);
    persistStore();
    syncSettingInputs();
    var label = presetKey === 'caseB' ? '案例 B（超支）' : '案例 A（健康）';
    var message = '已將 ' + label + ' 套用至月份 ' + store.activeMonth + '。';
    showInlineMessage(dom.backupFeedback, message, false);
    showInlineMessage(dom.quickFeedback, message, false);
    renderAll();
  }

  function handleResetAll() {
    store = Data.createDefaultStore();
    systemNotice = null;
    exitEditMode(true);
    filterCategory = 'all';
    filterKeyword = '';
    sortOrder = 'default';
    dom.filterCategory.value = 'all';
    dom.filterSearch.value = '';
    dom.sortAmount.value = 'default';
    simExtraMonthly = 0;
    dom.simExtraSlider.value = '0';
    persistStore();
    syncSettingInputs();
    switchTab('overview', false);
    showInlineMessage(dom.monthFeedback, '', false);
    var message = '已還原預設 3 個月假資料（2026-10～2026-12），並切回總覽與 2026-12。';
    showInlineMessage(dom.backupFeedback, message, false);
    showInlineMessage(dom.quickFeedback, message, false);
    renderAll();
  }

  function handleIncomeInput() {
    var monthData = getActiveMonthData();
    monthData.monthlyIncome = Data.toNonNegativeInt(dom.inputIncome.value);
    persistStore();
    renderAll();
  }

  function handleEmergencyFundInput() {
    store.emergencyFund = Data.toNonNegativeInt(dom.inputEmergencyFund.value);
    persistStore();
    renderAll();
  }

  function handleIncomeBlur() {
    var monthData = getActiveMonthData();
    dom.inputIncome.value = String(monthData.monthlyIncome);
  }

  function handleEmergencyFundBlur() {
    dom.inputEmergencyFund.value = String(store.emergencyFund);
  }

  function handleRecordSubmit(event) {
    event.preventDefault();

    var monthData = getActiveMonthData();
    var formValues = {
      title: dom.recordTitle.value,
      category: dom.recordCategory.value,
      amount: dom.recordAmount.value,
      note: dom.recordNote.value
    };

    if (editingRecordId) {
      var targetIdx = -1;
      for (var i = 0; i < monthData.records.length; i += 1) {
        if (monthData.records[i].id === editingRecordId) {
          targetIdx = i;
          break;
        }
      }
      if (targetIdx === -1) {
        exitEditMode(true);
        showFormError('找不到原本要編輯的紀錄，已取消編輯模式。');
        renderAll();
        return;
      }

      var updateRes = Data.updateRecord(monthData.records[targetIdx], formValues);
      if (!updateRes.ok) {
        showFormError(updateRes.error);
        return;
      }

      monthData.records[targetIdx] = updateRes.record;
      exitEditMode(true);
      persistStore();
      renderAll();
      dom.recordTitle.focus();
      return;
    }

    var result = Data.createRecord(formValues);
    if (!result.ok) {
      showFormError(result.error);
      return;
    }

    showFormError('');
    monthData.records.unshift(result.record);
    persistStore();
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
    var actionBtn = target.closest('button[data-action]');
    if (!actionBtn) {
      return;
    }

    var action = actionBtn.getAttribute('data-action');
    var recordId = actionBtn.getAttribute('data-record-id');
    if (!recordId) {
      return;
    }

    var monthData = getActiveMonthData();

    if (action === 'edit-record') {
      for (var i = 0; i < monthData.records.length; i += 1) {
        if (monthData.records[i].id === recordId) {
          enterEditMode(monthData.records[i]);
          break;
        }
      }
      return;
    }

    if (action === 'delete-record') {
      monthData.records = monthData.records.filter(function (rec) {
        return rec.id !== recordId;
      });
      if (editingRecordId === recordId) {
        exitEditMode(true);
      }
      persistStore();
      renderAll();
    }
  }

  function handleFilterChange() {
    filterCategory = dom.filterCategory.value;
    filterKeyword = dom.filterSearch.value;
    sortOrder = dom.sortAmount.value;
    renderAll();
  }

  function handleClearFilters() {
    filterCategory = 'all';
    filterKeyword = '';
    sortOrder = 'default';
    dom.filterCategory.value = 'all';
    dom.filterSearch.value = '';
    dom.sortAmount.value = 'default';
    renderAll();
  }

  function handleExportCsv() {
    var io = global.BudgetIO;
    if (!io || typeof io.exportMonthCsv !== 'function') {
      showInlineMessage(dom.ioFeedback, '匯出模組尚未載入。', true);
      return;
    }
    var slice = Data.getMonthSlice(store, store.activeMonth);
    var summary = Calc.calculateSummary(slice);
    var result = io.exportMonthCsv(slice, summary);
    if (!result.ok) {
      showInlineMessage(dom.ioFeedback, result.error, true);
      return;
    }
    showInlineMessage(
      dom.ioFeedback,
      '已下載 ' + result.filename + '（共 ' + result.count + ' 筆明細，含 UTF-8 BOM）。',
      false
    );
  }

  function handleExportJson() {
    var io = global.BudgetIO;
    if (!io || typeof io.exportStoreJson !== 'function') {
      showInlineMessage(dom.ioFeedback, '匯出模組尚未載入。', true);
      return;
    }
    var result = io.exportStoreJson(store);
    if (!result.ok) {
      showInlineMessage(dom.ioFeedback, result.error, true);
      return;
    }
    showInlineMessage(
      dom.ioFeedback,
      '已下載 ' + result.filename + '（包含 ' + result.monthCount + ' 個月份資料）。',
      false
    );
  }

  function handleImportFileChange(event) {
    var io = global.BudgetIO;
    var input = event.target;
    var file = input && input.files ? input.files[0] : null;
    if (!file) {
      return;
    }

    if (!io || typeof io.importStoreFromFile !== 'function') {
      showInlineMessage(dom.ioFeedback, '匯入模組尚未載入。', true);
      input.value = '';
      return;
    }

    io.importStoreFromFile(file, function (result) {
      input.value = '';
      if (!result.ok) {
        showInlineMessage(dom.ioFeedback, '匯入失敗：' + result.error, true);
        return;
      }

      store = result.store;
      systemNotice = null;
      exitEditMode(true);
      handleClearFilters();
      simExtraMonthly = 0;
      dom.simExtraSlider.value = '0';
      persistStore();
      syncSettingInputs();
      renderAll();

      var monthCount = Data.getSortedMonthKeys(store).length;
      var msg = result.warning
        ? result.warning + '（目前共 ' + monthCount + ' 個月份）'
        : '匯入成功！已還原 ' + monthCount + ' 個月份資料，並切換至 ' + store.activeMonth + '。';
      showInlineMessage(dom.ioFeedback, msg, false);
      showInlineMessage(dom.monthFeedback, '', false);
    });
  }

  function handleSimSliderInput() {
    simExtraMonthly = Data.toNonNegativeInt(dom.simExtraSlider.value);
    var slice = Data.getMonthSlice(store, store.activeMonth);
    var summary = Calc.calculateSummary(slice);
    renderSimulator(summary);
  }

  function handleTabKeydown(event) {
    var keys = dom.tabButtons.map(function (b) {
      return b.getAttribute('data-tab');
    });
    var idx = keys.indexOf(activeTab);
    if (idx === -1) {
      return;
    }

    var nextIdx = idx;
    if (event.key === 'ArrowRight') {
      nextIdx = (idx + 1) % keys.length;
    } else if (event.key === 'ArrowLeft') {
      nextIdx = (idx - 1 + keys.length) % keys.length;
    } else if (event.key === 'Home') {
      nextIdx = 0;
    } else if (event.key === 'End') {
      nextIdx = keys.length - 1;
    } else {
      return;
    }

    event.preventDefault();
    switchTab(keys[nextIdx], true);
  }

  function bindEvents() {
    dom.monthSelect.addEventListener('change', handleMonthChange);
    dom.btnAddMonth.addEventListener('click', handleAddMonth);
    dom.inputNewMonth.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault();
        handleAddMonth();
      }
    });

    dom.tabButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        switchTab(btn.getAttribute('data-tab'), false);
      });
      btn.addEventListener('keydown', handleTabKeydown);
    });

    dom.btnLoadCaseA.addEventListener('click', function () {
      handleApplyPreset('caseA');
    });
    dom.btnLoadCaseB.addEventListener('click', function () {
      handleApplyPreset('caseB');
    });
    dom.btnResetData.addEventListener('click', function () {
      openResetConfirmModal(dom.btnResetData);
    });

    dom.hdrBtnCaseA.addEventListener('click', function () {
      handleApplyPreset('caseA');
    });
    dom.hdrBtnCaseB.addEventListener('click', function () {
      handleApplyPreset('caseB');
    });
    dom.hdrBtnOpenPresets.addEventListener('click', function () {
      openPresetModal(dom.hdrBtnOpenPresets);
    });
    dom.hdrBtnReset.addEventListener('click', function () {
      openResetConfirmModal(dom.hdrBtnReset);
    });

    dom.btnClosePresetModal.addEventListener('click', closePresetModal);
    dom.presetModal.addEventListener('click', function (event) {
      if (event.target === dom.presetModal) {
        closePresetModal();
      }
    });
    dom.presetModalButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        var presetKey = btn.getAttribute('data-preset');
        closePresetModal();
        if (presetKey === 'demo3m') {
          handleResetAll();
        } else if (presetKey === 'caseA' || presetKey === 'caseB') {
          handleApplyPreset(presetKey);
        }
      });
    });

    dom.btnCloseResetModal.addEventListener('click', closeResetConfirmModal);
    dom.btnCancelReset.addEventListener('click', closeResetConfirmModal);
    dom.confirmResetModal.addEventListener('click', function (event) {
      if (event.target === dom.confirmResetModal) {
        closeResetConfirmModal();
      }
    });
    dom.btnConfirmReset.addEventListener('click', function () {
      closeResetConfirmModal();
      handleResetAll();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') {
        return;
      }
      if (!dom.confirmResetModal.hidden) {
        closeResetConfirmModal();
      } else if (!dom.presetModal.hidden) {
        closePresetModal();
      }
    });

    dom.btnExportCsv.addEventListener('click', handleExportCsv);
    dom.btnExportJson.addEventListener('click', handleExportJson);
    dom.btnTriggerImport.addEventListener('click', function () {
      dom.inputImportJson.click();
    });
    dom.inputImportJson.addEventListener('change', handleImportFileChange);

    dom.inputIncome.addEventListener('input', handleIncomeInput);
    dom.inputIncome.addEventListener('blur', handleIncomeBlur);
    dom.inputEmergencyFund.addEventListener('input', handleEmergencyFundInput);
    dom.inputEmergencyFund.addEventListener('blur', handleEmergencyFundBlur);

    dom.recordForm.addEventListener('submit', handleRecordSubmit);
    dom.btnCancelEdit.addEventListener('click', function () {
      exitEditMode(true);
      renderAll();
    });
    dom.recordsTbody.addEventListener('click', handleRecordsClick);

    dom.filterCategory.addEventListener('change', handleFilterChange);
    dom.filterSearch.addEventListener('input', handleFilterChange);
    dom.sortAmount.addEventListener('change', handleFilterChange);
    dom.btnClearFilters.addEventListener('click', handleClearFilters);

    dom.simExtraSlider.addEventListener('input', handleSimSliderInput);
  }

  function init() {
    if (!Data || !Calc) {
      return;
    }

    cacheDom();

    var loaded = Data.loadStore();
    store = loaded.store;
    if (loaded.warning) {
      systemNotice = {
        type: 'load-warning',
        level: 'warning',
        message: loaded.warning
      };
    }

    if (loaded.source === 'default') {
      persistStore();
    }

    syncSettingInputs();
    bindEvents();
    switchTab('overview', false);
    renderAll();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
