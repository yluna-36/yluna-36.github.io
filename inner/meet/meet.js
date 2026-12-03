const database = 'https://yluna-meet-20261124-default-rtdb.asia-southeast1.firebasedatabase.app';
const form = document.querySelector('#request');
const status = document.querySelector('#status');
const value = id => document.getElementById(id).value.trim();
const hex = bytes => Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
const digest = async text => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)));

form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = document.querySelector('#send');
  if (submit.disabled) return;
  const invite = value('invite'), guest = value('guest'), note = value('note');
  const start = Date.parse(value('start') + '+08:00'), minutes = Number(value('minutes'));
  if (!/^[A-Za-z0-9_-]{22}$/.test(invite)) { status.textContent='请检查邀请码是否复制完整。'; return; }
  if (!guest || !(start > Date.now() && start < Date.now()+31622400000)) {
    status.textContent='请填写称呼，并选择未来一年内的时间。'; return;
  }
  submit.disabled = true;
  status.textContent = '正在提交…';
  try {
    const key = await digest(invite);
    // An identical submission from this visitor session keeps its receipt across retries.
    let visitor = sessionStorage.getItem('meet-visitor');
    if (!visitor) { visitor = crypto.randomUUID(); sessionStorage.setItem('meet-visitor',visitor); }
    const id = (await digest(JSON.stringify([visitor,key,guest,start,minutes,note]))).slice(0,32);
    const address = 'meetingInbox/'+key+'/'+id;
    const patch = {
      [address]:{guest,note,start,minutes,created:{'.sv':'timestamp'},pending:true,receipt:true},
      ['meetingSignal/'+key]:{'.sv':'timestamp'},
    };
    const response = await fetch(database+'/.json?print=silent',{method:'PATCH',headers:{'Content-Type':'application/json'},
      body:JSON.stringify(patch),signal:AbortSignal.timeout(16000)});
    if (!response.ok) {
      const receipt = await fetch(database+'/'+address+'/receipt.json',{cache:'no-store',signal:AbortSignal.timeout(8000)});
      if (!receipt.ok || await receipt.json() !== true) {
        throw Error(response.status===401 || response.status===403 ? '请核对邀请码和预约时间后重试。' : '提交失败，请重试。');
      }
    }
    form.reset();
    form.hidden = true;
    status.textContent = '申请已送达，等待 yluna 确认。';
  } catch (error) {
    status.textContent = error.message.includes('请') ? error.message : '暂时无法确认送达。请保留表单并重试。';
  } finally { submit.disabled = false; }
});
