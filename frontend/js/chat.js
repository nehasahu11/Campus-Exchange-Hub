let currentConvId  = null;
let pollInterval   = null;
let lastMessageId  = 0;

document.addEventListener('DOMContentLoaded', () => {
  if (!window.location.pathname.includes('chat.html')) return;
  API.requireAuth();
  initChat();
});

const initChat = async () => {
  await loadConversations();

  const params = new URLSearchParams(window.location.search);
  const seller = params.get('seller');
  const product= params.get('product');

  if (seller) {
    try {
      const res = await API.post('/chat/start', { recipient_id: parseInt(seller), product_id: product ? parseInt(product) : null });
      const convId = res?.data?.conversation_id;
      if (convId) openConversation(convId);
    } catch {}
  }
};

const loadConversations = async () => {
  const list = document.getElementById('conversationsList');
  if (!list) return;

  list.innerHTML = `<div class="text-center py-4"><div class="spinner-border spinner-border-sm" style="color:var(--accent-500);"></div></div>`;

  try {
    const res   = await API.get('/chat/conversations');
    const convs = res?.data?.conversations || [];

    if (convs.length === 0) {
      list.innerHTML = `
        <div class="chat-empty" style="height:200px;">
          <i class="bi bi-chat-dots"></i>
          <p>No conversations yet.<br>Message a seller to get started.</p>
        </div>
      `;
      return;
    }

    const me = API.getCurrentUser();
    list.innerHTML = convs.map(c => {
      const initial = c.other_user_name?.charAt(0).toUpperCase() || '?';
      const avatar  = c.other_user_avatar
        ? `<img src="${c.other_user_avatar}" alt="${c.other_user_name}" class="conv-avatar"/>`
        : `<div class="conv-avatar" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--accent-500),var(--accent-600));font-weight:800;color:var(--primary-900);">${initial}</div>`;

      return `
        <div class="conv-item ${c.unread_count > 0 ? 'unread' : ''}" onclick="openConversation(${c.conversation_id})">
          <div class="conv-avatar-wrap">${avatar}</div>
          <div class="conv-info">
            <div class="conv-name">${c.other_user_name}</div>
            ${c.product_title ? `<div class="conv-product"><i class="bi bi-tag me-1"></i>${c.product_title}</div>` : ''}
            <div class="conv-last-msg">${c.last_message || 'Start a conversation'}</div>
          </div>
          <div class="conv-meta">
            <div class="conv-time">${window.timeAgo ? window.timeAgo(c.last_message_at) : ''}</div>
            ${c.unread_count > 0 ? `<div class="conv-unread-badge">${c.unread_count}</div>` : ''}
          </div>
        </div>
      `;
    }).join('');
  } catch {}
};

const openConversation = async (convId) => {
  currentConvId = convId;
  if (pollInterval) clearInterval(pollInterval);

  document.querySelectorAll('.conv-item').forEach(el => el.classList.remove('active'));
  document.querySelector(`.conv-item[onclick="openConversation(${convId})"]`)?.classList.add('active');

  const window_el = document.getElementById('chatWindow');
  if (window_el) window_el.innerHTML = `<div class="chat-placeholder"><div class="spinner-border" style="color:var(--accent-500);"></div></div>`;

  try {
    const res          = await API.get(`/chat/conversations/${convId}`);
    const conversation = res?.data?.conversation;
    const messages     = res?.data?.messages     || [];
    const me           = API.getCurrentUser();

    lastMessageId = messages.length > 0 ? Math.max(...messages.map(m => m.id)) : 0;

    if (window_el) {
      const otherInit   = conversation?.other_user_name?.charAt(0).toUpperCase() || '?';
      const otherAvatar = conversation?.other_user_avatar
        ? `<img src="${conversation.other_user_avatar}" alt="${conversation.other_user_name}" class="chat-header-avatar"/>`
        : `<div class="chat-header-avatar" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--accent-500),var(--accent-600));font-weight:800;color:var(--primary-900);">${otherInit}</div>`;

      window_el.innerHTML = `
        <div class="chat-header">
          ${otherAvatar}
          <div class="chat-header-info">
            <div class="chat-header-name">${conversation?.other_user_name || ''}</div>
            <div class="chat-header-status">${conversation?.other_user_college || ''}</div>
          </div>
          <div class="chat-header-actions">
            ${conversation?.product_id ? `<a href="/pages/product-detail.html?id=${conversation.product_id}" class="chat-action-btn" title="View Product"><i class="bi bi-tag"></i></a>` : ''}
          </div>
        </div>
        ${conversation?.product_title ? `
          <div class="chat-product-context">
            <img src="${conversation.product_image || '/assets/images/placeholder.svg'}" class="chat-product-thumb" onerror="this.src='/assets/images/placeholder.svg'"/>
            <div class="chat-product-info">
              <div class="chat-product-title">${conversation.product_title}</div>
              <div class="chat-product-price">${conversation.product_listing_type === 'donate' ? 'Free' : conversation.product_listing_type === 'exchange' ? 'Exchange' : `₹${Number(conversation.product_price||0).toLocaleString('en-IN')}`}</div>
            </div>
            <a href="/pages/product-detail.html?id=${conversation.product_id}" class="chat-product-link">View</a>
          </div>
        ` : ''}
        <div class="chat-messages" id="chatMessages">
          ${renderMessages(messages, me?.id)}
        </div>
        <div class="chat-input-area">
          <textarea class="chat-input" id="chatInput" placeholder="Type a message…" rows="1"
                    onkeydown="chatKeydown(event)"></textarea>
          <button class="chat-send-btn" onclick="sendChatMessage()" title="Send">
            <i class="bi bi-send-fill"></i>
          </button>
        </div>
      `;

      scrollToBottom();
      document.getElementById('chatInput')?.focus();
    }

    pollInterval = setInterval(pollNewMessages, 3000);
  } catch {}
};

