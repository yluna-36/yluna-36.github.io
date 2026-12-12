import {workDate, lotEstimate, rowKey, nextRunDay} from "./hours-expiry-credit-v1.js";

const KIND_LABELS = Object.freeze({
  opening: "期初",
  overtime: "加班",
  leave: "调休",
});

const KIND_VALUES = Object.freeze(["opening", "overtime", "leave"]);
const CLAIM_VALUES = Object.freeze(["未标注", "未申报", "待到账", "已申报", "已批准", "已到账", "已由明细替代"]);
const SCOPE_ALL = "all";
const SCOPE_UNKNOWN = "unknown";

let mountCount = 0;
let generatedIdCount = 0;

function pad2(value) {
  return String(value).padStart(2, "0");
}

function currentMonth() { return workDate().slice(0, 7); }
function currentDate() { return workDate(); }

function monthOf(date) {
  if (typeof date !== "string") return "";
  const match = /^(\d{4})-(\d{2})/.exec(date);
  return match ? `${match[1]}-${match[2]}` : "";
}

function monthLabel(month) {
  const match = /^(\d{4})-(\d{2})$/.exec(month);
  if (!match) return month;
  return `${match[1]}年${Number(match[2])}月`;
}

function isValidDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [year, month, day] = date.split("-").map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

function cloneRows(rows) {
  if (!Array.isArray(rows)) return [];
  return rows
    .filter((row) => row && typeof row === "object")
    .map((row) => ({ ...row }));
}

function keyOf(id) {
  return `${typeof id}:${String(id)}`;
}

function rowSignature(row) {
  const keys = Object.keys(row).sort();
  return JSON.stringify(keys.map((key) => [key, row[key]]));
}

function minutesOf(row) {
  const value = Number(row.minutes);
  return Number.isFinite(value) ? value : 0;
}

function formatDuration(totalMinutes) {
  const value = Math.round(Number(totalMinutes) || 0);
  const sign = value < 0 ? "-" : "";
  const absolute = Math.abs(value);
  const hours = Math.floor(absolute / 60);
  const minutes = absolute % 60;

  if (hours > 0 && minutes > 0) return `${sign}${hours} 小时 ${minutes} 分钟`;
  if (hours > 0) return `${sign}${hours} 小时`;
  return `${sign}${minutes} 分钟`;
}

function formatHoursValue(totalMinutes) {
  const value = Number(totalMinutes);
  if (!Number.isFinite(value)) return "";
  return String(Number((value / 60).toFixed(6)));
}

