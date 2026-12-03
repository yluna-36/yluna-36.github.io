/**
 * 任务排期视图。
 *
 * createPlanner(root, { save, openTask }) 返回 render(tasks)。
 * 所有内容均通过 DOM 节点与 textContent 创建，不依赖任何第三方库。
 */

const HALF_HOUR_MS = 30 * 60 * 1000;
const STATUS_META = Object.freeze({
  active: { label: '进行中', className: 'is-active' },
  blocked: { label: '受阻', className: 'is-blocked' },
  paused: { label: '暂停', className: 'is-paused' },
});
const WEEKDAYS = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];

let plannerSequence = 0;

function createNode(tagName, className, text, doc) {
  const node = doc.createElement(tagName);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function buildButton(label, action, className, doc) {
  const node = createNode('button', className, label, doc);
  node.type = 'button';
  if (action) node.dataset.action = action;
  return node;
}

function pad2(value) {
  return String(value).padStart(2, '0');
}

function startOfLocalDay(value) {
  const date = value instanceof Date ? value : new Date(value);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
}

function addLocalDays(date, amount) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount, 0, 0, 0, 0);
}

function sameLocalDay(left, right) {
  return (
    left.getFullYear() === right.getFullYear() &&
    left.getMonth() === right.getMonth() &&
    left.getDate() === right.getDate()
  );
}

function parseDate(value) {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? null : value;
  }
  if (typeof value !== 'string' && typeof value !== 'number') return null;
  if (value === '') return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatTime(date) {
  return `${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function formatMonthDay(date) {
  return `${date.getMonth() + 1}月${date.getDate()}日`;
}

function formatFullDate(date) {
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日 ${
    WEEKDAYS[date.getDay()]
  }`;
}

function toDateTimeLocal(date) {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(
    date.getDate(),
  )}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

function defaultSlotRange(day) {
  const now = new Date();
  let start;

  if (sameLocalDay(day, now)) {
    const candidate = new Date(now);
    candidate.setSeconds(0, 0);
    const remainder = candidate.getMinutes() % 30;
    if (remainder !== 0) {
      candidate.setMinutes(candidate.getMinutes() + (30 - remainder));
    }
    if (sameLocalDay(candidate, day)) {
      start = candidate;
    } else {
      // 临近午夜时仍给当天保留一个可用的半小时时间段。
      start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 23, 30, 0, 0);
    }
  } else {
    start = new Date(day.getFullYear(), day.getMonth(), day.getDate(), 9, 0, 0, 0);
  }

  return {
    start,
    end: new Date(start.getTime() + HALF_HOUR_MS),
  };
}

function cloneTasks(source) {
  if (!Array.isArray(source)) return [];
  return source
    .filter((task) => task && typeof task === 'object')
    .map((task) => ({
      ...task,
      calendarSlots: (Array.isArray(task.calendarSlots) ? task.calendarSlots : [])
        .filter((slot) => slot && typeof slot === 'object')
        .map((slot) => ({ ...slot })),
    }));
}

function statusMeta(status) {
  return (
    STATUS_META[status] || {
      label: status ? String(status) : '未设置',
      className: 'is-unknown',
    }
  );
}

function displayTaskTitle(task) {
  if (typeof task.title === 'string' && task.title.trim()) return task.title.trim();
  return '未命名任务';
}

function defaultSlotTitle(task) {
  if (typeof task.nextAction === 'string' && task.nextAction.trim()) {
    return task.nextAction.trim();
  }
  return displayTaskTitle(task);
}

function describeError(error) {
  if (error instanceof Error && typeof error.message === 'string' && error.message.trim()) {
    return error.message.trim();
  }
  if (typeof error === 'string' && error.trim()) return error.trim();
  return '请稍后重试。';
}

