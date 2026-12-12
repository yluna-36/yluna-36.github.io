(function () {
  'use strict';
  if (window.__noaChat) return;
  const API = 'https://noa-pet-api-643360244067.asia-east1.run.app';
  const TOKEN_KEY = 'yluna-noa-session-v1';
  let panel, input, log, status, send, returnFocus, busy = false, timer, until = 0, token = '', pending;
  let history = [], contextEpoch = 0, voiceBusy = false;
  const audioUrls = new Set();
  const encoder = new TextEncoder();
  function shorten(text, maxBytes = 750) {
    let result = '', size = 0;
    for (const character of text) { size += encoder.encode(character).length; if (size > maxBytes) break; result += character; }
    return result;
  }
  function recentHistory() {
    const result = []; let bytes = 0;
    for (let i = history.length - 2; i >= Math.max(0, history.length - 4); i -= 2) {
      const pair = history.slice(i, i + 2).map(item => ({ role: item.role, content: shorten(item.content) }));
      const size = pair.reduce((sum, item) => sum + encoder.encode(item.content).length, 0);
      if (bytes + size > 1800) break;
      bytes += size; result.unshift(...pair);
    }
    return result;
  }
  const allowedPaths = new Set(['/inner/', '/about/', '/spark/', '/interview/', '/books/', '/gallery/', '/archives/', '/spark/companion-design-scrap/', '/2026/11/05/personal-site-refresh/']);
  function navigation(links) {
    if (!Array.isArray(links)) return;
    const nav = document.createElement('nav'); nav.className = 'noa-chat-links'; nav.setAttribute('aria-label', '相关站内页面');
    for (const link of links.slice(0, 3)) {
      if (!link || !allowedPaths.has(link.path) || typeof link.title !== 'string') continue;
      const anchor = document.createElement('a'); anchor.href = link.path; anchor.textContent = link.title.slice(0, 65) + ' ↗'; nav.appendChild(anchor);
    }
    if (nav.children.length) log.appendChild(nav);
    log.scrollTop = log.scrollHeight;
  }
  try { token = localStorage.getItem(TOKEN_KEY) || ''; } catch (_) {}
  const messages = {
    user_day_limit: '今天已经聊了 10 次啦，明天再来找我吧。',
    ip_day_limit: '这个网络今天的聊天次数用完了，明天再来吧。',
    daily_call_limit: '今天来聊天的朋友很多，我先休息一下，明天见。',
    monthly_call_limit: '这段时间的聊天额度用完啦，我先安静陪你。',
    lifetime_call_limit: '这期聊天额度已用完，我仍然会在这里陪你。',
    expired: '这期聊天服务已到期，等站长续好后再聊吧。',
    invalid_session: '连接凭证过期了，再点一次发送就好。',
    upstream_timeout: '这次没有及时收到回答，先稍等一下。',
    upstream_failed: '聊天服务暂时没有回应，稍后再试吧。',
    origin_denied: '请在站长的正式网站里和我聊天。',
    invalid_request: '消息有点长啦，试着简短一些吧。',
    invalid_context: '这页对话暂时接不上了，可以清空后重新聊。'
  };
  function voiceControl(item, voice) {
    if (!voice?.ticket || typeof voice.text !== 'string') return;
    const wrap = document.createElement('div'); wrap.className = 'noa-voice';
    const button = document.createElement('button'); button.type = 'button'; button.textContent = '听诺亚说 · 短句';
    const note = document.createElement('small'); note.textContent = '朗读：' + voice.text;
    wrap.append(button, note); item.appendChild(wrap);
    button.addEventListener('click', async () => {
      if (voiceBusy || button.disabled) return;
      voiceBusy = true; button.disabled = true; button.textContent = '正在准备声音…';
      note.textContent = '首次加载可能需要 1～2 分钟，请稍等。';
      const controller = new AbortController(); const timeout = setTimeout(() => controller.abort(), 155000);
      try {
        const response = await fetch(API + '/v1/voice', { method: 'POST', mode: 'cors', credentials: 'omit',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ ticket: voice.ticket }), signal: controller.signal });
        if (!response.ok) { const error = await response.json(); throw Object.assign(new Error(), error); }
        const blob = await response.blob();
        if (!item.isConnected) return;
        const url = URL.createObjectURL(blob); audioUrls.add(url);
        const player = document.createElement('audio'); player.controls = true; player.preload = 'none'; player.src = url;
        player.setAttribute('aria-label', '诺亚的 AI 合成语音');
        // Explicit playback works on mobile Safari; repeated playback makes no API call.
        button.replaceWith(player); note.textContent = 'AI 合成语音 · 可重复播放，不再扣次数。';
      } catch (error) {
        button.textContent = '暂时无法生成';
        const tips = { voice_daily_limit: '全站今天的 10 次语音已用完，明天再听吧。', voice_user_limit: '你的语音次数今天已用完，明天再听吧。', voice_monthly_limit: '本期语音额度已用完，仍然可以文字聊天。', voice_busy: '诺亚正在准备另一段声音，稍后可再点。', invalid_voice_ticket: '这段回答的语音凭证已过期，请听新的回答。', voice_already_used: '这段语音已请求过，不会重复生成。', voice_disabled: '语音尚未开放，请先听下方示例。' };
        note.textContent = tips[error.code] || '这次声音没有准备好。为避免重复扣次数，不自动重试；文字聊天仍可用。';
        if (error.code === 'voice_busy') { button.disabled = false; button.textContent = '稍后再听'; }
      } finally { clearTimeout(timeout); voiceBusy = false; }
    });
  }
  function line(who, text, voice) {
    const item = document.createElement('p'); item.className = `noa-chat-line noa-chat-${who}`;
    const label = document.createElement('span'); label.textContent = who === 'user' ? '你' : '诺亚';
    const content = document.createElement('span'); content.className = 'noa-chat-text'; content.textContent = text;
    item.append(label, content); log.appendChild(item);
    if (who === 'assistant') voiceControl(item, voice);
    while (log.children.length > 24) log.firstElementChild.remove();
    log.scrollTop = log.scrollHeight;
  }
  function viewport() {
    if (!panel) return;
    const view = window.visualViewport;
    panel.style.setProperty('--noa-view-height', `${view?.height || innerHeight}px`);
    panel.style.setProperty('--noa-view-top', `${view?.offsetTop || 0}px`);
    panel.classList.toggle('noa-chat-compact', (view?.height || innerHeight) < 480);
  }
  function updateButton() {
    const remaining = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    send.disabled = busy || remaining > 0 || !input.value.trim();
    send.textContent = busy ? '正在想…' : remaining ? `${remaining} 秒后再聊` : '发送';
    clearTimeout(timer);
    if (remaining) timer = setTimeout(updateButton, 500);
  }
  function pauseAudio() {
    panel?.querySelectorAll('audio').forEach(audio => audio.pause());
  }
  function close(restoreFocus = true) {
    if (!panel) return;
    panel.hidden = true;
    pauseAudio();
    if (restoreFocus && returnFocus?.isConnected && document.body.classList.contains('inner-site-active')) returnFocus.focus({ preventScroll: true });
  }
  async function request(path, body, auth) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(API + path, { method: 'POST', mode: 'cors', credentials: 'omit',
        headers: { 'Content-Type': 'application/json', ...(auth ? { Authorization: `Bearer ${auth}` } : {}) },
        body: JSON.stringify(body), signal: controller.signal });
      const data = await response.json();
      if (!response.ok) throw Object.assign(new Error(data.code || 'service_unavailable'), data);
      return data;
    } finally { clearTimeout(timeout); }
  }
  async function submit(event) {
    event.preventDefault();
    const message = input.value.trim();
    if (busy || Date.now() < until || !message) return;
    if (new TextEncoder().encode(message).length > 1200) { status.textContent = '消息有点长啦，请缩短到约 400 个汉字以内。'; return; }
    if (!pending || pending.message !== message) pending = { message, requestId: crypto.randomUUID(), history: recentHistory(), page: location.pathname.slice(0, 240) };
    const attempt = pending;
    const epoch = contextEpoch;
    busy = true; input.readOnly = true; status.textContent = '诺亚正在认真听…'; updateButton();
    try {
      if (!token) {
        token = (await request('/v1/session', {})).token;
        try { localStorage.setItem(TOKEN_KEY, token); } catch (_) {}
      }
      const data = await request('/v1/chat', attempt, token);
      if (epoch !== contextEpoch) { until = Date.now() + 15000; return; }
      if (data.duplicate) {
        status.textContent = data.status === 'pending' ? '这条消息还在处理中，请稍等；不会重复扣次数。' : '这条消息已经处理过了。若回答未收到，请换一条消息再聊。';
        if (data.status !== 'pending') pending = null;
      } else if (data.result?.text) {
        line('user', message); line('assistant', data.result.text, data.result.voice);
        history.push({ role: 'user', content: message }, { role: 'assistant', content: data.result.text });
        history = history.slice(-4);
        navigation(data.result.links);
        input.value = ''; pending = null;
        status.textContent = data.tier === 'economy' ? '轻聊模式 · 我会回答得简短一点。' : '我在这里，慢慢聊。';
      }
      until = Date.now() + 15000;
    } catch (error) {
      if (epoch !== contextEpoch) return;
      if (error.code === 'invalid_session') {
        token = ''; try { localStorage.removeItem(TOKEN_KEY); } catch (_) {}
      }
      if (error.retryAfterMs) until = Date.now() + Math.min(error.retryAfterMs, 86400000);
      status.textContent = messages[error.code] || (error.retryAfterMs ? '稍微等一会儿，再来聊吧。' : '暂时连接不上，等网络恢复后再试。');
    } finally { busy = false; input.readOnly = false; updateButton(); }
  }
  // Keep empty until a visitor-capable backend passes end-to-end acceptance.
  const INTRO_API = '';
  async function introTransport(path, payload, session) {
    if (!INTRO_API || !['/guest/start','/guest/chat','/guest/withdraw'].includes(path)) throw new Error('intro_unavailable');
    const headers = { 'Content-Type': 'application/json' };
    if (session) headers.Authorization = 'Bearer ' + session;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20000);
    try {
      const result = await fetch(INTRO_API + path, {
        method: 'POST', mode: 'cors', credentials: 'omit', cache: 'no-store',
        redirect: 'error', referrerPolicy: 'no-referrer', headers,
        body: JSON.stringify(payload), signal: controller.signal
      });
      if (!result.ok) throw new Error('intro_failed');
      const data = await result.json();
      if (path === '/guest/withdraw' && data.withdrawn !== true) throw new Error('withdraw_unconfirmed');
      return data;
    } finally { clearTimeout(timer); }
  }
  function mountNoaInlineIntro(panel, transport, ready) {
    const switcher=document.createElement('div');
    switcher.style.cssText='padding:.35rem 1rem;flex-shrink:0';
    const toggle=document.createElement('button');
    toggle.type='button';toggle.className='noa-chat-clear noa-intro-toggle';
    toggle.setAttribute('aria-pressed','false');toggle.style.minHeight='44px';toggle.textContent='切换到「恋爱先聊聊」';
    switcher.append(toggle);panel.querySelector('header').after(switcher);
    const normal=[...panel.querySelectorAll('.noa-chat-log,.noa-chat-topics,.noa-chat-status,.noa-chat-form,.noa-chat-extras')];
    const view=document.createElement('section');
    view.className='noa-inline-intro';view.hidden=true;
    view.style.cssText='padding:.5rem 1rem;overflow:auto;min-height:0;flex:1';
    view.innerHTML=`<h3>诺亚 · 恋爱先聊聊</h3>
      <p>我是 AI 助手，不是站长本人。我只会根据站长允许分享的介绍回答。你可以随时跳过或退出。开始后，消息会交给模型生成回复；未经你同意，不会把对话发给站长。</p>
      <form data-guest-start><label>邀请码 <input name="code" type="password" required autocomplete="off" maxlength="100"></label>
      <label><input name="adult" type="checkbox" required> 我已满 18 岁</label>
      <label><input name="consent" type="checkbox" required> 我了解这是 AI，同意开始聊天</label>
      <button type="submit">开始和诺亚聊</button></form>
      <div role="log" aria-live="polite" data-guest-log></div>
      <form data-guest-chat hidden><label>发给诺亚 <textarea name="message" rows="2" required maxlength="560"></textarea></label><button type="submit">发送</button></form>
      <button type="button" data-guest-exit hidden>结束并撤回对话</button>
      <p role="status" aria-live="polite" data-guest-status></p>`;
    panel.append(view);
    const start=view.querySelector('[data-guest-start]'),chat=view.querySelector('[data-guest-chat]');
    const quit=view.querySelector('[data-guest-exit]'),log=view.querySelector('[data-guest-log]'),status=view.querySelector('[data-guest-status]');
    let session='',busy=false;
    const say=t=>{status.textContent=t;};
    function append(who,value){const p=document.createElement('p');p.textContent=who+'：'+value;log.append(p);}
    const render=()=>{start.hidden=!!session;chat.hidden=!session;quit.hidden=!session;};
    const setBusy=value=>{busy=value;for(const b of view.querySelectorAll('button'))b.disabled=value;};
    const normalBeforeSwitch=new Map();
    toggle.onclick=()=>{const active=view.hidden;view.hidden=!active;toggle.setAttribute('aria-pressed',String(active));toggle.textContent=active?'切回日常聊天':'切换到「恋爱先聊聊」';
      for(const e of normal){
        if(active){normalBeforeSwitch.set(e,{hidden:e.hidden,display:e.style.getPropertyValue('display'),priority:e.style.getPropertyPriority('display')});e.hidden=true;e.style.setProperty('display','none','important');}
        else {const previous=normalBeforeSwitch.get(e);if(!previous)continue;e.hidden=previous.hidden;if(previous.display)e.style.setProperty('display',previous.display,previous.priority);else e.style.removeProperty('display');}
      }
      if(!active)normalBeforeSwitch.clear();
      if(active)for(const a of panel.querySelectorAll('audio'))a.pause();
      if (ready) render();
    };
    start.onsubmit=async e=>{
      e.preventDefault();if(busy||session)return;
      if(!start.elements.adult.checked||!start.elements.consent.checked||!start.elements.code.value.trim()){say('请先输入邀请码，并确认同意。');return;}
      setBusy(true);
      try{const r=await transport('/guest/start',{code:start.elements.code.value.trim(),adult:true,agreedToChat:true});if(!r?.session)throw Error();
        session=r.session;start.reset();log.replaceChildren();append('诺亚','你好。你想先了解站长，还是先说说你想怎样认识一个人？');say('');render();}
      catch{say('暂时无法开始。请检查邀请码，或稍后再试。');}
      finally{setBusy(false);}
    };
    chat.onsubmit=async e=>{
      e.preventDefault();const msg=chat.elements.message.value.trim();if(busy||!session||!msg)return;
      setBusy(true);
      try{const r=await transport('/guest/chat',{message:msg},session);if(!r?.reply)throw Error();append('你',msg);append('诺亚',r.reply);chat.reset();say('');}
      catch{say('这条消息没能送达。可以稍后重试。');}
      finally{setBusy(false);}
    };
    quit.onclick=async()=>{if(busy||!session)return;setBusy(true);
      try{await transport('/guest/withdraw',{},session);session='';log.replaceChildren();chat.reset();render();say('已结束并撤回本轮对话。');}
      catch{say('还没收到撤回确认，请再试一次。');}finally{setBusy(false);}
    };
    if (!ready) {
      start.hidden=true;
      start.remove();
      say('这个模式还没接通访客服务，当前不会发送任何内容。');
    } else render();
    return {view,toggle};
  }
  function make() {
    panel = document.createElement('section'); panel.className = 'noa-chat'; panel.hidden = true;
    panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', '和诺亚聊聊');
    panel.innerHTML = `<header class="noa-chat-header"><div><strong>诺亚 <span>✦</span></strong><small>生盐诺亚 · 里站书记 · 非官方 AI</small></div><button type="button" class="noa-chat-close" aria-label="关闭聊天">×</button></header><div class="noa-chat-log" role="log" aria-live="polite" aria-label="聊天记录"></div><div class="noa-chat-topics" aria-label="聊天话题"><button type="button" data-topic="介绍一下这个网站的主人吧。">介绍站长</button><button type="button" data-topic="你了解这个网页吗？带我逛逛吧。">带我逛逛</button><button type="button" data-topic="诺亚，你和优香平时是怎么相处的？">聊聊诺亚</button></div><p class="noa-chat-status" role="status"></p><form class="noa-chat-form"><label for="noa-chat-input">想和我说点什么？</label><textarea id="noa-chat-input" rows="2" maxlength="1200" placeholder="老师，今天想聊些什么？"></textarea><div class="noa-chat-actions"><button type="button" class="noa-chat-clear">清空对话</button><button type="submit" class="noa-chat-send">发送</button></div></form><div class="noa-chat-extras" tabindex="0" role="region" aria-label="语音示例与使用说明"><details class="noa-voice-sample"><summary>试听诺亚的声音 · AI 合成</summary><audio controls preload="none" src="/media/noa-voice-sample.wav" aria-label="诺亚语音示例"></audio><small>固定示例，可反复试听。聊天语音需点击生成：全站每天 10 次，每人 2 次，每次最多 60 字。</small></details><p class="noa-chat-note">文字每天 10 次，间隔 15 秒。AI 会收到消息及最近两轮对话，请勿填写隐私；本页对话在刷新或清空后重置。</p></div>`;
    document.body.appendChild(panel);
    input = panel.querySelector('textarea'); log = panel.querySelector('.noa-chat-log');
    status = panel.querySelector('.noa-chat-status'); send = panel.querySelector('.noa-chat-send');
    panel.querySelector('.noa-chat-close').addEventListener('click', () => close());
    panel.querySelector('form').addEventListener('submit', submit);
    panel.querySelector('.noa-chat-actions .noa-chat-clear').addEventListener('click', () => {
      for (const url of audioUrls) URL.revokeObjectURL(url); audioUrls.clear();
      for (const audio of log.querySelectorAll('audio')) audio.pause();
      contextEpoch++; history = []; pending = null; input.value = ''; log.replaceChildren();
      status.textContent = '这一页的对话已经清空，我们重新开始吧。'; updateButton();
    });
    panel.querySelector('.noa-chat-topics').addEventListener('click', event => {
      const topic = event.target.closest('[data-topic]')?.dataset.topic;
      if (!topic || busy) return;
      input.value = topic; updateButton(); input.focus({ preventScroll: true });
    });
    mountNoaInlineIntro(panel, introTransport, Boolean(INTRO_API));
    input.addEventListener('input', updateButton);
    input.addEventListener('keydown', event => { if ((event.ctrlKey || event.metaKey) && event.key === 'Enter' && !event.isComposing) submit(event); });
    panel.addEventListener('keydown', event => { if (event.key === 'Escape') { event.preventDefault(); close(); } });
    line('assistant', '老师，欢迎回来。我是生盐诺亚，今天也在这里陪您。想先认识一下站长，还是翻翻这里的文章？');
    new MutationObserver(() => {
      if (!document.body.classList.contains('inner-site-active') || document.body.classList.contains('gallery-viewer-open') || document.body.classList.contains('show-header-drawer')) close(false);
    }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
    window.addEventListener('resize', viewport);
    window.visualViewport?.addEventListener('resize', viewport);
    window.visualViewport?.addEventListener('scroll', viewport);
    document.addEventListener('pjax:send', () => close(false));
    document.addEventListener('visibilitychange', () => { if (document.hidden) pauseAudio(); });
    window.addEventListener('pagehide', pauseAudio);
  }
  window.__noaChat = { open(trigger) {
    if (!document.body.classList.contains('inner-site-active')) return;
    if (!panel) make();
    returnFocus = trigger; panel.hidden = false; viewport(); updateButton();
    panel.querySelector('.noa-chat-close').focus({ preventScroll: true });
  } };
})();
