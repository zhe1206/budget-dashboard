(function (global) {
  'use strict';

  var STORAGE_KEY = 'budget_dashboard_v2';
  var LEGACY_STORAGE_KEY = 'budget_dashboard_v1';
  var SCHEMA_VERSION = 2;
  var DEFAULT_MONTH = '2026-12';
  var MONTH_KEY_REGEX = /^\d{4}-(0[1-9]|1[0-2])$/;
  var VALID_CATEGORIES = ['needs', 'wants', 'savings'];
  var MAX_IMPORT_BYTES = 2 * 1024 * 1024; // 2 MB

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
    if (typeof value === 'boolean') {
      return 0;
    }
    var num = Number(value);
    if (!Number.isFinite(num) || num <= 0) {
      return 0;
    }
    return Math.round(num);
  }

  function isValidMonthKey(key) {
    return typeof key === 'string' && MONTH_KEY_REGEX.test(key);
  }

  function cloneRecord(record) {
    var copy = {
      id: record.id,
      title: record.title,
      category: record.category,
      amount: record.amount,
      note: record.note,
      createdAt: record.createdAt
    };
    if (record.updatedAt) {
      copy.updatedAt = record.updatedAt;
    }
    return copy;
  }

  function getCaseAPreset() {
    var now = '2026-12-01T09:00:00.000Z';
    return {
      schemaVersion: 1,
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
      schemaVersion: 1,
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

  function createDefaultStore() {
    var caseA = getCaseAPreset();
    return {
      schemaVersion: SCHEMA_VERSION,
      activeMonth: DEFAULT_MONTH,
      emergencyFund: caseA.emergencyFund,
      months: {
        '2026-10': {
          monthlyIncome: 58000,
          records: [
            {
              id: 'oct-1',
              title: '房租（含管理費）',
              category: 'needs',
              amount: 14000,
              note: '固定住房支出',
              createdAt: '2026-10-01T09:00:00.000Z'
            },
            {
              id: 'oct-2',
              title: '日常餐費與採購',
              category: 'needs',
              amount: 7800,
              note: '平日三餐與超市採買',
              createdAt: '2026-10-05T12:00:00.000Z'
            },
            {
              id: 'oct-3',
              title: '通勤與水電通訊',
              category: 'needs',
              amount: 2700,
              note: '交通月票與夏季電費尾款',
              createdAt: '2026-10-12T10:00:00.000Z'
            },
            {
              id: 'oct-4',
              title: '聚餐與咖啡',
              category: 'wants',
              amount: 6500,
              note: '雙十連假聚會',
              createdAt: '2026-10-15T19:00:00.000Z'
            },
            {
              id: 'oct-5',
              title: '影音串流與休閒',
              category: 'wants',
              amount: 3000,
              note: '電影與展覽活動',
              createdAt: '2026-10-20T18:00:00.000Z'
            },
            {
              id: 'oct-6',
              title: '服飾與興趣採購',
              category: 'wants',
              amount: 5000,
              note: '秋冬換季採購',
              createdAt: '2026-10-24T15:00:00.000Z'
            },
            {
              id: 'oct-7',
              title: '定期定額長期儲蓄',
              category: 'savings',
              amount: 7000,
              note: '每月自動提撥（假資料）',
              createdAt: '2026-10-26T09:00:00.000Z'
            },
            {
              id: 'oct-8',
              title: '旅遊與目標存款',
              category: 'savings',
              amount: 3000,
              note: '專戶活存累積',
              createdAt: '2026-10-28T09:00:00.000Z'
            }
          ]
        },
        '2026-11': {
          monthlyIncome: 60000,
          records: [
            {
              id: 'nov-1',
              title: '房租（含管理費）',
              category: 'needs',
              amount: 14000,
              note: '固定住房支出',
              createdAt: '2026-11-01T09:00:00.000Z'
            },
            {
              id: 'nov-2',
              title: '日常餐費與採購',
              category: 'needs',
              amount: 8000,
              note: '平日三餐與日用品',
              createdAt: '2026-11-06T12:00:00.000Z'
            },
            {
              id: 'nov-3',
              title: '通勤與水電通訊',
              category: 'needs',
              amount: 2600,
              note: '交通月票與水電網路',
              createdAt: '2026-11-11T10:00:00.000Z'
            },
            {
              id: 'nov-4',
              title: '聚餐與咖啡',
              category: 'wants',
              amount: 6000,
              note: '朋友生日聚餐',
              createdAt: '2026-11-14T19:00:00.000Z'
            },
            {
              id: 'nov-5',
              title: '影音串流與休閒',
              category: 'wants',
              amount: 2500,
              note: '訂閱與休閒',
              createdAt: '2026-11-18T18:00:00.000Z'
            },
            {
              id: 'nov-6',
              title: '購物與生活升級',
              category: 'wants',
              amount: 4500,
              note: '年末折扣採購',
              createdAt: '2026-11-22T14:00:00.000Z'
            },
            {
              id: 'nov-7',
              title: '定期定額長期儲蓄',
              category: 'savings',
              amount: 8000,
              note: '每月自動提撥（假資料）',
              createdAt: '2026-11-25T09:00:00.000Z'
            },
            {
              id: 'nov-8',
              title: '旅遊與目標存款',
              category: 'savings',
              amount: 3000,
              note: '專戶活存累積',
              createdAt: '2026-11-28T09:00:00.000Z'
            }
          ]
        },
        '2026-12': {
          monthlyIncome: caseA.monthlyIncome,
          records: caseA.records.map(cloneRecord)
        }
      }
    };
  }

  function sanitizeRecord(raw, index) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }

    var title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 40) : '';
    var category = typeof raw.category === 'string' ? raw.category : '';
    var amount = toNonNegativeInt(raw.amount);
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

    var record = {
      id: id,
      title: title,
      category: category,
      amount: amount,
      note: note,
      createdAt: createdAt
    };

    if (typeof raw.updatedAt === 'string' && raw.updatedAt.trim()) {
      record.updatedAt = raw.updatedAt;
    }

    return record;
  }

  function sanitizeMonthData(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }
    if (!Array.isArray(raw.records)) {
      return null;
    }

    var records = [];
    for (var i = 0; i < raw.records.length; i += 1) {
      var clean = sanitizeRecord(raw.records[i], i);
      if (clean) {
        records.push(clean);
      }
    }

    return {
      monthlyIncome: toNonNegativeInt(raw.monthlyIncome),
      records: records
    };
  }

  function sanitizeV1State(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }
    if (!Array.isArray(raw.records)) {
      return null;
    }

    var monthData = sanitizeMonthData(raw);
    if (!monthData) {
      return null;
    }

    return {
      schemaVersion: 1,
      monthlyIncome: monthData.monthlyIncome,
      emergencyFund: toNonNegativeInt(raw.emergencyFund),
      records: monthData.records
    };
  }

  function sanitizeStore(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }
    if (!raw.months || typeof raw.months !== 'object' || Array.isArray(raw.months)) {
      return null;
    }

    var cleanMonths = {};
    var monthKeys = Object.keys(raw.months);
    for (var i = 0; i < monthKeys.length; i += 1) {
      var key = monthKeys[i];
      if (!isValidMonthKey(key)) {
        continue;
      }
      var cleanMonth = sanitizeMonthData(raw.months[key]);
      if (cleanMonth) {
        cleanMonths[key] = cleanMonth;
      }
    }

    var validKeys = Object.keys(cleanMonths).sort();
    if (validKeys.length === 0) {
      return null;
    }

    var activeMonth =
      isValidMonthKey(raw.activeMonth) && cleanMonths[raw.activeMonth]
        ? raw.activeMonth
        : validKeys[validKeys.length - 1];

    return {
      schemaVersion: SCHEMA_VERSION,
      activeMonth: activeMonth,
      emergencyFund: toNonNegativeInt(raw.emergencyFund),
      months: cleanMonths
    };
  }

  function migrateFromV1(rawV1, targetMonth) {
    var cleanV1 = sanitizeV1State(rawV1);
    if (!cleanV1) {
      return null;
    }
    var monthKey = isValidMonthKey(targetMonth) ? targetMonth : DEFAULT_MONTH;
    var months = {};
    months[monthKey] = {
      monthlyIncome: cleanV1.monthlyIncome,
      records: cleanV1.records.map(cloneRecord)
    };
    return {
      schemaVersion: SCHEMA_VERSION,
      activeMonth: monthKey,
      emergencyFund: cleanV1.emergencyFund,
      months: months
    };
  }

  function cloneStore(store) {
    var clean = sanitizeStore(store);
    if (!clean) {
      return createDefaultStore();
    }
    return clean;
  }

  function getSortedMonthKeys(store) {
    if (!store || !store.months || typeof store.months !== 'object') {
      return [];
    }
    return Object.keys(store.months)
      .filter(isValidMonthKey)
      .sort();
  }

  function getMonthSlice(store, monthKey) {
    var keys = getSortedMonthKeys(store);
    if (keys.length === 0) {
      return {
        monthKey: DEFAULT_MONTH,
        monthlyIncome: 0,
        emergencyFund: 0,
        records: []
      };
    }

    var targetKey =
      isValidMonthKey(monthKey) && store.months[monthKey]
        ? monthKey
        : store.months[store.activeMonth]
        ? store.activeMonth
        : keys[keys.length - 1];

    var monthData = store.months[targetKey];
    return {
      monthKey: targetKey,
      monthlyIncome: toNonNegativeInt(monthData.monthlyIncome),
      emergencyFund: toNonNegativeInt(store.emergencyFund),
      records: Array.isArray(monthData.records)
        ? monthData.records.map(cloneRecord)
        : []
    };
  }

  function createEmptyMonthData(monthlyIncome) {
    return {
      monthlyIncome: toNonNegativeInt(monthlyIncome),
      records: []
    };
  }

  function addOrSelectMonth(store, monthKey, copyIncomeFromActive) {
    if (!isValidMonthKey(monthKey)) {
      return { ok: false, error: '月份格式錯誤，請使用 YYYY-MM（例如 2027-01）。' };
    }
    var created = !store.months[monthKey];
    if (created) {
      var seedIncome = 0;
      if (copyIncomeFromActive && store.months[store.activeMonth]) {
        seedIncome = toNonNegativeInt(store.months[store.activeMonth].monthlyIncome);
      }
      store.months[monthKey] = createEmptyMonthData(seedIncome);
    }
    store.activeMonth = monthKey;
    return { ok: true, monthKey: monthKey, created: created };
  }

  function applyPresetToActiveMonth(store, presetKey) {
    var preset = presetKey === 'caseB' ? getCaseBPreset() : getCaseAPreset();
    var targetKey = isValidMonthKey(store.activeMonth) ? store.activeMonth : DEFAULT_MONTH;
    store.emergencyFund = preset.emergencyFund;
    store.months[targetKey] = {
      monthlyIncome: preset.monthlyIncome,
      records: preset.records.map(cloneRecord)
    };
    store.activeMonth = targetKey;
    return store;
  }

  function validateRecordInput(input) {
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

    return {
      ok: true,
      values: {
        title: title,
        category: category,
        amount: roundedAmount,
        note: note
      }
    };
  }

  function createRecord(input) {
    var check = validateRecordInput(input);
    if (!check.ok) {
      return check;
    }

    var uniqueId =
      'rec-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);

    return {
      ok: true,
      record: {
        id: uniqueId,
        title: check.values.title,
        category: check.values.category,
        amount: check.values.amount,
        note: check.values.note,
        createdAt: new Date().toISOString()
      }
    };
  }

  function updateRecord(existingRecord, input) {
    if (!existingRecord || typeof existingRecord !== 'object') {
      return { ok: false, error: '找不到要編輯的紀錄。' };
    }
    var check = validateRecordInput(input);
    if (!check.ok) {
      return check;
    }

    return {
      ok: true,
      record: {
        id: existingRecord.id,
        title: check.values.title,
        category: check.values.category,
        amount: check.values.amount,
        note: check.values.note,
        createdAt: existingRecord.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }
    };
  }

  function parseAndValidateImport(rawInput) {
    var parsed = rawInput;

    if (typeof rawInput === 'string') {
      if (rawInput.length > MAX_IMPORT_BYTES) {
        return { ok: false, error: '備份檔超過 2 MB 上限，請確認檔案是否正確。' };
      }
      try {
        parsed = JSON.parse(rawInput);
      } catch (err) {
        return { ok: false, error: 'JSON 格式錯誤，無法解析備份檔案。' };
      }
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, error: '備份檔內容必須為 JSON 物件。' };
    }

    if (parsed.months && typeof parsed.months === 'object') {
      var cleanV2 = sanitizeStore(parsed);
      if (!cleanV2) {
        return { ok: false, error: '備份檔缺少有效的月份資料（YYYY-MM）或明細格式不符。' };
      }
      return {
        ok: true,
        store: cleanV2,
        migratedFromV1: false,
        warning: null
      };
    }

    if (Array.isArray(parsed.records)) {
      var migrated = migrateFromV1(parsed, DEFAULT_MONTH);
      if (!migrated) {
        return { ok: false, error: '舊版備份檔格式不正確，無法匯入。' };
      }
      return {
        ok: true,
        store: migrated,
        migratedFromV1: true,
        warning: '已偵測為舊版單月備份格式，已自動轉入 ' + DEFAULT_MONTH + '。'
      };
    }

    return { ok: false, error: '無法辨識的備份格式，請確認是由本儀表板匯出的 JSON 檔。' };
  }

  function loadStore() {
    try {
      var rawV2 = global.localStorage.getItem(STORAGE_KEY);
      if (rawV2) {
        var parsedV2 = JSON.parse(rawV2);
        var cleanV2 = sanitizeStore(parsedV2);
        if (!cleanV2) {
          return {
            store: createDefaultStore(),
            source: 'default',
            migrated: false,
            warning: '偵測到瀏覽器儲存資料（v2）格式異常，已自動還原為預設多月份假資料。'
          };
        }
        return {
          store: cleanV2,
          source: 'storage',
          migrated: false,
          warning: null
        };
      }

      var rawV1 = global.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawV1) {
        var parsedV1 = JSON.parse(rawV1);
        var migrated = migrateFromV1(parsedV1, DEFAULT_MONTH);
        if (migrated) {
          saveStore(migrated);
          return {
            store: migrated,
            source: 'migrated',
            migrated: true,
            warning: '已自動將舊版資料遷移至多月份格式（' + DEFAULT_MONTH + '）。'
          };
        }
      }

      return {
        store: createDefaultStore(),
        source: 'default',
        migrated: false,
        warning: null
      };
    } catch (err) {
      return {
        store: createDefaultStore(),
        source: 'default',
        migrated: false,
        warning: '無法讀取瀏覽器儲存空間，已暫時載入預設假資料。'
      };
    }
  }

  function saveStore(store) {
    var clean = sanitizeStore(store);
    if (!clean) {
      return { ok: false, error: '多月份資料格式無效，無法儲存。' };
    }

    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(clean));
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: '瀏覽器無法寫入 localStorage（可能是無痕模式或空間已滿）。' };
    }
  }

  function clearStore() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
      return { ok: true, error: null };
    } catch (err) {
      return { ok: false, error: '無法清除瀏覽器儲存資料。' };
    }
  }

  // 相容層（供步驟 2 更新 js/app.js 前維持既有介面正常運作）
  function getDefaultState() {
    return getCaseAPreset();
  }

  function cloneState(state) {
    var clean = sanitizeV1State(state);
    if (!clean) {
      return getDefaultState();
    }
    return clean;
  }

  function loadState() {
    var loaded = loadStore();
    var slice = getMonthSlice(loaded.store, loaded.store.activeMonth);
    return {
      state: {
        schemaVersion: 1,
        monthlyIncome: slice.monthlyIncome,
        emergencyFund: slice.emergencyFund,
        records: slice.records
      },
      source: loaded.source,
      warning: loaded.warning
    };
  }

  function saveState(state) {
    var cleanV1 = sanitizeV1State(state);
    if (!cleanV1) {
      return { ok: false, error: '資料格式無效，無法儲存。' };
    }
    var loaded = loadStore();
    var store = loaded.store;
    var activeKey = store.activeMonth || DEFAULT_MONTH;
    store.emergencyFund = cleanV1.emergencyFund;
    store.months[activeKey] = {
      monthlyIncome: cleanV1.monthlyIncome,
      records: cleanV1.records.map(cloneRecord)
    };
    return saveStore(store);
  }

  function clearState() {
    return clearStore();
  }

  global.BudgetData = {
    STORAGE_KEY: STORAGE_KEY,
    LEGACY_STORAGE_KEY: LEGACY_STORAGE_KEY,
    SCHEMA_VERSION: SCHEMA_VERSION,
    DEFAULT_MONTH: DEFAULT_MONTH,
    VALID_CATEGORIES: VALID_CATEGORIES,
    CATEGORY_META: CATEGORY_META,
    MAX_IMPORT_BYTES: MAX_IMPORT_BYTES,
    toNonNegativeInt: toNonNegativeInt,
    isValidMonthKey: isValidMonthKey,
    getCaseAPreset: getCaseAPreset,
    getCaseBPreset: getCaseBPreset,
    createDefaultStore: createDefaultStore,
    cloneStore: cloneStore,
    sanitizeStore: sanitizeStore,
    migrateFromV1: migrateFromV1,
    getSortedMonthKeys: getSortedMonthKeys,
    getMonthSlice: getMonthSlice,
    createEmptyMonthData: createEmptyMonthData,
    addOrSelectMonth: addOrSelectMonth,
    applyPresetToActiveMonth: applyPresetToActiveMonth,
    createRecord: createRecord,
    updateRecord: updateRecord,
    parseAndValidateImport: parseAndValidateImport,
    loadStore: loadStore,
    saveStore: saveStore,
    clearStore: clearStore,
    // 相容層（步驟 2 切換至 v2 API 後可精簡）
    getDefaultState: getDefaultState,
    cloneState: cloneState,
    sanitizeState: sanitizeV1State,
    loadState: loadState,
    saveState: saveState,
    clearState: clearState
  };
})(window);
