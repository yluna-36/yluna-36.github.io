// The owner unlocks this separate feedback record with the Task Hub key.
export function createFeedbackInbox({deriveVaultCredentials, getVaultUrl, decryptVault, encryptVault}) {
  const count = document.querySelector('#feedback-count');
  const list = document.querySelector('#feedback-rows');
  const history = document.querySelector('#feedback-history');
  const historyRows = document.querySelector('#feedback-read-rows');
  const status = document.querySelector('#feedback-status');
  let active, snapshot, revision = 0, saving = false;

  function clear() {
    active = null;
    snapshot = null;
    revision = 0;
    saving = false;
    count.textContent = '—';
    list.replaceChildren();
    historyRows.replaceChildren();
    history.open = false;
    history.hidden = true;
    status.textContent = '正在读取意见箱…';
  }
  function render() {
    list.replaceChildren();
    historyRows.replaceChildren();
    const unread = snapshot.rows.filter(row => !row.read).length;
    count.textContent = String(unread);
    history.hidden = snapshot.rows.length === unread;
    document.querySelector('#feedback-read-count').textContent = String(snapshot.rows.length - unread);
    for (const entry of snapshot.rows) {
      const article = document.createElement('article');
      const body = document.createElement('p');
      body.textContent = entry.text;
      const date = document.createElement('time');
      date.dateTime = new Date(entry.created).toISOString();
      date.textContent = new Date(entry.created).toLocaleString('zh-CN', {hour12:false});
      article.append(date, body);
      if (!entry.read) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'btn btn-ghost';
        button.textContent = '标为已读';
        button.disabled = saving;
        button.onclick = () => markRead(entry.id);
        article.append(button);
      }
      (entry.read ? historyRows : list).append(article);
    }
    status.textContent = (unread ? '' : '暂无未读反馈。') + '快照时间 ' + new Date(snapshot.checked).toLocaleString('zh-CN', {hour12:false});
  }
  const options = {cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer'};
  async function refresh() {
    const session = active;
    if (!session?.key) return;
    try {
      const {slot, cryptoKey} = session.key;
      const response = await fetch(getVaultUrl(slot), {...options,signal:AbortSignal.timeout(15000)});
      if (!response.ok) throw Error();
      const envelope = await response.json();
      const data = await decryptVault(cryptoKey,slot,envelope.rev,envelope.ciphertext);
      if (session !== active || envelope.rev < revision) return;
      snapshot = data;
      revision = envelope.rev;
      render();
    } catch {
      if (session === active) status.textContent = snapshot ? '刷新失败，显示上次读取的快照。' : '暂时无法读取意见箱，请稍后点「同步」重试。';
    }
  }
  async function open(token) {
    clear();
    const session = active = {};
    try {
      session.key = await deriveVaultCredentials(token,'site-feedback-slot-v1:');
      if (active === session) await refresh();
    } catch {
      if (active === session) status.textContent = '意见箱解锁失败。';
    }
  }
  async function markRead(id) {
    const session = active;
    if (!session?.key || !snapshot || saving) return;
    const {slot, cryptoKey} = session.key;
    saving = true;
    render();
    let message;
    try {
      const data = {...snapshot,rows:snapshot.rows.map(row => row.id === id ? {...row,read:true} : row)};
      const rev = revision + 1;
      const ciphertext = await encryptVault(cryptoKey,slot,rev,data);
      if (session !== active) return;
      const response = await fetch(getVaultUrl(slot) + '?print=silent', {
        ...options, method:'PUT', headers:{'Content-Type':'application/json'},
        body:JSON.stringify({rev,ciphertext,updated:{'.sv':'timestamp'}}),signal:AbortSignal.timeout(15000)
      });
      if (session !== active) return;
      if (!response.ok) throw Error();
      if (rev >= revision) { snapshot = data; revision = rev; }
    } catch {
      if (session !== active) return;
      await refresh();
      if (!snapshot?.rows.find(row => row.id === id)?.read) message = '未能保存已读状态，请重试。';
    } finally {
      if (session === active) {
        saving = false;
        render();
        if (message) status.textContent = message;
      }
    }
  }
  return {open, refresh, clear};
}