const renderMessages = (messages, myId) => {
  if (messages.length === 0) {
    return `<div class="chat-empty"><i class="bi bi-chat-dots"></i><p>No messages yet.<br>Start the conversation!</p></div>`;
  }

  let html = '';
  let lastDate = '';

  messages.forEach(msg => {
    const d     = new Date(msg.created_at);
    const dStr  = d.toLocaleDateString('en-IN', { weekday:'short', day:'numeric', month:'short' });
    if (dStr !== lastDate) { html += `<div class="chat-date-sep">${dStr}</div>`; lastDate = dStr; }

    const isSent = msg.sender_id === myId;
    const init   = msg.sender_name?.charAt(0).toUpperCase() || '?';
    const avatar = msg.sender_avatar
      ? `<img src="${msg.sender_avatar}" alt="" class="msg-avatar"/>`
      : `<div class="msg-avatar" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--accent-500),var(--accent-600));font-weight:700;color:var(--primary-900);font-size:.7rem;">${init}</div>`;

    html += `
      <div class="msg-row ${isSent ? 'sent' : 'received'}">
        ${!isSent ? avatar : ''}
        <div>
          <div class="msg-bubble">${msg.content}</div>
          <span class="msg-time">${d.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:true })}</span>
        </div>
      </div>
    `;
  });
  return html;
};

const pollNewMessages = async () => {
  if (!currentConvId) return;
  try {
    const res  = await API.get(`/chat/conversations/${currentConvId}/poll?after_id=${lastMessageId}`);
    const msgs = res?.data?.messages || [];
    if (msgs.length === 0) return;

    const me       = API.getCurrentUser();
    const chatMsgs = document.getElementById('chatMessages');
    if (!chatMsgs) return;

    const wasAtBottom = chatMsgs.scrollHeight - chatMsgs.scrollTop - chatMsgs.clientHeight < 80;
    const emptyEl     = chatMsgs.querySelector('.chat-empty');
    if (emptyEl) emptyEl.remove();

    msgs.forEach(msg => {
      lastMessageId = Math.max(lastMessageId, msg.id);
      const isSent  = msg.sender_id === me?.id;
      const d       = new Date(msg.created_at);
      const init    = msg.sender_name?.charAt(0).toUpperCase() || '?';
      const avatar  = msg.sender_avatar
        ? `<img src="${msg.sender_avatar}" alt="" class="msg-avatar"/>`
        : `<div class="msg-avatar" style="display:flex;align-items:center;justify-content:center;background:linear-gradient(135deg,var(--accent-500),var(--accent-600));font-weight:700;color:var(--primary-900);font-size:.7rem;">${init}</div>`;

      const div    = document.createElement('div');
      div.className = `msg-row ${isSent ? 'sent' : 'received'}`;
      div.innerHTML = `
        ${!isSent ? avatar : ''}
        <div>
          <div class="msg-bubble">${msg.content}</div>
          <span class="msg-time">${d.toLocaleTimeString('en-IN', { hour:'2-digit', minute:'2-digit', hour12:true })}</span>
        </div>
      `;
      chatMsgs.appendChild(div);
    });

    if (wasAtBottom) scrollToBottom();
  } catch {}
};

const scrollToBottom = () => {
  const el = document.getElementById('chatMessages');
  if (el) setTimeout(() => { el.scrollTop = el.scrollHeight; }, 50);
};

window.chatKeydown = (e) => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendChatMessage(); }
};

window.sendChatMessage = async () => {
  const input   = document.getElementById('chatInput');
  const content = input?.value.trim();
  if (!content || !currentConvId) return;

  input.value = '';

  try {
    const res = await API.get(`/chat/conversations/${currentConvId}`);
    const conversation = res?.data?.conversation;
    await API.post('/chat/send', {
      recipient_id: conversation?.other_user_id,
      content,
      product_id: conversation?.product_id || null,
    });
    await pollNewMessages();
  } catch (err) { showToast('error', 'Error', err.message); }
};

window.addEventListener('beforeunload', () => { if (pollInterval) clearInterval(pollInterval); });