function element(tagName, className, text) {
  const node = document.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function makeOption(value, text) {
  const option = document.createElement("option");
  option.value = value;
  option.textContent = text;
  return option;
}

function makeNewId(rows) {
  const existing = new Set(rows.map((row) => keyOf(row.id)));
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  let id;
  do {
    generatedIdCount += 1;
    id = `hours-${Date.now().toString(36)}-${generatedIdCount.toString(36)}`;
  } while (existing.has(keyOf(id)));
  return id;
}

function saveErrorMessage(error) {
  const status =
    error && (error.status ?? error.statusCode ?? error.response?.status);
  const detail =
    typeof error === "string"
      ? error.trim()
      : error && typeof error.message === "string"
        ? error.message.trim()
        : "";

  if (status === 409 || /conflict|冲突|409/i.test(detail)) {
    return "保存冲突：记录已在其他设备更新，当前输入已保留，请核对后重试。";
  }
  if (detail) return `保存失败：${detail}`;
  return "保存失败，请重试。";
}

/**
 * Mount the work-hours editor inside root.
 *
 * @param {HTMLDivElement} root
 * @param {Array<object>} rows
 * @param {(nextRows: Array<object>) => Promise<unknown>} onSave
 * @returns {(nextRows: Array<object>) => void}
 */
export function mountHours(root, rows, onSave) {
  if (!root || typeof root.replaceChildren !== "function") {
    throw new TypeError("mountHours requires an empty root element.");
  }

  const prefix = `hours-${++mountCount}`;
  const ids = {
    title: `${prefix}-form-title`,
    month: `${prefix}-month`,
    date: `${prefix}-date`,
    kind: `${prefix}-kind`,
    hours: `${prefix}-hours`,
    claim: `${prefix}-claim`,
    note: `${prefix}-note`,
    credit: `${prefix}-credit`,
    expiry: `${prefix}-expiry`,
  };

  let stateRows = cloneRows(rows);
  let selectedMonth = currentMonth();
  let revision = 0;

  let mode = "add";
  let editingKey = null;
  let editBaseSignature = "";
  let editConflict = false;
  let pendingAddId = null;
  let saving = false;
  let errorKind = "";
  let editButtons = [];

  const app = element("div", "hours-app");

  const summary = element("section", "hours-summary");
  const summaryTitle = element("h2", "hours-summary-title", "工时余额");
  summaryTitle.id = `${prefix}-summary-title`;
  summary.setAttribute("aria-labelledby", summaryTitle.id);

  const balanceGrid = element("div", "hours-balance-grid");
  const actualBalanceItem = element("div", "hours-balance-item");
  actualBalanceItem.append(
    element("span", "hours-balance-label", "有入账日的可用估算"),
  );
  const actualBalanceValue = element("strong", "hours-balance-value");
  actualBalanceItem.append(actualBalanceValue);

  const plannedBalanceItem = element("div", "hours-balance-item");
  plannedBalanceItem.append(
    element("span", "hours-balance-label", "两个月内到期提醒"),
  );
  const plannedBalanceValue = element("strong", "hours-balance-value");
  plannedBalanceItem.append(plannedBalanceValue);

  balanceGrid.append(actualBalanceItem, plannedBalanceItem);
  const expirySummary = element("p", "hours-hint");
  const expiryList = element("ul", "hours-expiry-list");
  const expiryRules = element("p", "hours-hint",
    "这是个人估算，不是公司余额。按入账日加 6 个自然月暂算，月底超出则取当月末日；暂按到期日当天仍可用。公司明确给出到期日时优先用该日。已发生且未匹配的调休按加班日从早到晚抵扣，只扣调休当天已入账且未过期的时长；期初或未确认到账的记录不猜日期。提醒在每笔到期前两个自然月开始显示（遇短月取月底）。仅对明确勾选的旧记录按次月 2 日估算；实际入账日优先。");
  const reviewBox = element("section", "hours-review-box");
  const reviewTitle = element("h3", "", "这些记录需要核对");
  reviewTitle.id = `${prefix}-review-title`;
  reviewBox.setAttribute("aria-labelledby", reviewTitle.id);
  const reviewList = element("ul");
  reviewBox.append(reviewTitle, element("p", "hours-hint", "仅在手账内显示。没有公司明细先保留待核对，不把期初总数或账户剩余当作一笔新加班。"), reviewList);
  summary.append(summaryTitle, balanceGrid, expirySummary, expiryList, expiryRules, reviewBox);

  const monthly = element("section", "hours-monthly");
  const filter = element("div", "hours-filter");
  const monthLabelNode = element("label", "hours-filter-label", "月份筛选");
  monthLabelNode.htmlFor = ids.month;
  const monthSelect = element("select", "hours-month-select");
  monthSelect.id = ids.month;
  monthSelect.name = "month";
  filter.append(monthLabelNode, monthSelect);

  const stats = element("div", "hours-stats");
  const overtimeStat = element("div", "hours-stat");
  const overtimeLabel = element("span", "hours-stat-label");
  const overtimeValue = element("strong", "hours-stat-value");
  overtimeStat.append(overtimeLabel, overtimeValue);

  const leaveStat = element("div", "hours-stat");
  const leaveLabel = element("span", "hours-stat-label");
  const leaveValue = element("strong", "hours-stat-value");
  leaveStat.append(leaveLabel, leaveValue);
  stats.append(overtimeStat, leaveStat);
  monthly.append(filter, stats);

  const history = element("section", "hours-history");
  const historyTitle = element("h2", "hours-history-title", "历史记录");
  history.append(historyTitle);

  const table = element("table", "hours-history-table");
  const tableHead = element("thead");
  const headRow = element("tr");
  for (const label of ["日期", "种类", "工时", "状态", "申报状态", "备注", "操作"]) {
    const cell = element("th", "", label);
    cell.scope = "col";
    headRow.append(cell);
  }
  tableHead.append(headRow);
  headRow.insertBefore(element("th", "", "入账 / 到期"), headRow.lastElementChild);
  const tableBody = element("tbody");
  table.append(tableHead, tableBody);

  const emptyHistory = element("p", "hours-empty", "暂无记录");
  emptyHistory.hidden = true;
  history.append(table, emptyHistory);

  const formSection = element("section", "hours-form-section");
  formSection.setAttribute("aria-labelledby", ids.title);
  const formTitle = element("h2", "hours-form-title", "新增工时");
  formTitle.id = ids.title;

  const form = element("form", "hours-form");
  form.noValidate = true;
  form.autocomplete = "off";

  const formError = element("p", "hours-error");
  formError.setAttribute("role", "alert");
  formError.hidden = true;

  const formSuccess = element("p", "hours-success");
  formSuccess.setAttribute("role", "status");
  formSuccess.setAttribute("aria-live", "polite");
  formSuccess.hidden = true;

  const dateField = element("div", "hours-field");
  const dateLabel = element("label", "hours-label", "日期");
  dateLabel.htmlFor = ids.date;
  const dateInput = document.createElement("input");
  dateInput.type = "date";
  dateInput.id = ids.date;
  dateInput.name = "date";
  const dateHint = element("span", "hours-hint", "期初日期可留空");
  dateHint.id = `${prefix}-date-hint`;
  dateInput.setAttribute("aria-describedby", dateHint.id);
  dateField.append(dateLabel, dateInput, dateHint);

  const kindField = element("div", "hours-field");
  const kindLabel = element("label", "hours-label", "种类");
  kindLabel.htmlFor = ids.kind;
  const kindSelect = element("select", "hours-select");
  kindSelect.id = ids.kind;
  kindSelect.name = "kind";
  for (const value of KIND_VALUES) {
    kindSelect.append(makeOption(value, KIND_LABELS[value]));
  }
  kindField.append(kindLabel, kindSelect);

  const hoursField = element("div", "hours-field");
  const hoursLabel = element("label", "hours-label", "小时");
  hoursLabel.htmlFor = ids.hours;
  const hoursInput = document.createElement("input");
  hoursInput.type = "number";
  hoursInput.step = "any";
  hoursInput.min = "0.01";
  hoursInput.inputMode = "decimal";
  hoursInput.required = true;
  hoursInput.id = ids.hours;
  hoursInput.name = "hours";
  const hoursHint = element("span", "hours-hint", "按分钟折算保存");
  hoursHint.id = `${prefix}-hours-hint`;
  hoursInput.setAttribute("aria-describedby", hoursHint.id);
  hoursField.append(hoursLabel, hoursInput, hoursHint);

  const plannedField = element("fieldset", "hours-fieldset");
  const plannedLegend = element("legend", "hours-legend", "计划或已发生");
  const actualChoice = element("label", "hours-radio-label");
  const actualRadio = document.createElement("input");
  actualRadio.type = "radio";
  actualRadio.name = "planned";
  actualRadio.value = "actual";
  actualRadio.checked = true;
  actualChoice.append(actualRadio, document.createTextNode("已发生"));

  const plannedChoice = element("label", "hours-radio-label");
  const plannedRadio = document.createElement("input");
  plannedRadio.type = "radio";
  plannedRadio.name = "planned";
  plannedRadio.value = "planned";
  plannedChoice.append(plannedRadio, document.createTextNode("计划"));
  plannedField.append(plannedLegend, actualChoice, plannedChoice);

  const claimField = element("div", "hours-field");
  const claimLabel = element("label", "hours-label", "申报状态");
  claimLabel.htmlFor = ids.claim;
  const claimSelect = element("select", "hours-select");
  claimSelect.id = ids.claim;
  claimSelect.name = "claim";
  for (const claim of CLAIM_VALUES) {
    claimSelect.append(makeOption(claim, claim));
  }
  claimField.append(claimLabel, claimSelect);

  const creditField = element("div", "hours-field");
  const creditLabel = element("label", "hours-label", "公司入账日（可留空）");
  creditLabel.htmlFor = ids.credit;
  const creditInput = element("input");
  creditInput.id = ids.credit; creditInput.type = "date";
  creditField.append(creditLabel, creditInput, element("span", "hours-hint", "请填实际入账日；批准或申报不等于到账。"));
  const estimateField = element("div", "hours-field");
  const estimateLabel = element("label", "hours-label");
  const estimateInput = element("input");
  estimateInput.type = "checkbox";
  estimateLabel.append(estimateInput, document.createTextNode(" 旧记录：按加班次月 2 日估算入账（非实际日期）"));
  estimateField.append(estimateLabel, element("span", "hours-hint", "仅对已有且确认到账的旧加班启用。不会填写或改写实际入账日。"));
  const expiryField = element("div", "hours-field");
  const expiryLabel = element("label", "hours-label", "公司到期日（可留空）");
  expiryLabel.htmlFor = ids.expiry;
  const expiryInput = element("input");
  expiryInput.id = ids.expiry; expiryInput.type = "date";
  expiryField.append(expiryLabel, expiryInput, element("span", "hours-hint", "如公司系统有明确日期，按它覆盖个人估算"));

  const noteField = element("div", "hours-field");
  const noteLabel = element("label", "hours-label", "备注");
  noteLabel.htmlFor = ids.note;
  const noteInput = document.createElement("textarea");
  noteInput.id = ids.note;
  noteInput.name = "note";
  noteInput.rows = 2;
  noteField.append(noteLabel, noteInput);

  const actions = element("div", "hours-actions");
  const submitButton = element("button", "hours-submit", "保存");
  submitButton.type = "submit";
  const cancelButton = element("button", "hours-cancel", "取消编辑");
  cancelButton.type = "button";
  cancelButton.hidden = true;
  actions.append(submitButton, cancelButton);

  form.append(
    formError,
    formSuccess,
    dateField,
    kindField,
    hoursField,
    plannedField,
    claimField,
    creditField,
    estimateField,
    expiryField,
    noteField,
    actions,
  );
  formSection.append(formTitle, form);
  app.append(summary, monthly, history, formSection);

  function inScope(row) {
    if (selectedMonth === SCOPE_ALL) return true;
    if (selectedMonth === SCOPE_UNKNOWN) return !row.date;
    return monthOf(row.date) === selectedMonth;
  }

  const explanations = {
    leaveMinutes:"缺有效工时：按实际使用的调休小时数补填。",
    leaveDate:"缺调休实际日期：补填公司实际扣减的日期。",
    creditMinutes:"缺有效工时：按该笔实际入账的小时数补填。",
    workDate:"缺加班日期：补填实际加班日。",
    invalidCreditDate:"入账日无效：核对后重新选择。",
    missingCreditDate:"缺公司入账日：请填写实际日期；仅旧记录可在已确认到账后手动选为次月 2 日估算。",
    creditBeforeWork:"入账早于加班：请核对两个日期。",
    invalidExpiry:"公司到期日无效：重新选择；没有官方日期则留空并保留暂算。",
    expiryBeforeCredit:"到期早于入账：请核对公司明细。",
    pendingConflict:"未申报或待到账却填写了入账/到期日，请根据公司记录更正状态或日期。",
    openingSnapshot:"期初总数没有逐笔到期信息：先核对并补全公司批次明细；确认替代后把期初标成「已由明细替代」，不要把净余额当新加班重复扣减。",
  };
  function reviewItem(issue) {
    const label = `${issue.date || "日期未填"} · ${KIND_LABELS[issue.kind] || "记录"}`;
    const reason = issue.code === "unmatchedLeave"
      ? `有 ${formatDuration(issue.missingMinutes)} 未匹配到当时有效的加班批次。先核对调休日期和工时，再补对应的入账明细；不要重复补记调休。`
      : explanations[issue.code];
    const li = element("li");
    li.append(element("strong", "", label), element("p", "", reason));
    {
      const btn = element("button", "hours-edit", "打开记录核对");
      btn.type = "button";
      btn.addEventListener("click", () => { startEdit(issue.id); });
      li.append(btn);
    }
    return li;
  }
  let calculated;
  function renderBalance() {
    calculated = lotEstimate(stateRows);
    const v = calculated;
    actualBalanceValue.textContent = !v.lots.length && !v.complete ? "资料待补" : formatDuration(v.available);
    plannedBalanceValue.textContent = !v.complete ? "资料待补" : formatDuration(v.soon);
    expirySummary.textContent = [
      v.unknown ? `尚不能核对入账的记录：${formatDuration(v.unknown)}` : "",
      v.lots.some(l=>l.inferredCredit) ? "部分已到账记录按加班次月 2 日估算" : "",
      v.unmatched ? `尚无法匹配批次的已发生调休：${formatDuration(v.unmatched)}` : "",
      v.pending ? `未申报或未到账：${formatDuration(v.pending)}` : "",
      v.expired ? `已到期未使用：${formatDuration(v.expired)}` : "",
      v.planned ? `计划调休（未扣减）：${formatDuration(v.planned)}` : "",
    ].filter(Boolean).join("；");
    expiryList.replaceChildren(...v.lots.filter(l=>l.remaining && l.state!=="可用" && l.state!=="已到期").sort((a,b)=>a.expiry.localeCompare(b.expiry)).map(l=>
      element("li", "", `${l.expiry}${l.explicit?"（公司）":"（暂算）"} · ${formatDuration(l.remaining)} · ${l.state}（${l.reminderOn} 起提醒）`)));
    expiryList.hidden = !expiryList.childElementCount;
    reviewBox.hidden = v.complete;
    reviewList.replaceChildren(...v.issues.map(reviewItem));
  }

  function renderMonthOptions() {
    const months = new Set([currentMonth()]);
    if (selectedMonth !== SCOPE_ALL && selectedMonth !== SCOPE_UNKNOWN) {
      months.add(selectedMonth);
    }

    for (const row of stateRows) {
      const month = monthOf(row.date);
      if (month) months.add(month);
    }

    const ordered = [...months].sort((left, right) =>
      right.localeCompare(left),
    );
    const options = [
      makeOption(SCOPE_ALL, "全部月份"),
      makeOption(SCOPE_UNKNOWN, "日期未知"),
      ...ordered.map((month) => makeOption(month, monthLabel(month))),
    ];

    monthSelect.replaceChildren(...options);
    monthSelect.value = selectedMonth;
    if (!monthSelect.value) {
      selectedMonth = SCOPE_ALL;
      monthSelect.value = selectedMonth;
    }
  }

  function selectedScopeLabel(kindLabel) {
    if (selectedMonth === SCOPE_ALL) return `全部实际${kindLabel}`;
    if (selectedMonth === SCOPE_UNKNOWN) return `未知日期实际${kindLabel}`;
    if (selectedMonth === currentMonth()) return `本月实际${kindLabel}`;
    return `${monthLabel(selectedMonth)}实际${kindLabel}`;
  }

  function renderStats() {
    const scopeRows = stateRows.filter(inScope);
    const overtime = scopeRows.reduce(
      (total, row) =>
        row.kind === "overtime" && !row.planned
          ? total + minutesOf(row)
          : total,
      0,
    );
    const leave = scopeRows.reduce(
      (total, row) =>
        row.kind === "leave" && !row.planned ? total + minutesOf(row) : total,
      0,
    );

    overtimeLabel.textContent = selectedScopeLabel("加班");
    leaveLabel.textContent = selectedScopeLabel("调休");
    overtimeValue.textContent = formatDuration(overtime);
    leaveValue.textContent = formatDuration(leave);
  }

  function renderHistory() {
    const fragment = document.createDocumentFragment();
    editButtons = [];

    for (const row of stateRows) {
      if (!inScope(row)) continue;

      const tr = element(
        "tr",
        row.planned
          ? "hours-record hours-record--planned"
          : "hours-record",
      );

      tr.append(
        element(
          "td",
          "hours-record-date",
          typeof row.date === "string" && row.date
            ? row.date
            : "日期未知",
        ),
      );

      const kind = KIND_LABELS[row.kind] ?? String(row.kind ?? "");
      tr.append(element("td", "hours-record-kind", kind));
      tr.append(
        element("td", "hours-record-minutes", formatDuration(minutesOf(row))),
      );
      tr.append(
        element(
          "td",
          "hours-record-status",
          row.planned ? "计划" : "已发生",
        ),
      );
      tr.append(
        element(
          "td",
          "hours-record-claim",
          typeof row.claim === "string" ? row.claim : "",
        ),
      );
      tr.append(
        element(
          "td",
          "hours-record-note",
          typeof row.note === "string" ? row.note : "",
        ),
      );

      const lot = calculated?.byRow.get(rowKey(row));
      const dateInfo = lot ? [
        lot.credit ? `入账：${lot.credit}${lot.inferredCredit?"（次月 2 日估算）":""}` : "",
        lot.expiry ? `到期：${lot.expiry}${lot.explicit?"（公司）":"（暂算）"}` : "",
        lot.state,
        !lot.state.includes("待核对") && !row.planned && lot.credit && !lot.state.includes("不计余额")
          ? `剩余 ${formatDuration(lot.remaining)}` : "",
      ].filter(Boolean).join("；") : "—";
      tr.append(element("td", "hours-record-expiry", dateInfo));
      const actionCell = element("td", "hours-record-actions");
      const editButton = element("button", "hours-edit", "编辑");
      editButton.type = "button";
      editButton.addEventListener("click", () => startEdit(row.id));
      actionCell.append(editButton);
      tr.append(actionCell);
      fragment.append(tr);
      editButtons.push(editButton);
    }

    tableBody.replaceChildren(fragment);
    const isEmpty = tableBody.childElementCount === 0;
    table.hidden = isEmpty;
    emptyHistory.hidden = !isEmpty;
  }

  function canEstimateLegacy() {
    if (mode!=="edit" || kindSelect.value!=="overtime" || plannedRadio.checked || claimSelect.value!=="已到账" || creditInput.value) return false;
    const prior=stateRows.find(row=>keyOf(row.id)===editingKey);
    return Boolean(prior && prior.kind==="overtime" && prior.claim==="已到账" && !prior.planned && !prior.creditedOn && prior.date===dateInput.value && isValidDate(prior.date) && prior.date<="2026-12-12" && nextRunDay(prior.date)<=currentDate());
  }

  function refreshControls() {
    estimateField.hidden = !canEstimateLegacy();
    estimateInput.disabled = saving || estimateField.hidden;
    creditField.hidden = expiryField.hidden = kindSelect.value !== "overtime";
    creditInput.disabled = expiryInput.disabled = saving || kindSelect.value !== "overtime";
    const replacedOption = [...claimSelect.options].find(option => option.value==="已由明细替代");
    replacedOption.hidden = replacedOption.disabled = kindSelect.value !== "opening";
    if (replacedOption.disabled && claimSelect.value===replacedOption.value) claimSelect.value="未标注";
    submitButton.disabled = saving || editConflict;
    submitButton.textContent = saving ? "保存中…" : "保存";
    cancelButton.disabled = saving;
    form.setAttribute("aria-busy", saving ? "true" : "false");
    for (const button of editButtons) button.disabled = saving;
  }

  function render() {
    renderBalance();
    renderMonthOptions();
    renderStats();
    renderHistory();
    refreshControls();
  }

  function clearError(onlyKind) {
    if (onlyKind && errorKind !== onlyKind) return;
    errorKind = "";
    formError.textContent = "";
    formError.hidden = true;
  }

  function clearMessages() {
    clearError();
    formSuccess.hidden = true;
    formSuccess.textContent = "";
  }

  function showError(message, kind = "general") {
    errorKind = kind;
    formSuccess.hidden = true;
    formSuccess.textContent = "";
    formError.textContent = message;
    formError.hidden = false;
  }

  function showSuccess(message) {
    clearError();
    formError.hidden = true;
    formSuccess.textContent = message;
    formSuccess.hidden = false;
  }

  function resetAddForm() {
    mode = "add";
    editingKey = null;
    editBaseSignature = "";
    editConflict = false;
    pendingAddId = null;
    formTitle.textContent = "新增工时";
    cancelButton.hidden = true;
    formSection.classList.remove("is-editing");
    dateInput.value = currentDate();
    kindSelect.value = "overtime";
    hoursInput.value = "";
    actualRadio.checked = true;
    plannedRadio.checked = false;
    claimSelect.value = "未标注";
    noteInput.value = "";
    creditInput.value = "";
    estimateInput.checked = false;
    expiryInput.value = "";
    dateInput.required = true;
    refreshControls();
  }

  function setEditMode(row) {
    if (saving) return;

    mode = "edit";
    editingKey = keyOf(row.id);
    editBaseSignature = rowSignature(row);
    editConflict = false;
    pendingAddId = null;

    formTitle.textContent = "编辑工时";
    cancelButton.hidden = false;
    formSection.classList.add("is-editing");

    dateInput.value = typeof row.date === "string" ? row.date : "";
    kindSelect.value = KIND_VALUES.includes(row.kind) ? row.kind : "overtime";
    hoursInput.value = formatHoursValue(minutesOf(row));
    actualRadio.checked = !row.planned;
    plannedRadio.checked = Boolean(row.planned);
    claimSelect.value = CLAIM_VALUES.includes(row.claim)
      ? row.claim
      : row.claim==="未登记" ? "未申报" : "未标注";
    noteInput.value = typeof row.note === "string" ? row.note : "";
    creditInput.value = row.creditedOn ?? "";
    estimateInput.checked = row.legacyCreditEstimate===true;
    expiryInput.value = row.expiresOn ?? "";
    dateInput.required = kindSelect.value !== "opening";

    clearMessages();
    refreshControls();
    dateInput.focus();
  }

  function startEdit(id) {
    if (saving) return;
    const row = stateRows.find((candidate) => keyOf(candidate.id) === keyOf(id));
    if (!row) return;
    setEditMode(row);
  }

  function findEditedRow() {
    if (editingKey === null) return null;
    return (
      stateRows.find((row) => keyOf(row.id) === editingKey) ?? null
    );
  }

  function hasStaleEdit() {
    const row = findEditedRow();
    return !row || rowSignature(row) !== editBaseSignature;
  }

  function readDraft() {
    const date = dateInput.value;
    const kind = kindSelect.value;
    const claim = claimSelect.value;
    const hoursText = hoursInput.value.trim();
    const creditedOn = kind === "overtime" ? creditInput.value : "";
    const expiresOn = kind === "overtime" ? expiryInput.value : "";
    const legacyCreditEstimate=canEstimateLegacy() && estimateInput.checked;
    if (legacyCreditEstimate && expiresOn && expiresOn<nextRunDay(date)) return {error:"公司到期日不能早于估算入账日。"};
    if ((creditedOn && (!isValidDate(creditedOn) || (date && creditedOn < date))) ||
        (expiresOn && (!isValidDate(expiresOn) || (creditedOn && expiresOn < creditedOn)))) {
      return {error:"请核对日期：入账不得早于记录日，到期不得早于入账。"};
    }
    if ((creditedOn || expiresOn) && plannedRadio.checked) return {error:"计划记录不能填实际入账或公司到期日。"};
    if ((creditedOn || expiresOn) && kind==="overtime" && ["未申报","待到账"].includes(claim)) return {error:"未申报或待到账记录不能填实际入账或公司到期日。"};

    if (!KIND_VALUES.includes(kind)) {
      return { error: "请选择有效的工时种类。" };
    }
    if (date && !isValidDate(date)) {
      return { error: "请选择有效的日期。" };
    }
    if (!date && kind !== "opening") {
      return { error: "请选择日期；只有期初可以保留未知日期。" };
    }
    if (!CLAIM_VALUES.includes(claim) || (claim==="已由明细替代" && kind!=="opening")) {
      return { error: "请选择有效的申报状态。" };
    }
    if (!hoursText) {
      return { error: "请输入工时小时数。" };
    }

    const hours = Number(hoursText);
    if (!Number.isFinite(hours) || hours <= 0) {
      return { error: "请输入大于 0 的小时数。" };
    }

    const minutes = Math.round(hours * 60);
    if (!Number.isSafeInteger(minutes) || minutes <= 0) {
      return { error: "小时数过小，至少需要 1 分钟。" };
    }

    return {
      draft: {
        date,
        kind,
        minutes,
        planned: plannedRadio.checked,
        claim,
        note: noteInput.value,
        creditedOn,
        expiresOn,
        legacyCreditEstimate,
      },
    };
  }

  function buildNextRows(draft) {
    if (mode === "edit") {
      const index = stateRows.findIndex(
        (row) => keyOf(row.id) === editingKey,
      );
      if (index < 0 || rowSignature(stateRows[index]) !== editBaseSignature) {
        return { conflict: true };
      }

      const nextRows = stateRows.slice();
      nextRows[index] = { ...stateRows[index], ...draft };
      return { nextRows };
    }

    if (!pendingAddId) pendingAddId = makeNewId(stateRows);
    const {legacyCreditEstimate: _unused, ...newDraft}=draft;
    return {
      nextRows: [...stateRows, { id: pendingAddId, ...newDraft }],
    };
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    clearMessages();

    if (mode === "edit" && (editConflict || hasStaleEdit())) {
      editConflict = true;
      showError(
        "记录冲突：这条记录已在其他设备更新，当前编辑内容已保留。请取消编辑后查看最新数据。",
        "stale",
      );
      refreshControls();
      return;
    }

    const parsed = readDraft();
    if (parsed.error) {
      showError(parsed.error, "validation");
      return;
    }

    const built = buildNextRows(parsed.draft);
    if (built.conflict) {
      editConflict = true;
      showError(
        "记录冲突：这条记录已在其他设备更新，当前编辑内容已保留。请取消编辑后查看最新数据。",
        "stale",
      );
      refreshControls();
      return;
    }

    if (typeof onSave !== "function") {
      showError("保存失败：保存服务不可用。", "save");
      return;
    }

    const nextRows = built.nextRows;
    const revisionAtSave = revision;
    saving = true;
    refreshControls();

    try {
      await onSave(cloneRows(nextRows));

      if (revision !== revisionAtSave) {
        if (mode === "edit" && hasStaleEdit()) editConflict = true;
        showError(
          "保存已确认，但保存期间数据已在其他设备更新。最新数据已显示，当前输入已保留，请核对。",
          "concurrent",
        );
        return;
      }

      stateRows = nextRows;
      revision += 1;
      resetAddForm();
      render();
      showSuccess("保存成功。");
    } catch (error) {
      showError(saveErrorMessage(error), "save");
    } finally {
      saving = false;
      refreshControls();
    }
  }

  function updateRows(nextRows) {
    stateRows = cloneRows(nextRows);
    revision += 1;

    if (mode === "edit") {
      const stale = hasStaleEdit();
      if (stale) {
        editConflict = true;
        showError(
          "记录冲突：这条记录已在其他设备更新，当前编辑内容已保留。请取消编辑后查看最新数据。",
          "stale",
        );
      } else if (editConflict) {
        editConflict = false;
        if (errorKind === "stale") clearError("stale");
      }
    }

    render();
  }

  monthSelect.addEventListener("change", () => {
    selectedMonth = monthSelect.value;
    renderStats();
    renderHistory();
    refreshControls();
  });

  kindSelect.addEventListener("change", () => {
    refreshControls();
    dateInput.required = kindSelect.value !== "opening";
  });

  for (const input of [dateInput, creditInput, claimSelect, actualRadio, plannedRadio]) input.addEventListener("change", refreshControls);
  form.addEventListener("submit", handleSubmit);

  cancelButton.addEventListener("click", () => {
    if (saving) return;
    resetAddForm();
    clearMessages();
  });

  resetAddForm();
  render();
  root.replaceChildren(app);

  return updateRows;
}
