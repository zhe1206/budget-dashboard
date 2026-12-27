(function (global) {
  'use strict';

  var STORAGE_KEY = 'budget_dashboard_v1';
  var SCHEMA_VERSION = 1;
  var VALID_CATEGORIES = ['needs', 'wants', 'savings'];

  var CATEGORY_META = {
    needs: {
      key: 'needs',
      label: '必要開支',
      englishLabel: 'Needs',
      fullLabel: '必要開支（Needs）',
      target: 50,
      ruleType: 'max',
      color: '#2563eb'
    },
    wants: {
      key: 'wants',
      label: '娛樂想要',
      englishLabel: 'Wants',
      fullLabel: '娛樂想要（Wants）',
      target: 30,
      ruleType: 'max',
      color: '#d97706'
    },
    savings: {
      key: 'savings',
      label: '儲蓄投資',
      englishLabel: 'Savings',
      fullLabel: '儲蓄投資（Savings）',
      target: 20,
      ruleType: 'min',
      color: '#059669'
    }
  };

  function toNonNegativeInt(value) {
    var num = Number(value);
    if (!Number.isFinite(num) || num <= 0) {
      return 0;
    }
    return Math.round(num);
  }

  function toPositiveInt(value) {
    var num = Number(value);
    if (!Number.isFinite(num) || num <= 0) {
      return 0;
    }
    return Math.round(num);
  }

  function cloneRecord(record) {
    return {
      id: record.id,
      title: record.title,
      category: record.category,
      amount: record.amount,
      note: record.note,
      createdAt: record.createdAt
    };
  }

  function getCaseAPreset() {
    var now = '2026-12-01T09:00:00.000Z';
    return {
      schemaVersion: SCHEMA_VERSION,
      monthlyIncome: 60000,
      emergencyFund: 90000,
      records: [
        {
          id: 'case-a-1',
          title: '房租（含管理費）',
          category: 'needs',
          amount: 14000,
          note: '固定住房支出',
          createdAt: now
        },
        {
          id: 'case-a-2',
          title: '日常餐費與採購',
          category: 'needs',
          amount: 7500,
          note: '平日三餐與超市日用品',
          createdAt: now
        },
        {
          id: 'case-a-3',
          title: '通勤與水電通訊',
          category: 'needs',
          amount: 2500,
          note: '捷運月票、電信費、水電',
          createdAt: now
        },
        {
          id: 'case-a-4',
          title: '聚餐與咖啡',
          category: 'wants',
          amount: 5500,
          note: '朋友聚會與下午茶',
          createdAt: now
        },
        {
          id: 'case-a-5',
          title: '影音串流與休閒',
          category: 'wants',
          amount: 2500,
          note: '訂閱服務、電影、展覽',
          createdAt: now
        },
        {
          id: 'case-a-6',
          title: '服飾與興趣採購',
          category: 'wants',
          amount: 4000,
          note: '換季衣物與個人嗜好',
          createdAt: now
        },
        {
          id: 'case-a-7',
          title: '定期定額長期儲蓄',
          category: 'savings',
          amount: 8000,
          note: '每月自動提撥（假資料）',
          createdAt: now
        },
        {
          id: 'case-a-8',
          title: '旅遊與目標存款',
          category: 'savings',
          amount: 4000,
          note: '專戶活存累積',
          createdAt: now
        }
      ]
    };
  }

  function getCaseBPreset() {
    var now = '2026-12-01T09:00:00.000Z';
    return {
      schemaVersion: SCHEMA_VERSION,
      monthlyIncome: 50000,
      emergencyFund: 30000,
      records: [
        {
          id: 'case-b-1',
          title: '房租（含管理費）',
          category: 'needs',
          amount: 19000,
          note: '固定住房支出偏高',
          createdAt: now
        },
        {
          id: 'case-b-2',
          title: '餐費與民生採購',
          category: 'needs',
          amount: 9000,
          note: '日常伙食與生活必需',
          createdAt: now
        },
        {
          id: 'case-b-3',
          title: '交通與水電通訊',
          category: 'needs',
          amount: 4000,
          note: '通勤、手機、水電瓦斯',
          createdAt: now
        },
        {
          id: 'case-b-4',
          title: '外食聚餐與外送',
          category: 'wants',
          amount: 10000,
          note: '高頻率外送與聚會',
          createdAt: now
        },
        {
          id: 'case-b-5',
          title: '週末娛樂與短途旅遊',
          category: 'wants',
          amount: 7000,
          note: '住宿與休閒活動',
          createdAt: now
        },
        {
          id: 'case-b-6',
          title: '網購與訂閱服務',
          category: 'wants',
          amount: 5000,
          note: '衝動消費與多項訂閱',
          createdAt: now
        }
      ]
    };
  }

  function getDefaultState() {
    return getCaseAPreset();
  }

  function sanitizeRecord(raw, index) {
    if (!raw || typeof raw !== 'object') {
      return null;
    }

    var title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 40) : '';
    var category = typeof raw.category === 'string' ? raw.category : '';
    var amount = toPositiveInt(raw.amount);
    var note = typeof raw.note === 'string' ? raw.note.trim().slice(0, 60) : '';

    if (!title || VALID_CATEGORIES.indexOf(category) === -1 || amount <= 0) {
      return null;
    }

    var id =
      typeof raw.id === 'string' && raw.id.trim()
        ? raw.id.trim().slice(0, 64)
        : 'rec-' + Date.now() + '-' + index;

    var createdAt =
      typeof raw.createdAt === 'string' && raw.createdAt.trim()
        ? raw.createdAt
        : new Date().toISOString();

    return {
      id: id,
      title: title,
      category: category,
      amount: amount,
      note: note,
      createdAt: createdAt
    };
  }

  function sanitizeState(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }

    var monthlyIncome = toNonNegativeInt(raw.monthlyIncome);
    var emergencyFund = toNonNegativeInt(raw.emergencyFund);
    var records = [];

    if (Array.isArray(raw.records)) {
      for (var i = 0; i < raw.records.length; i += 1) {
        var clean = sanitizeRecord(raw.records[i], i);
        if (clean) {
          records.push(clean);
        }
      }
    } else {
      return null;
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      monthlyIncome: monthlyIncome,
      emergencyFund: emergencyFund,
      records: records
    };
  }

  function cloneState(state) {
    var clean = sanitizeState(state);
    if (!clean) {
      return getDefaultState();
    }
    return {
      schemaVersion: clean.schemaVersion,
      monthlyIncome: clean.monthlyIncome,
      emergencyFund: clean.emergencyFund,
      records: clean.records.map(cloneRecord)
    };
  }

  function createRecord(input) {
    var title = input && typeof input.title === 'string' ? input.title.trim() : '';
    var category = input && typeof input.category === 'string' ? input.category : '';
    var rawAmount = input ? input.amount : '';
    var note = input && typeof input.note === 'string' ? input.note.trim() : '';

    if (!title) {
      return { ok: false, error: '請輸入項目名稱。' };
    }
    if (title.length > 40) {
      return { ok: false, error: '項目名稱不可超過 40 個字。' };
    }
    if (VALID_CATEGORIES.indexOf(category) === -1) {
      return { ok: false, error: '請選擇有效的分類。' };
    }

    var numAmount = Number(rawAmount);
    if (
      rawAmount === '' ||
      rawAmount === null ||
      typeof rawAmount === 'boolean' ||
      !Number.isFinite(numAmount)
    ) {
      return { ok: false, error: '請輸入有效的金額數字。' };
    }
    var roundedAmount = Math.round(numAmount);
    if (roundedAmount < 1) {
      return { ok: false, error: '金額四捨五入後必須至少為 NT$ 1。' };
    }
    if (note.length > 60) {
      return { ok: false, error: '備註不可超過 60 個字。' };
    }

    var uniqueId =
      'rec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

    return {
      ok: true,
      record: {
        id: uniqueId,
        title: title,
        category: category,
        amount: roundedAmount,
        note: note,
        createdAt: new Date().toISOString()
      }
    };
  }

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return {
          state: getDefaultState(),
          source: 'default',
          warning: null
        };
      }

      var parsed = JSON.parse(raw);
      var clean = sanitizeState(parsed);
      if (!clean) {
        return {
          state: getDefaultState(),
          source: 'default',
          warning: '偵測到瀏覽器儲存資料格式異常，已自動還原為預設假資料（案例 A）。'
        };
      }

      return {
        state: clean,
        source: 'storage',
        warning: null
      };
    } catch (err) {
      return {
        state: getDefaultState(),
        source: 'default',
        warning: '無法讀取瀏覽器儲存空間，已暫時載入預設假資料（案例 A）。'
      };
    }
  }

  function saveState(state) {
    var clean = sanitizeState(state);
    if (!clean) {
      return { ok: false, error: '資料格式無效，無法儲存。' };
    }

    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: '瀏覽器無法寫入 localStorage（可能是無痕模式或空間已滿）。' };
    }
  }

  function clearState() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: '無法清除瀏覽器儲存資料。' };
    }
  }

  global.BudgetData = {
    STORAGE_KEY: STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    VALID_CATEGORIES: VALID_CATEGORIES,
    CATEGORY_META: CATEGORY_META,
    toNonNegativeInt: toNonNegativeInt,
    getCaseAPreset: getCaseAPreset,
    getCaseBPreset: getCaseBPreset,
    getDefaultState: getDefaultState,
    cloneState: cloneState,
    sanitizeState: sanitizeState,
    createRecord: createRecord,
    loadState: loadState,
    saveState: saveState,
    clearState: clearState
  };
})(window);