function createSlotId() {
  if (
    typeof globalThis.crypto === 'object' &&
    globalThis.crypto &&
    typeof globalThis.crypto.randomUUID === 'function'
  ) {
    try {
      return globalThis.crypto.randomUUID();
    } catch {
      // 非安全上下文等情况下退回本地唯一标识，保存仍可继续。
    }
  }
  return `slot-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

/**
 * @param {HTMLElement} root
 * @param {{ save: (taskId: string, slot: object, previousSlot: object|null) => Promise<void>, openTask?: (taskId: string) => void }} options
 * @returns {(tasks: Array<object>) => void}
 */
export function createPlanner(root, options = {}) {
  if (!root || root.nodeType !== 1) {
    throw new TypeError('createPlanner 需要一个有效的根元素。');
  }
  if (!options || typeof options.save !== 'function') {
    throw new TypeError('createPlanner 需要 save(taskId, slot, previousSlotOrNull) 函数。');
  }

  const save = options.save;
  const openTask = typeof options.openTask === 'function' ? options.openTask : null;
  const documentRef = root.ownerDocument || document;
  const idPrefix = `task-planner-${++plannerSequence}`;
  const element = (tagName, className, text) =>
    createNode(tagName, className, text, documentRef);
  const button = (label, action, className) =>
    buildButton(label, action, className, documentRef);

  let tasks = [];
  let availability = null;
  let selectedDate = startOfLocalDay(new Date());

  root.classList.add('task-planner');
  root.replaceChildren();

  /* --------------------------------------------------------------------- */
  /* 基础结构                                                              */
  /* --------------------------------------------------------------------- */

  const header = element('header', 'task-planner__header');
  const titleWrap = element('div', 'task-planner__title-wrap');
  const heading = element('h2', 'task-planner__heading');
  heading.id = `${idPrefix}-heading`;
  const dateLine = element('p', 'task-planner__date');
  const createButton = button('新建排期', 'create', 'task-planner__button task-planner__button--primary');
  titleWrap.append(heading, dateLine);
  header.append(titleWrap, createButton);

  const toolbar = element('div', 'task-planner__toolbar');
  const nav = element('nav', 'task-planner__nav');
  nav.setAttribute('aria-label', '日期导航');
  const previousButton = button('← 前一天', 'previous-day', 'task-planner__nav-button');
  previousButton.setAttribute('aria-label', '查看前一天');
  const todayButton = button('今天', 'today', 'task-planner__nav-button');
  const nextButton = button('后一天 →', 'next-day', 'task-planner__nav-button');
  nextButton.setAttribute('aria-label', '查看后一天');
  const datePicker = element('input', 'task-planner__nav-button');
  datePicker.type = 'date';
  datePicker.classList.add('task-planner__date-picker');
  datePicker.setAttribute('aria-label', '跳到日期');
  datePicker.addEventListener('change', () => {
    if (datePicker.value) { selectedDate = new Date(datePicker.value + 'T00:00'); renderView(true); }
  });
  nav.append(previousButton, todayButton, nextButton);
  const summary = element('p', 'task-planner__summary');
  toolbar.append(nav, datePicker, summary);

  const busyLine = element('p', 'task-planner__summary');
  const content = element('section', 'task-planner__content');
  content.setAttribute('aria-labelledby', heading.id);
  const list = element('div', 'task-planner__list');
  content.append(busyLine, list);

  const liveRegion = element('p', 'task-planner__sr-only');
  liveRegion.setAttribute('role', 'status');
  liveRegion.setAttribute('aria-live', 'polite');
  liveRegion.setAttribute('aria-atomic', 'true');

  /* --------------------------------------------------------------------- */
  /* 编辑对话框                                                            */
  /* --------------------------------------------------------------------- */

  const editorDialog = element('dialog', 'task-planner__dialog');
  editorDialog.id = `${idPrefix}-editor`;
  editorDialog.setAttribute('aria-labelledby', `${idPrefix}-editor-title`);

  const editorForm = element('form', 'task-planner__form');
  editorForm.noValidate = true;
  editorForm.setAttribute('autocomplete', 'off');

  const editorTitle = element('h3', 'task-planner__dialog-title', '新建排期');
  editorTitle.id = `${idPrefix}-editor-title`;
  const editorHint = element(
    'p',
    'task-planner__dialog-hint',
    '时间按本机时区显示。',
  );
  const editorHeading = element('div', 'task-planner__dialog-heading');
  editorHeading.append(editorTitle, editorHint);

  const taskSelect = element('select', 'task-planner__select');
  taskSelect.id = `${idPrefix}-task`;
  taskSelect.required = true;
  const taskField = field('任务', taskSelect);

  const titleInput = element('input', 'task-planner__input');
  titleInput.id = `${idPrefix}-title`;
  titleInput.type = 'text';
  titleInput.maxLength = 160;
  titleInput.placeholder = '默认使用下一步或任务名';
  const titleField = field('排期标题', titleInput, '留空时自动使用下一步或任务名。');

  const startInput = element('input', 'task-planner__input');
  startInput.id = `${idPrefix}-start`;
  startInput.type = 'datetime-local';
  startInput.required = true;
  startInput.step = '300';

  const endInput = element('input', 'task-planner__input');
  endInput.id = `${idPrefix}-end`;
  endInput.type = 'datetime-local';
  endInput.required = true;
  endInput.step = '300';

  const startField = field('开始时间', startInput);
  const endField = field('结束时间', endInput);
  const timeGrid = element('div', 'task-planner__time-grid');
  timeGrid.append(startField, endField);

  const editorError = element('p', 'task-planner__error');
  editorError.id = `${idPrefix}-editor-error`;
  editorError.setAttribute('role', 'alert');
  editorError.tabIndex = -1;
  editorError.hidden = true;
  editorForm.setAttribute('aria-describedby', editorError.id);

  const editorActions = element('div', 'task-planner__dialog-actions');
  const editorCancelButton = button('取消', '', 'task-planner__button');
  const editorSaveButton = button('保存排期', '', 'task-planner__button task-planner__button--primary');
  editorSaveButton.type = 'submit';
  editorActions.append(editorCancelButton, editorSaveButton);

  editorForm.append(editorHeading, taskField, titleField, timeGrid, editorError, editorActions);
  editorDialog.append(editorForm);

  /* --------------------------------------------------------------------- */
  /* 取消确认对话框                                                        */
  /* --------------------------------------------------------------------- */

  const confirmDialog = element('dialog', 'task-planner__dialog task-planner__dialog--confirm');
  confirmDialog.id = `${idPrefix}-confirm`;
  confirmDialog.setAttribute('aria-labelledby', `${idPrefix}-confirm-title`);
  confirmDialog.setAttribute('aria-describedby', `${idPrefix}-confirm-message`);
  const confirmTitle = element('h3', 'task-planner__dialog-title', '取消排期');
  confirmTitle.id = `${idPrefix}-confirm-title`;
  const confirmMessage = element('p', 'task-planner__dialog-text');
  confirmMessage.id = `${idPrefix}-confirm-message`;
  const confirmError = element('p', 'task-planner__error');
  confirmError.setAttribute('role', 'alert');
  confirmError.tabIndex = -1;
  confirmError.hidden = true;
  const confirmActions = element('div', 'task-planner__dialog-actions');
  const confirmBackButton = button('返回', '', 'task-planner__button');
  const confirmCancelButton = button(
    '确认取消',
    '',
    'task-planner__button task-planner__button--danger',
  );
  confirmActions.append(confirmBackButton, confirmCancelButton);
  confirmDialog.append(confirmTitle, confirmMessage, confirmError, confirmActions);

  root.append(header, toolbar, content, liveRegion, editorDialog, confirmDialog);

  /* --------------------------------------------------------------------- */
  /* 状态与提示                                                            */
  /* --------------------------------------------------------------------- */

  let editorMode = 'create';
  let editorSlot = null;
  let editorBusy = false;
  let editorReturnFocus = null;
  let titleDirty = false;
  let endTouched = false;

  let confirmContext = null;
  let confirmBusy = false;
  let confirmReturnFocus = null;

  function field(labelText, control, hintText) {
    const wrapper = element('div', 'task-planner__field');
    const label = element('label', 'task-planner__label', labelText);
    label.htmlFor = control.id;
    wrapper.append(label);
    if (hintText) {
      const hint = element('p', 'task-planner__hint', hintText);
      wrapper.append(hint);
    }
    wrapper.append(control);
    return wrapper;
  }

  function findTask(taskId) {
    if (taskId === undefined || taskId === null) return null;
    return tasks.find((task) => String(task.id) === String(taskId)) || null;
  }

  function findSlot(task, slotId) {
    if (!task || slotId === undefined || slotId === null) return null;
    return (
      task.calendarSlots.find((slot) => String(slot.id) === String(slotId)) || null
    );
  }

  function focusElement(target) {
    if (!target || typeof target.focus !== 'function') return;
    if (target.isConnected === false) return;
    try {
      target.focus({ preventScroll: true });
    } catch {
      target.focus();
    }
  }

  function openModal(dialog, initialFocus) {
    if (dialog.open) return;
    if (typeof dialog.showModal === 'function') {
      try {
        dialog.showModal();
      } catch {
        dialog.setAttribute('open', '');
      }
    } else {
      dialog.setAttribute('open', '');
    }
    queueMicrotask(() => focusElement(initialFocus));
  }

  function closeModal(dialog, value) {
    if (typeof dialog.close === 'function' && dialog.open) {
      try {
        dialog.close(value);
        return;
      } catch {
        // 测试环境或旧浏览器可能未实现 close()，下面用 open 属性兜底。
      }
    }
    dialog.removeAttribute('open');
    const view = documentRef.defaultView;
    if (view && typeof view.Event === 'function') {
      dialog.dispatchEvent(new view.Event('close'));
    } else if (typeof documentRef.createEvent === 'function') {
      const closeEvent = documentRef.createEvent('Event');
      closeEvent.initEvent('close', false, false);
      dialog.dispatchEvent(closeEvent);
    }
  }

  function announce(message) {
    liveRegion.textContent = '';
    queueMicrotask(() => {
      liveRegion.textContent = message;
    });
  }

  function clearEditorError() {
    editorError.textContent = '';
    editorError.hidden = true;
    startInput.removeAttribute('aria-invalid');
    endInput.removeAttribute('aria-invalid');
    taskSelect.removeAttribute('aria-invalid');
  }

  function showEditorError(message, shouldFocus = true) {
    editorError.textContent = message;
    editorError.hidden = false;
    if (shouldFocus) focusElement(editorError);
  }

  function clearConfirmError() {
    confirmError.textContent = '';
    confirmError.hidden = true;
  }

  function showConfirmError(message) {
    confirmError.textContent = message;
    confirmError.hidden = false;
    focusElement(confirmError);
  }

  function setEditorBusy(busy) {
    editorBusy = busy;
    editorForm.setAttribute('aria-busy', busy ? 'true' : 'false');
    editorSaveButton.disabled = busy;
    editorCancelButton.disabled = busy;
    taskSelect.disabled = busy || editorMode === 'edit' || tasks.length === 0;
    titleInput.disabled = busy;
    startInput.disabled = busy;
    endInput.disabled = busy;
    editorSaveButton.textContent = busy
      ? '保存中…'
      : editorMode === 'edit'
        ? '保存修改'
        : '保存排期';
  }

  function setConfirmBusy(busy) {
    confirmBusy = busy;
    confirmCancelButton.disabled = busy;
    confirmBackButton.disabled = busy;
    confirmCancelButton.textContent = busy ? '取消中…' : '确认取消';
  }

  /* --------------------------------------------------------------------- */
  /* 任务下拉                                                              */
  /* --------------------------------------------------------------------- */

  function fillTaskSelect(selectedTaskId) {
    taskSelect.replaceChildren();

    if (tasks.length === 0) {
      const emptyOption = element('option', '', '当前没有任务');
      emptyOption.value = '';
      emptyOption.disabled = true;
      emptyOption.selected = true;
      taskSelect.append(emptyOption);
      taskSelect.disabled = true;
      return;
    }

    taskSelect.disabled = false;
    const placeholder = element('option', '', '请选择任务');
    placeholder.value = '';
    placeholder.disabled = true;
    taskSelect.append(placeholder);

    for (const task of tasks.filter(t => STATUS_META[t.status] || (editorMode === 'edit' && t.id === selectedTaskId))) {
      const meta = statusMeta(task.status);
      const option = element(
        'option',
        '',
        `${displayTaskTitle(task)}（${meta.label}）`,
      );
      option.value = String(task.id);
      taskSelect.append(option);
    }

    if (selectedTaskId !== undefined && selectedTaskId !== null) {
      const desired = String(selectedTaskId);
      if (Array.from(taskSelect.options).some((option) => option.value === desired)) {
        taskSelect.value = desired;
        return;
      }
    }

    const firstActive = tasks.find((task) => task.status === 'active') || tasks[0];
    if (firstActive && [...taskSelect.options].some(o => o.value === String(firstActive.id))) taskSelect.value = String(firstActive.id);
  }

  /* --------------------------------------------------------------------- */
  /* 打开编辑器                                                            */
  /* --------------------------------------------------------------------- */

  function openCreate(preferredTaskId, trigger) {
    if (editorDialog.open) return;

    const preferred = findTask(preferredTaskId);
    const activeTask = tasks.find((task) => task.status === 'active');
    const task = preferred || activeTask || tasks.find(t => STATUS_META[t.status]) || null;
    const range = defaultSlotRange(selectedDate);

    editorMode = 'create';
    editorSlot = null;
    titleDirty = false;
    endTouched = false;
    editorReturnFocus = trigger || documentRef.activeElement;

    fillTaskSelect(task ? task.id : undefined);
    titleInput.value = task ? defaultSlotTitle(task) : '';
    startInput.value = toDateTimeLocal(range.start);
    endInput.value = toDateTimeLocal(range.end);
    endInput.min = startInput.value;
    clearEditorError();
    editorTitle.textContent = '新建排期';
    editorSaveButton.textContent = '保存排期';
    editorSaveButton.disabled = false;
    editorCancelButton.disabled = false;
    setEditorBusy(false);

    if (tasks.length === 0) {
      showEditorError('当前没有任务，请先创建任务后再安排排期。', false);
    }

    openModal(editorDialog, tasks.length === 0 ? titleInput : taskSelect);
  }

  function openEdit(task, slot, trigger) {
    if (editorDialog.open || !task || !slot) return;

    const start = parseDate(slot.start);
    const end = parseDate(slot.end);
    if (!start || !end) {
      announce('这条排期的时间无效，暂时无法编辑。');
      return;
    }

    editorMode = 'edit';
    editorSlot = { ...slot };
    titleDirty = true;
    endTouched = false;
    editorReturnFocus = trigger || documentRef.activeElement;

    fillTaskSelect(task.id);
    titleInput.value =
      typeof slot.title === 'string' && slot.title.trim()
        ? slot.title
        : defaultSlotTitle(task);
    startInput.value = toDateTimeLocal(start);
    endInput.value = toDateTimeLocal(end);
    endInput.min = startInput.value;
    clearEditorError();
    editorTitle.textContent = '编辑排期';
    editorSaveButton.textContent = '保存修改';
    editorSaveButton.disabled = false;
    editorCancelButton.disabled = false;
    setEditorBusy(false);

    openModal(editorDialog, taskSelect);
  }

  function closeEditor() {
    closeModal(editorDialog, 'dismissed');
  }

  /* --------------------------------------------------------------------- */
  /* 保存与本地更新                                                        */
  /* --------------------------------------------------------------------- */

  async function submitEditor(event) {
    event.preventDefault();
    if (editorBusy) return;
    clearEditorError();

    const task = findTask(taskSelect.value);
    if (!task) {
      taskSelect.setAttribute('aria-invalid', 'true');
      showEditorError(
        tasks.length === 0 ? '当前没有可排期的任务。' : '请选择一个任务。',
      );
      return;
    }

    if (!startInput.value) {
      startInput.setAttribute('aria-invalid', 'true');
      showEditorError('请填写开始时间。');
      return;
    }
    const start = parseDate(startInput.value);
    if (!start) {
      startInput.setAttribute('aria-invalid', 'true');
      showEditorError('开始时间格式无效，请重新选择。');
      return;
    }

    if (!endInput.value) {
      endInput.setAttribute('aria-invalid', 'true');
      showEditorError('请填写结束时间。');
      return;
    }
    const end = parseDate(endInput.value);
    if (!end) {
      endInput.setAttribute('aria-invalid', 'true');
      showEditorError('结束时间格式无效，请重新选择。');
      return;
    }

    if (end.getTime() <= start.getTime()) {
      endInput.setAttribute('aria-invalid', 'true');
      showEditorError('结束时间必须晚于开始时间。');
      return;
    }

    const previousSlot = editorMode === 'edit' && editorSlot ? { ...editorSlot } : null;
    const slot = previousSlot
      ? {
          ...previousSlot,
          title: titleInput.value.trim() || defaultSlotTitle(task),
          start: start.toISOString(),
          end: end.toISOString(),
          deleted: false,
        }
      : {
          id: createSlotId(),
          title: titleInput.value.trim() || defaultSlotTitle(task),
          start: start.toISOString(),
          end: end.toISOString(),
          deleted: false,
        };

    const wasEditing = Boolean(previousSlot);
    setEditorBusy(true);

    try {
      await save(task.id, slot, previousSlot);
      selectedDate = startOfLocalDay(start);
      renderView();
      closeEditor();
      announce(wasEditing ? '排期已更新。' : '排期已创建。');
    } catch (error) {
      showEditorError(`保存失败：${describeError(error)}`);
    } finally {
      setEditorBusy(false);
    }
  }

  /* --------------------------------------------------------------------- */
  /* 取消确认                                                              */
  /* --------------------------------------------------------------------- */

  function openCancelConfirm(task, slot, trigger) {
    if (confirmDialog.open || !task || !slot) return;

    const start = parseDate(slot.start);
    const end = parseDate(slot.end);
    const range = start && end ? formatSlotRange({ start, end }) : '原定时间';
    const slotTitle =
      typeof slot.title === 'string' && slot.title.trim()
        ? slot.title.trim()
        : displayTaskTitle(task);

    confirmContext = { taskId: task.id, slot: { ...slot } };
    confirmReturnFocus = trigger || documentRef.activeElement;
    clearConfirmError();
    confirmMessage.textContent = `确定取消「${slotTitle}」在 ${range} 的排期吗？取消后将不再显示在日程中。`;
    setConfirmBusy(false);
    openModal(confirmDialog, confirmBackButton);
  }

  async function submitCancel() {
    if (!confirmContext || confirmBusy) return;
    clearConfirmError();

    const context = confirmContext;
    const cancelledSlot = { ...context.slot, deleted: true };
    const previousSlot = { ...context.slot };
    setConfirmBusy(true);

    try {
      await save(context.taskId, cancelledSlot, previousSlot);

      renderView();
      closeModal(confirmDialog, 'cancelled');
      announce('排期已取消。');
    } catch (error) {
      showConfirmError(`取消失败：${describeError(error)}`);
    } finally {
      setConfirmBusy(false);
    }
  }

  /* --------------------------------------------------------------------- */
  /* 视图渲染                                                              */
  /* --------------------------------------------------------------------- */

  function collectEntries() {
    const dayStart = startOfLocalDay(selectedDate);
    const dayEnd = addLocalDays(dayStart, 1);
    const entries = [];

    for (const task of tasks) {
      for (const slot of task.calendarSlots) {
        if (!slot || slot.deleted === true) continue;
        const start = parseDate(slot.start);
        const end = parseDate(slot.end);
        if (!start || !end || end.getTime() <= start.getTime()) continue;
        if (start.getTime() >= dayEnd.getTime() || end.getTime() <= dayStart.getTime()) {
          continue;
        }
        entries.push({
          task,
          slot,
          start,
          end,
          crossDay: !sameLocalDay(start, end),
        });
      }
    }

    entries.sort(
      (left, right) =>
        left.start.getTime() - right.start.getTime() ||
        left.end.getTime() - right.end.getTime(),
    );
    return entries;
  }

  function groupEntries(entries) {
    const groups = new Map();
    for (const entry of entries) {
      const key = String(entry.task.id);
      if (!groups.has(key)) {
        groups.set(key, { task: entry.task, entries: [] });
      }
      groups.get(key).entries.push(entry);
    }
    return Array.from(groups.values());
  }

  function formatSlotRange(entry) {
    if (sameLocalDay(entry.start, entry.end)) {
      return `${formatTime(entry.start)}–${formatTime(entry.end)}`;
    }
    return `${formatMonthDay(entry.start)} ${formatTime(entry.start)} – ${formatMonthDay(
      entry.end,
    )} ${formatTime(entry.end)}`;
  }

  function buildEmptyState() {
    const empty = element('div', 'task-planner__empty');
    const emptyTitle = element(
      'p',
      'task-planner__empty-title',
      tasks.length === 0 ? '还没有可排期的任务' : '这一天还没有排期',
    );
    empty.append(emptyTitle);
    return empty;
  }

  function buildSlotRow(entry) {
    const { task, slot, crossDay } = entry;
    const item = element('li', 'task-planner__slot');
    const main = element('div', 'task-planner__slot-main');
    const slotTitle = element(
      'span',
      'task-planner__slot-title',
      typeof slot.title === 'string' && slot.title.trim()
        ? slot.title
        : displayTaskTitle(task),
    );
    const meta = element('span', 'task-planner__slot-meta');
    const time = element('time', 'task-planner__slot-time', formatSlotRange(entry));
    if (typeof slot.start === 'string') time.dateTime = slot.start;
    time.title = `${formatFullDate(entry.start)} ${formatTime(entry.start)} 至 ${formatFullDate(
      entry.end,
    )} ${formatTime(entry.end)}`;
    const synced = ['title','start','end'].every(k => slot.apple?.[k] === slot[k]);
    meta.append(time, element('span', 'task-planner__sync', synced ? '已同步到苹果日历' : '等待 Mac 同步'));
    if ((availability?.ranges || []).some(r => new Date(r.start) < entry.end && new Date(r.end) > entry.start)) {
      meta.append(element('span', 'task-planner__cross-day', '与已有日程重叠'));
    }

    if (crossDay) {
      const badge = element('span', 'task-planner__cross-day', '跨夜');
      meta.append(badge);
    }

    main.append(slotTitle, meta);

    const actions = element('div', 'task-planner__slot-actions');
    actions.setAttribute('role', 'group');
    actions.setAttribute('aria-label', `${slotTitle.textContent} 的排期操作`);

    const editButton = button('改期', 'edit', 'task-planner__slot-button');
    editButton.dataset.taskId = String(task.id);
    editButton.dataset.slotId = String(slot.id);
    editButton.setAttribute('aria-label', `改期：${slotTitle.textContent}`);

    const cancelButton = button(
      '取消',
      'cancel',
      'task-planner__slot-button task-planner__slot-button--danger',
    );
    cancelButton.dataset.taskId = String(task.id);
    cancelButton.dataset.slotId = String(slot.id);
    cancelButton.setAttribute('aria-label', `取消：${slotTitle.textContent}`);

    actions.append(editButton, cancelButton);
    item.append(main, actions);
    return item;
  }

  function buildTaskGroup(group) {
    const article = element('article', 'task-planner__task');
    const taskHeader = element('header', 'task-planner__task-header');
    const identity = element('div', 'task-planner__task-identity');
    const taskName = button(
      displayTaskTitle(group.task),
      'open-task',
      'task-planner__task-name',
    );
    taskName.dataset.taskId = String(group.task.id);
    taskName.title = '打开任务';

    const meta = statusMeta(group.task.status);
    const status = element(
      'span',
      `task-planner__status ${meta.className}`,
      meta.label,
    );

    identity.append(taskName, status);

    const addButton = button('加排期', 'create-task', 'task-planner__task-add');
    addButton.dataset.taskId = String(group.task.id);
    addButton.setAttribute(
      'aria-label',
      `为「${displayTaskTitle(group.task)}」新建排期`,
    );
    taskHeader.append(identity, addButton);

    article.append(taskHeader);

    if (typeof group.task.nextAction === 'string' && group.task.nextAction.trim()) {
      const nextAction = element(
        'p',
        'task-planner__next-action',
        `下一步：${group.task.nextAction.trim()}`,
      );
      article.append(nextAction);
    }

    const slots = element('ul', 'task-planner__slots');
    for (const entry of group.entries) {
      slots.append(buildSlotRow(entry));
    }
    article.append(slots);
    return article;
  }

  function renderView(shouldAnnounce = false) {
    const now = new Date();
    const isToday = sameLocalDay(selectedDate, now);

    datePicker.value = toDateTimeLocal(selectedDate).slice(0, 10);
    heading.textContent = isToday
      ? '今天'
      : `${selectedDate.getMonth() + 1}月${selectedDate.getDate()}日`;
    dateLine.textContent = formatFullDate(selectedDate);

    if (isToday) {
      todayButton.setAttribute('aria-current', 'date');
    } else {
      todayButton.removeAttribute('aria-current');
    }

    const entries = collectEntries();
    const crossDayCount = entries.filter((entry) => entry.crossDay).length;
    const dayWord = isToday ? '今天' : '当天';

    if (entries.length === 0) {
      summary.textContent = '';
    } else {
      summary.textContent = `${dayWord}共 ${entries.length} 个排期${
        crossDayCount > 0 ? `，其中 ${crossDayCount} 个跨夜` : ''
      }。`;
    }

    const dayEnd = addLocalDays(selectedDate, 1);
    const covered = availability && new Date(availability.start) <= selectedDate && dayEnd <= new Date(availability.end);
    const occupied = (availability?.ranges || []).filter(r => new Date(r.start) < dayEnd && new Date(r.end) > selectedDate);
    const rangeLabel = r => (new Date(r.start) <= selectedDate ? '00:00' : formatTime(new Date(r.start))) + '–' +
      (new Date(r.end) >= dayEnd ? '24:00' : formatTime(new Date(r.end)));
    busyLine.hidden = !covered;
    busyLine.textContent = covered ? occupied.length ? '已占用　' + occupied.map(rangeLabel).join('　') : '所选日历当天没有占用时段' : '';
    list.replaceChildren();
    if (entries.length === 0) {
      list.append(buildEmptyState());
    } else {
      for (const group of groupEntries(entries)) {
        list.append(buildTaskGroup(group));
      }
    }

    if (shouldAnnounce) {
      announce(`${formatFullDate(selectedDate)}，${entries.length} 个排期。`);
    }
  }

  /* --------------------------------------------------------------------- */
  /* 事件                                                                  */
  /* --------------------------------------------------------------------- */

  previousButton.addEventListener('click', () => {
    selectedDate = addLocalDays(selectedDate, -1);
    renderView(true);
  });

  todayButton.addEventListener('click', () => {
    selectedDate = startOfLocalDay(new Date());
    renderView(true);
  });

  nextButton.addEventListener('click', () => {
    selectedDate = addLocalDays(selectedDate, 1);
    renderView(true);
  });

  createButton.addEventListener('click', () => {
    openCreate(undefined, createButton);
  });

  list.addEventListener('click', (event) => {
    const clicked = event.target;
    if (!clicked || typeof clicked.closest !== 'function') return;
    const actionButton = clicked.closest('button[data-action]');
    if (!actionButton || !list.contains(actionButton)) return;

    const action = actionButton.dataset.action;
    const task = findTask(actionButton.dataset.taskId);

    if (action === 'open-task') {
      if (task && openTask) {
        try {
          openTask(task.id);
        } catch {
          announce('打开任务失败，请稍后重试。');
        }
      }
      return;
    }

    if (action === 'create') {
      openCreate(undefined, actionButton);
      return;
    }

    if (!task) return;

    if (action === 'create-task') {
      openCreate(task.id, actionButton);
      return;
    }

    const slot = findSlot(task, actionButton.dataset.slotId);
    if (!slot) return;

    if (action === 'edit') {
      openEdit(task, slot, actionButton);
    } else if (action === 'cancel') {
      openCancelConfirm(task, slot, actionButton);
    }
  });

  taskSelect.addEventListener('change', () => {
    const task = findTask(taskSelect.value);
    if (task && !titleDirty) {
      titleInput.value = defaultSlotTitle(task);
    }
  });

  titleInput.addEventListener('input', () => {
    titleDirty = true;
  });

  startInput.addEventListener('change', () => {
    endInput.min = startInput.value;
    if (endTouched) return;
    const start = parseDate(startInput.value);
    if (!start) return;
    const duration = editorSlot ? Date.parse(editorSlot.end) - Date.parse(editorSlot.start) : HALF_HOUR_MS;
    endInput.value = toDateTimeLocal(new Date(start.getTime() + duration));
  });

  endInput.addEventListener('input', () => {
    endTouched = true;
  });

  editorForm.addEventListener('submit', submitEditor);
  editorCancelButton.addEventListener('click', closeEditor);

  editorDialog.addEventListener('cancel', (event) => {
    if (editorBusy) event.preventDefault();
  });

  editorDialog.addEventListener('close', () => {
    const returnTarget = editorReturnFocus;
    editorReturnFocus = null;
    editorSlot = null;
    editorMode = 'create';
    editorForm.setAttribute('aria-busy', 'false');
    queueMicrotask(() => {
      focusElement(
        returnTarget && returnTarget.isConnected !== false ? returnTarget : createButton,
      );
    });
  });

  confirmBackButton.addEventListener('click', () => {
    closeModal(confirmDialog, 'dismissed');
  });

  confirmCancelButton.addEventListener('click', submitCancel);

  confirmDialog.addEventListener('cancel', (event) => {
    if (confirmBusy) event.preventDefault();
  });

  confirmDialog.addEventListener('close', () => {
    const returnTarget = confirmReturnFocus;
    confirmContext = null;
    confirmReturnFocus = null;
    queueMicrotask(() => {
      focusElement(
        returnTarget && returnTarget.isConnected !== false ? returnTarget : createButton,
      );
    });
  });

  /* --------------------------------------------------------------------- */
  /* 对外 render                                                           */
  /* --------------------------------------------------------------------- */

  function render(nextTasks, nextAvailability) {
    availability = nextAvailability;
    tasks = cloneTasks(nextTasks);
    renderView(false);
  }

  render.forTask = openCreate;
  root.addEventListener('dragover', e => {
    if (e.dataTransfer.types.includes('application/x-task-hub')) e.preventDefault();
  });
  root.addEventListener('drop', e => {
    const id = e.dataTransfer.getData('application/x-task-hub');
    if (findTask(id)) { e.preventDefault(); openCreate(id, createButton); }
  });
  render([]);
  return render;
}
