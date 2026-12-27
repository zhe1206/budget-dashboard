(function (global) {
  'use strict';

  var CSV_BOM = '\uFEFF';
  var FORMULA_PREFIX_REGEX = /^[=+\-@\t\r]/;

  function neutralizeFormula(str) {
    if (!str) {
      return '';
    }
    if (FORMULA_PREFIX_REGEX.test(str)) {
      return "'" + str;
    }
    return str;
  }

  function csvCell(value, neutralize) {
    var text = value === null || value === undefined ? '' : String(value);
    if (neutralize) {
      text = neutralizeFormula(text);
    }
    if (/[",\r\n]/.test(text)) {
      return '"' + text.replace(/"/g, '""') + '"';
    }
    return text;
  }

  function triggerDownload(content, filename, mimeType) {
    var blob = new Blob([content], { type: mimeType });
    var url = global.URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    global.setTimeout(function () {
      global.URL.revokeObjectURL(url);
    }, 1000);
  }

  function formatDateStamp() {
    var now = new Date();
    var y = String(now.getFullYear());
    var m = String(now.getMonth() + 1).padStart(2, '0');
    var d = String(now.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function exportMonthCsv(slice, summary) {
    if (!slice || !summary) {
      return { ok: false, error: '目前沒有可匯出的月份資料。' };
    }

    var data = global.BudgetData;
    var categoryMeta = data && data.CATEGORY_META ? data.CATEGORY_META : {};
    var monthKey = slice.monthKey || 'month';
    var records = Array.isArray(slice.records) ? slice.records : [];

    var lines = [];
    lines.push(
      ['月份', '項目名稱', '分類', '金額', '備註', '建立時間']
        .map(function (h) {
          return csvCell(h, false);
        })
        .join(',')
    );

    for (var i = 0; i < records.length; i += 1) {
      var rec = records[i];
      var catLabel =
        categoryMeta[rec.category] && categoryMeta[rec.category].label
          ? categoryMeta[rec.category].label
          : rec.category;

      lines.push(
        [
          csvCell(monthKey, false),
          csvCell(rec.title, true),
          csvCell(catLabel, false),
          csvCell(Math.round(Number(rec.amount) || 0), false),
          csvCell(rec.note || '', true),
          csvCell(rec.createdAt || '', false)
        ].join(',')
      );
    }

    // 附加本月摘要列
    lines.push('');
    lines.push(
      [csvCell('摘要', false), csvCell('月收入', false), '', csvCell(summary.monthlyIncome, false), '', ''].join(',')
    );
    lines.push(
      [csvCell('摘要', false), csvCell('總流出／總支出', false), '', csvCell(summary.totalExpense, false), '', ''].join(',')
    );
    lines.push(
      [csvCell('摘要', false), csvCell('未分配結餘', false), '', csvCell(summary.balance, false), '', ''].join(',')
    );
    lines.push(
      [csvCell('摘要', false), csvCell('儲蓄率', false), '', csvCell(summary.savingsRateDisplay, false), '', ''].join(',')
    );

    var csvContent = CSV_BOM + lines.join('\r\n');
    var filename = 'budget-' + monthKey + '.csv';

    try {
      triggerDownload(csvContent, filename, 'text/csv;charset=utf-8;');
      return {
        ok: true,
        filename: filename,
        count: records.length
      };
    } catch (err) {
      return { ok: false, error: '無法產生 CSV 下載檔案，請確認瀏覽器設定。' };
    }
  }

  function exportStoreJson(store) {
    var data = global.BudgetData;
    var clean =
      data && typeof data.sanitizeStore === 'function'
        ? data.sanitizeStore(store)
        : null;

    if (!clean) {
      return { ok: false, error: '目前資料格式異常，無法匯出 JSON 備份。' };
    }

    var jsonText = JSON.stringify(clean, null, 2);
    var filename = 'budget-backup-' + formatDateStamp() + '.json';

    try {
      triggerDownload(jsonText, filename, 'application/json;charset=utf-8;');
      return {
        ok: true,
        filename: filename,
        monthCount: Object.keys(clean.months).length
      };
    } catch (err) {
      return { ok: false, error: '無法產生 JSON 下載檔案，請確認瀏覽器設定。' };
    }
  }

  function importStoreFromFile(file, onDone) {
    if (typeof onDone !== 'function') {
      return;
    }

    var data = global.BudgetData;
    if (!data || typeof data.parseAndValidateImport !== 'function') {
      onDone({ ok: false, error: '資料驗證模組尚未載入。' });
      return;
    }

    if (!file) {
      onDone({ ok: false, error: '請先選擇要匯入的 JSON 備份檔。' });
      return;
    }

    var lowerName = typeof file.name === 'string' ? file.name.toLowerCase() : '';
    var isJsonName = lowerName.slice(-5) === '.json';
    var isJsonMime =
      !file.type ||
      file.type === 'application/json' ||
      file.type === 'text/json' ||
      file.type === 'text/plain';

    if (!isJsonName && !isJsonMime) {
      onDone({ ok: false, error: '僅支援匯入 .json 格式的備份檔案。' });
      return;
    }

    var maxBytes = data.MAX_IMPORT_BYTES || 2 * 1024 * 1024;
    if (file.size > maxBytes) {
      onDone({ ok: false, error: '備份檔案超過 2 MB 上限，已拒絕匯入。' });
      return;
    }

    if (file.size === 0) {
      onDone({ ok: false, error: '備份檔案是空的，請確認後再試。' });
      return;
    }

    var reader = new FileReader();
    reader.onload = function (event) {
      var text = event && event.target ? event.target.result : '';
      if (typeof text !== 'string') {
        onDone({ ok: false, error: '無法讀取檔案文字內容。' });
        return;
      }

      var result = data.parseAndValidateImport(text);
      onDone(result);
    };

    reader.onerror = function () {
      onDone({ ok: false, error: '讀取檔案失敗，請重新選擇備份檔。' });
    };

    reader.readAsText(file, 'utf-8');
  }

  global.BudgetIO = {
    exportMonthCsv: exportMonthCsv,
    exportStoreJson: exportStoreJson,
    importStoreFromFile: importStoreFromFile
  };
})(window);
