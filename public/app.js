// public/app.js
(function () {
  // === Section routing via hash ===
  const links = document.querySelectorAll('.sidebar__link');
  const sections = document.querySelectorAll('.section');
  const headerTitle = document.getElementById('header-title');

  function activate(id) {
    const targetId = id || 'overview';
    let title = 'Overview';
    sections.forEach(s => {
      const match = s.dataset.section === targetId;
      s.classList.toggle('is-active', match);
      if (match) {
        const h = s.querySelector('.section__h');
        if (h) title = h.textContent;
      }
    });
    links.forEach(l => l.classList.toggle('is-active', l.dataset.section === targetId));
    if (headerTitle) headerTitle.textContent = title;
  }

  function fromHash() {
    activate((location.hash || '#overview').slice(1));
  }

  window.addEventListener('hashchange', fromHash);
  fromHash();

  // === Floating chat panel toggle ===
  const chatPanel = document.getElementById('chat-panel');
  const openBtn = document.getElementById('open-chat');
  const closeBtn = document.getElementById('chat-close');
  if (openBtn) openBtn.addEventListener('click', () => chatPanel.classList.add('is-open'));
  if (closeBtn) closeBtn.addEventListener('click', () => chatPanel.classList.remove('is-open'));

  // === Floating chat send ===
  const input = document.getElementById('chat-input');
  const sendBtn = document.getElementById('chat-send');
  const messages = document.getElementById('chat-messages');

  function appendMsg(role, text) {
    const div = document.createElement('div');
    div.className = 'chat__msg chat__msg--' + role;
    div.textContent = text;
    messages.appendChild(div);
    messages.scrollTop = messages.scrollHeight;
    return div;
  }

  async function send() {
    const text = input.value.trim();
    if (!text) return;
    input.value = '';
    appendMsg('user', text);
    const placeholder = appendMsg('assistant', '…');
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: text }] }),
      });
      if (!r.ok) {
        placeholder.textContent = '(' + r.status + ') ' + (await r.text());
        return;
      }
      placeholder.textContent = '';
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        placeholder.textContent += decoder.decode(value);
        messages.scrollTop = messages.scrollHeight;
      }
    } catch (e) {
      placeholder.textContent = 'Error: ' + e.message;
    }
  }

  if (sendBtn) sendBtn.addEventListener('click', send);
  if (input) input.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); });

  // === Competitor drawer (template-driven; populated in Phase 3) ===
  const drawer = document.getElementById('competitor-drawer');
  const drawerClose = document.getElementById('drawer-close');

  document.addEventListener('click', (e) => {
    const card = e.target.closest('.competitor-card');
    if (!card || !drawer) return;
    document.querySelectorAll('.drawer-detail').forEach(d => d.classList.remove('is-active'));
    const detail = document.getElementById('comp-detail-' + card.dataset.competitorId);
    if (detail) detail.classList.add('is-active');
    drawer.classList.add('is-open');
  });
  if (drawerClose) drawerClose.addEventListener('click', () => drawer.classList.remove('is-open'));

  // === FAQ search (wired in Phase 3) ===
  const faqSearch = document.getElementById('faq-search');
  if (faqSearch) {
    faqSearch.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      document.querySelectorAll('.faq-item').forEach(el => {
        const qm = el.dataset.q.indexOf(q) >= 0;
        const am = el.dataset.a.indexOf(q) >= 0;
        el.style.display = (qm || am) ? '' : 'none';
      });
    });
  }

  // === Ask (full-page chat) ===
  const askInput = document.getElementById('ask-input');
  const askSend = document.getElementById('ask-send');
  const askMsgs = document.getElementById('ask-msgs');

  function appendAsk(role, text) {
    const div = document.createElement('div');
    div.className = 'ask__msg ask__msg--' + role;
    div.textContent = text;
    askMsgs.appendChild(div);
    askMsgs.scrollTop = askMsgs.scrollHeight;
    return div;
  }

  async function askSendFn() {
    const text = askInput.value.trim();
    if (!text) return;
    askInput.value = '';
    appendAsk('user', text);
    const placeholder = appendAsk('assistant', '…');
    const modelRadio = document.querySelector('input[name="ask-model"]:checked');
    const model = modelRadio ? modelRadio.value : 'sonnet';
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: [{ role: 'user', content: text }], model }),
      });
      if (!r.ok) { placeholder.textContent = '(' + r.status + ') ' + (await r.text()); return; }
      placeholder.textContent = '';
      const reader = r.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        placeholder.textContent += decoder.decode(value);
        askMsgs.scrollTop = askMsgs.scrollHeight;
      }
    } catch (e) {
      placeholder.textContent = 'Error: ' + e.message;
    }
  }

  if (askSend) askSend.addEventListener('click', askSendFn);
  if (askInput) askInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') askSendFn(); });
})();
