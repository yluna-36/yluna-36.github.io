const database = 'https://yluna-meet-20261124-default-rtdb.asia-southeast1.firebasedatabase.app';
const encoder = new TextEncoder();
const decoder = new TextDecoder();
export const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
export function encode(bytes) {
  let text = '';
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i+8192));
  return btoa(text).replaceAll('+','-').replaceAll('/','_').replace(/=+$/, '');
}
function decode(text) {
  return Uint8Array.from(atob(text.replaceAll('-','+').replaceAll('_','/')), c => c.charCodeAt(0));
}
export async function openVault(token) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw Error('请使用手账的专属链接解锁。');
  const raw = decode(token);
  const prefix = encoder.encode('life-journal-slot-v1:');
  const digest = await crypto.subtle.digest('SHA-256', new Uint8Array([...prefix, ...raw]));
  const slot = Array.from(new Uint8Array(digest), v=>v.toString(16).padStart(2,'0')).join('');
  const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt','decrypt']);
  const url = database + '/taskHub/vaults/' + slot + '.json';
  const algorithm = (iv, rev) => ({name:'AES-GCM', iv, additionalData:encoder.encode('life-journal-v1:'+slot+':'+rev)});
  async function unpack(env) {
    const bytes = decode(env.ciphertext);
    const plain = await crypto.subtle.decrypt(algorithm(bytes.slice(0,12),env.rev),key,bytes.slice(12));
    const data = JSON.parse(decoder.decode(plain));
    if (data.version !== 1 || !Array.isArray(data.hours) || !data.finance || !data.allowances) throw Error('手账数据格式异常。');
    return {rev:env.rev,data};
  }
  async function read() {
    const res = await fetch(url,{cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(20000)});
    if (!res.ok) throw Error(res.status===401 || res.status===403 ? '无法解锁，请检查专属链接。' : '暂时无法连接云端。');
    return unpack(await res.json());
  }
  // Firebase rules compare revisions atomically. Retry edits to unrelated sections only.
  async function write(field, expected, next) {
    for (let attempt=0; attempt<3; attempt++) {
      const latest = await read();
      if (same(latest.data[field],next)) return latest;
      if (!same(latest.data[field],expected)) throw Error('另一台设备已修改此项。请核对云端版本后再提交。');
      const rev = latest.rev + 1;
      const data = {...latest.data,[field]:next};
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const enc = new Uint8Array(await crypto.subtle.encrypt(algorithm(iv,rev), key, encoder.encode(JSON.stringify(data))));
      const packed = new Uint8Array(iv.length + enc.length);
      packed.set(iv); packed.set(enc,iv.length);
      const response = await fetch(url+'?print=silent',{method:'PUT',credentials:'omit',referrerPolicy:'no-referrer',
        signal:AbortSignal.timeout(20000),headers:{'Content-Type':'application/json'},
        body:JSON.stringify({ciphertext:encode(packed),rev,updated:{'.sv':'timestamp'}})});
      if (response.ok) return {rev,data};
      if (![401,403,412].includes(response.status)) throw Error('云端未确认保存，请重试。');
    }
    throw Error('云端正在变更，请重试。');
  }
  function listen(receive, status) {
    const source = new EventSource(url);
    source.addEventListener('put',async e=>{
      try {
        const message=JSON.parse(e.data);
        if(message.path==='/' && message.data) receive(await unpack(message.data));
        else receive(await read());
      } catch { status('云端更新读取失败，请刷新重试。'); }
    });
    source.addEventListener('patch',()=>read().then(receive).catch(()=>status('云端更新读取失败。')));
    source.onerror=()=>status('实时连接中断，正在重连…');
    source.onopen=()=>status('已连接云端');
    return ()=>source.close();
  }
  return {read,write,listen};
}
