/* ═══════════════════════════════════════════════════════════
   Campus Exchange Hub — Chat Module
   Page: chat.html
   Features:
     - Conversation list with unread badges
     - Real-time feel via polling (3-second interval)
     - Message bubbles — sent (right) / received (left)
     - Date separators between messages from different days
     - Auto-scroll to latest message
     - Load older messages on scroll to top
     - Conversation search filter
     - Start conversation from URL params (?seller=N&product=N)
     - Textarea auto-resize + Enter to send
     - Mark read on open
═══════════════════════════════════════════════════════════ */

/* ── State ───────────────────────────────────────────────── */
let conversations       = [];
let activeConversation  = null;
let messages            = [];
let lastMessageId       = 0;
let pollInterval        = null;
let isLoadingOlder      = false;
let hasMoreMessages     = true;
let currentUser         = null;
let convSearchQuery     = '';

const POLL_INTERVAL_MS  = 3000;
const MESSAGES_PER_PAGE = 50;

/* ── Helpers ─────────────────────────────────────────────── */
const $ = (id) => document.getElementById(id);

const formatMsgTime = (dateStr) => {
  const d = new Date(dateStr);
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
};

const formatDateSep = (dateStr) => {
  const d    = new Date(dateStr);
  const now  = new Date();
  const diff = Math.floor((now - d) / 86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
};

const isSameDay = (a, b) => {
  const da = new Date(a);
  const db = new Date(b);
  return da.getFullYear() === db.getFullYear()
      && da.getMonth()    === db.getMonth()
      && da.getDate()     === db.getDate();
};

const avatarHTML = (name, avatarUrl, size = 28) => {
  if (avatarUrl) {
    return `<img src="${avatarUrl}" alt="${name}"
                 style="width:${size}px;height:${size}px;border-radius:50%;
                        object-fit:cover;flex-shrink:0;"
                 onerror="this.style.display='none'"/>`;
  }
  const initial = name ? name.charAt(0).toUpperCase() : '?';
  return `<div style="width:${size}px;height:${size}px;border-radius:50%;
                       background:linear-gradient(135deg,var(--accent-400),var(--accent-500));
                       display:flex;align-items:center;justify-content:center;
                       font-weight:800;font-size:${Math.round(size * 0.36)}px;
                       color:var(--primary-900);flex-shrink:0;">
            ${initial}
          </div>`;
};

/* ── Init ────────────────────────────────────────────────── */
const init = async () => {
  API.requireAuth();
  currentUser = API.getCurrentUser();

  await loadConversations();

  // Attach search listener
  $('convSearch')?.addEventListener('input', (e) => {
    convSearchQuery = e.target.value.toLowerCase().trim();
    renderConversationList();
  });

  // Check URL params — open a specific conversation or start a new one
  const urlParams  = new URLSearchParams(window.location.search);
  const sellerId   = urlParams.get('seller');
  const productId  = urlParams.get('product');
  const convId     = urlParams.get('conv');

  if (convId) {
    // Open existing conversation by ID
    const conv = conversations.find(c => c.conversation_id === parseInt(convId));
    if (conv) {
      openConversation(conv);
    } else {
      // Conversation not in list yet — fetch directly
      await openConversationById(parseInt(convId));
    }
  } else if (sellerId) {
    // Start or open conversation about a product
    await startConversationWithSeller(parseInt(sellerId), productId ? parseInt(productId) : null);
  }
};

/* ── Load conversation list ──────────────────────────────── */
const loadConversations = async () => {
  const listEl = $('conversationsList');
  if (!listEl) return;

  try {
    const data      = await API.get('/chat/conversations');
    conversations   = data?.data?.conversations || [];
    const unread    = data?.data?.totalUnread   || 0;

    // Update navbar message badge
    const msgBadge = $('navMsgBadge');
    if (msgBadge) {
      if (unread > 0) {
        msgBadge.textContent  = unread > 9 ? '9+' : unread;
        msgBadge.style.display = 'inline-flex';
      } else {
        msgBadge.style.display = 'none';
      }
    }

    renderConversationList();
  } catch (err) {
    if (listEl) {
      listEl.innerHTML = `
        <div style="padding:1.5rem;text-align:center;color:var(--gray-400);font-size:var(--text-sm);">
          <i class="bi bi-exclamation-circle" style="display:block;font-size:1.75rem;margin-bottom:.5rem;"></i>
          Could not load conversations.
        </div>
      `;
    }
  }
};

/* ── Render conversation list ────────────────────────────── */
const renderConversationList = () => {
  const listEl = $('conversationsList');
  if (!listEl) return;

  const filtered = convSearchQuery
    ? conversations.filter(c =>
        c.other_user_name?.toLowerCase().includes(convSearchQuery) ||
        c.product_title?.toLowerCase().includes(convSearchQuery) ||
        c.last_message?.toLowerCase().includes(convSearchQuery)
      )
    : conversations;

  if (filtered.length === 0) {
    listEl.innerHTML = `
      <div style="padding:2rem 1rem;text-align:center;color:var(--gray-400);">
        <i class="bi bi-chat-dots" style="font-size:2.5rem;opacity:.3;display:block;margin-bottom:.75rem;"></i>
        <div style="font-size:var(--text-sm);">
          ${convSearchQuery ? 'No conversations match your search.' : 'No conversations yet.'}
        </div>
        ${!convSearchQuery ? `
          <div style="font-size:var(--text-xs);color:var(--gray-300);margin-top:.5rem;">
            Browse listings and click "Message Seller" to start chatting.
          </div>
        ` : ''}
      </div>
    `;
    return;
  }

  listEl.innerHTML = filtered.map(c => renderConvItem(c)).join('');

  // Attach click listeners
  listEl.querySelectorAll('.conv-item').forEach(el => {
    el.addEventListener('click', () => {
      const id   = parseInt(el.dataset.convId);
      const conv = conversations.find(c => c.conversation_id === id);
      if (conv) openConversation(conv);
    });
  });
};

/* ── Single conversation item ────────────────────────────── */
const renderConvItem = (c) => {
  const isActive = activeConversation?.conversation_id === c.conversation_id;
  const unread   = c.unread_count > 0;
  const preview  = c.last_message
    ? (c.last_sender_id === currentUser?.id ? `You: ${c.last_message}` : c.last_message)
    : 'No messages yet';

  const truncatePreview = (str, max = 42) =>
    str.length > max ? str.substring(0, max) + '…' : str;

  return `
    <div class="conv-item ${isActive ? 'active' : ''} ${unread ? 'unread' : ''}"
         data-conv-id="${c.conversation_id}">
      <div class="conv-avatar-wrap">
        ${avatarHTML(c.other_user_name, c.other_user_avatar, 44)}
      </div>
      <div class="conv-info">
        <div class="conv-name">${c.other_user_name || 'Unknown'}</div>
        ${c.product_title
          ? `<div class="conv-product"><i class="bi bi-tag me-1"></i>${c.product_title}</div>`
          : ''
        }
        <div class="conv-last-msg">${truncatePreview(preview)}</div>
      </div>
      <div class="conv-meta">
        <div class="conv-time">
          ${c.last_message_time
            ? window.timeAgo ? window.timeAgo(c.last_message_time) : ''
            : ''}
        </div>
        ${unread
          ? `<div class="conv-unread-badge">${c.unread_count > 9 ? '9+' : c.unread_count}</div>`
          : ''}
      </div>
    </div>
  `;
};

/* ── Open a conversation ─────────────────────────────────── */
const openConversation = async (conv) => {
  // Stop previous poll
  stopPolling();

  activeConversation = conv;
  messages           = [];
  lastMessageId      = 0;
  hasMoreMessages    = true;

  // Mark as active in the list
  document.querySelectorAll('.conv-item').forEach(el => {
    el.classList.toggle('active', parseInt(el.dataset.convId) === conv.conversation_id);
  });

  // Hide placeholder, show window
  const placeholder  = $('chatPlaceholder');
  const window_el    = $('chatActiveWindow');
  if (placeholder) placeholder.style.display = 'none';
  if (window_el)   { window_el.style.display = 'flex'; window_el.innerHTML = ''; }

  renderChatWindow(conv);
  await loadMessages(conv.conversation_id);
  startPolling(conv.conversation_id);

  // Mark unread badge as read in the list
  const convInList = conversations.find(c => c.conversation_id === conv.conversation_id);
  if (convInList) convInList.unread_count = 0;
  renderConversationList();
};

/* ── Open by ID (URL param) ──────────────────────────────── */
const openConversationById = async (conversationId) => {
  try {
    const data = await API.get(`/chat/conversations/${conversationId}`);
    const conv = data?.data?.conversation;
    const msgs = data?.data?.messages || [];

    if (!conv) return;

    // Add to list if not present
    if (!conversations.find(c => c.conversation_id === conversationId)) {
      conversations.unshift({
        conversation_id:    conv.id,
        other_user_id:      conv.other_user_id,
        other_user_name:    conv.other_user_name,
        other_user_avatar:  conv.other_user_avatar,
        product_title:      conv.product_title,
        product_id:         conv.product_id,
        unread_count:       0,
        last_message:       msgs[msgs.length - 1]?.content || null,
        last_message_time:  msgs[msgs.length - 1]?.created_at || null,
        last_sender_id:     msgs[msgs.length - 1]?.sender_id || null,
      });
    }

    activeConversation = conversations.find(c => c.conversation_id === conversationId);
    renderConversationList();

    stopPolling();
    messages       = msgs;
    lastMessageId  = msgs.length > 0 ? msgs[msgs.length - 1].id : 0;
    hasMoreMessages = msgs.length >= MESSAGES_PER_PAGE;

    const placeholder = $('chatPlaceholder');
    const window_el   = $('chatActiveWindow');
    if (placeholder) placeholder.style.display = 'none';
    if (window_el)   { window_el.style.display = 'flex'; window_el.innerHTML = ''; }

    renderChatWindow(conversations.find(c => c.conversation_id === conversationId));
    renderAllMessages();
    scrollToBottom(false);
    startPolling(conversationId);
  } catch (err) {
    showToast('error', 'Error', 'Could not open conversation.');
  }
};

/* ── Start conversation via "Message Seller" ─────────────── */
const startConversationWithSeller = async (sellerId, productId = null) => {
  try {
    const data = await API.post('/chat/start', {
      recipient_id: sellerId,
      product_id:   productId,
    });

    const convId = data?.data?.conversation_id;
    if (!convId) return;

    // Refresh conversation list then open it
    await loadConversations();
    const conv = conversations.find(c => c.conversation_id === convId);

    if (conv) {
      openConversation(conv);
    } else {
      await openConversationById(convId);
    }
  } catch (err) {
    showToast('error', 'Error', err.message || 'Could not start conversation.');
  }
};

/* ── Render the right-panel chat window ──────────────────── */
const renderChatWindow = (conv) => {
  const windowEl = $('chatActiveWindow');
  if (!windowEl || !conv) return;

  const isFreeType = conv.product_listing_type === 'donate'
    || conv.product_listing_type === 'exchange';

  const productPrice = conv.product_price
    ? (isFreeType ? 'Free' : `₹${Number(conv.product_price).toLocaleString('en-IN')}`)
    : null;

  windowEl.innerHTML = `
    <!-- Chat header -->
    <div class="chat-header">
      <div class="chat-header-avatar-wrap">
        ${avatarHTML(conv.other_user_name, conv.other_user_avatar, 42)}
      </div>
      <div class="chat-header-info">
        <div class="chat-header-name">${conv.other_user_name || 'Unknown'}</div>
        <div class="chat-header-status" style="font-size:var(--text-xs);color:var(--gray-400);">
          ${conv.other_user_college || ''}
        </div>
      </div>
      <div class="chat-header-actions">
        ${conv.product_id ? `
          <a href="/pages/product-detail.html?id=${conv.product_id}"
             class="chat-action-btn" title="View listing">
            <i class="bi bi-box-arrow-up-right"></i>
          </a>
        ` : ''}
        <a href="/pages/reservations.html" class="chat-action-btn" title="Reservations">
          <i class="bi bi-calendar-check"></i>
        </a>
      </div>
    </div>

    <!-- Product context bar -->
    ${conv.product_id && conv.product_title ? `
      <div class="chat-product-context">
        ${conv.product_image
          ? `<img src="${conv.product_image}" alt="" class="chat-product-thumb"
                  onerror="this.style.display='none'"/>`
          : `<div class="chat-product-thumb" style="background:var(--gray-100);"></div>`
        }
        <div class="chat-product-info">
          <div class="chat-product-title">${conv.product_title}</div>
          ${productPrice ? `<div class="chat-product-price">${productPrice}</div>` : ''}
        </div>
        <a href="/pages/product-detail.html?id=${conv.product_id}"
           class="chat-product-link">View <i class="bi bi-arrow-right ms-1"></i></a>
      </div>
    ` : ''}

    <!-- Load more button -->
    <div id="loadMoreWrap" style="
      text-align:center; padding:.5rem;
      background:var(--gray-50); border-bottom:1px solid var(--gray-100);
      display:${hasMoreMessages ? 'block' : 'none'};
    ">
      <button id="loadMoreBtn" onclick="loadOlderMessages()"
        style="background:none;border:none;color:var(--color-info);
               font-size:var(--text-xs);font-weight:600;cursor:pointer;padding:.3rem .75rem;">
        <i class="bi bi-arrow-up me-1"></i>Load earlier messages
      </button>
    </div>

    <!-- Messages area -->
    <div class="chat-messages" id="chatMessages"></div>

    <!-- Input area -->
    <div class="chat-input-area">
      <textarea
        class="chat-input"
        id="chatTextarea"
        placeholder="Type a message…"
        rows="1"
      ></textarea>
      <button class="chat-send-btn" id="chatSendBtn" onclick="sendMessage()" title="Send">
        <i class="bi bi-send-fill"></i>
      </button>
    </div>
  `;

  // Auto-resize textarea
  const textarea = $('chatTextarea');
  if (textarea) {
    textarea.addEventListener('input', () => {
      textarea.style.height = 'auto';
      textarea.style.height = Math.min(textarea.scrollHeight, 120) + 'px';
    });

    // Enter to send (Shift+Enter for new line)
    textarea.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });

    textarea.focus();
  }

  // Scroll-to-top listener for load older
  const chatMsgs = $('chatMessages');
  if (chatMsgs) {
    chatMsgs.addEventListener('scroll', () => {
      if (chatMsgs.scrollTop < 40 && hasMoreMessages && !isLoadingOlder) {
        loadOlderMessages();
      }
    });
  }
};

/* ── Load messages into active window ────────────────────── */
const loadMessages = async (conversationId) => {
  try {
    const data = await API.get(`/chat/conversations/${conversationId}`);
    messages      = data?.data?.messages || [];
    lastMessageId = messages.length > 0 ? messages[messages.length - 1].id : 0;
    hasMoreMessages = messages.length >= MESSAGES_PER_PAGE;

    // Update load more button visibility
    const loadMoreWrap = $('loadMoreWrap');
    if (loadMoreWrap) {
      loadMoreWrap.style.display = hasMoreMessages ? 'block' : 'none';
    }

    renderAllMessages();
    scrollToBottom(false);
  } catch (err) {
    const chatMsgs = $('chatMessages');
    if (chatMsgs) {
      chatMsgs.innerHTML = `
        <div style="text-align:center;padding:2rem;color:var(--gray-400);font-size:var(--text-sm);">
          Could not load messages.
        </div>
      `;
    }
  }
};

/* ── Render all messages ─────────────────────────────────── */
const renderAllMessages = () => {
  const chatMsgs = $('chatMessages');
  if (!chatMsgs) return;

  if (messages.length === 0) {
    chatMsgs.innerHTML = `
      <div class="chat-empty">
        <i class="bi bi-chat-dots"></i>
        <p>No messages yet. Say hello!</p>
      </div>
    `;
    return;
  }

  chatMsgs.innerHTML = messages.map((msg, i) => {
    const prevMsg  = messages[i - 1];
    const showDate = !prevMsg || !isSameDay(prevMsg.created_at, msg.created_at);
    const isSent   = msg.sender_id === currentUser?.id;
    return renderMessageBubble(msg, isSent, showDate);
  }).join('');
};

/* ── Append new messages (poll results) ──────────────────── */
const appendNewMessages = (newMsgs) => {
  const chatMsgs = $('chatMessages');
  if (!chatMsgs) return;

  // Remove empty state if present
  const emptyEl = chatMsgs.querySelector('.chat-empty');
  if (emptyEl) emptyEl.remove();

  const wasAtBottom = isAtBottom(chatMsgs);

  newMsgs.forEach(msg => {
    const prevMsg  = messages[messages.length - 1];
    const showDate = !prevMsg || !isSameDay(prevMsg.created_at, msg.created_at);
    const isSent   = msg.sender_id === currentUser?.id;

    const el       = document.createElement('div');
    el.innerHTML   = renderMessageBubble(msg, isSent, showDate);
    chatMsgs.appendChild(el.firstElementChild);

    messages.push(msg);
    lastMessageId = Math.max(lastMessageId, msg.id);
  });

  // Update conversation list preview
  if (newMsgs.length > 0) {
    const lastMsg = newMsgs[newMsgs.length - 1];
    const convIdx = conversations.findIndex(
      c => c.conversation_id === activeConversation?.conversation_id
    );
    if (convIdx >= 0) {
      conversations[convIdx].last_message      = lastMsg.content;
      conversations[convIdx].last_message_time = lastMsg.created_at;
      conversations[convIdx].last_sender_id    = lastMsg.sender_id;
    }
    renderConversationList();
  }

  if (wasAtBottom) scrollToBottom(true);
};

/* ── Single message bubble ───────────────────────────────── */
const renderMessageBubble = (msg, isSent, showDate) => {
  const dateSep = showDate
    ? `<div class="chat-date-sep">${formatDateSep(msg.created_at)}</div>`
    : '';

  const avatar = !isSent
    ? avatarHTML(msg.sender_name, msg.sender_avatar, 28)
    : '';

  // Linkify URLs in message content
  const linkedContent = linkify(escapeHtml(msg.content));

  return `
    ${dateSep}
    <div class="msg-row ${isSent ? 'sent' : 'received'}">
      ${!isSent ? avatar : ''}
      <div>
        <div class="msg-bubble">${linkedContent}</div>
        <span class="msg-time">${formatMsgTime(msg.created_at)}</span>
      </div>
    </div>
  `;
};

/* ── Load older messages (scroll to top) ─────────────────── */
window.loadOlderMessages = async () => {
  if (isLoadingOlder || !hasMoreMessages || !activeConversation) return;
  isLoadingOlder = true;

  const btn = $('loadMoreBtn');
  if (btn) { btn.disabled = true; btn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span>Loading…'; }

  const chatMsgs     = $('chatMessages');
  const scrollBefore = chatMsgs?.scrollHeight || 0;

  try {
    const firstId   = messages.length > 0 ? messages[0].id : null;
    const endpoint  = `/chat/conversations/${activeConversation.conversation_id}/messages?limit=${MESSAGES_PER_PAGE}${firstId ? `&before_id=${firstId}` : ''}`;
    const data      = await API.get(endpoint);
    const older     = data?.data?.messages || [];

    hasMoreMessages = older.length >= MESSAGES_PER_PAGE;

    if (older.length === 0) {
      const loadMoreWrap = $('loadMoreWrap');
      if (loadMoreWrap) loadMoreWrap.style.display = 'none';
      return;
    }

    // Prepend older messages
    messages = [...older, ...messages];

    // Re-render all messages
    renderAllMessages();

    // Restore scroll position
    if (chatMsgs) {
      chatMsgs.scrollTop = chatMsgs.scrollHeight - scrollBefore;
    }

    const loadMoreWrap = $('loadMoreWrap');
    if (loadMoreWrap) {
      loadMoreWrap.style.display = hasMoreMessages ? 'block' : 'none';
    }

  } catch (err) {
    showToast('error', 'Error', 'Could not load older messages.');
  } finally {
    isLoadingOlder = false;
    if (btn) {
      btn.disabled    = false;
      btn.innerHTML   = '<i class="bi bi-arrow-up me-1"></i>Load earlier messages';
    }
  }
};

/* ── Send a message ──────────────────────────────────────── */
window.sendMessage = async () => {
  if (!activeConversation) return;

  const textarea = $('chatTextarea');
  const content  = textarea?.value.trim();
  if (!content) return;

  const sendBtn = $('chatSendBtn');

  // Optimistic UI — render immediately
  const optimisticMsg = {
    id:             Date.now(), // temp id
    conversation_id: activeConversation.conversation_id,
    sender_id:      currentUser?.id,
    content,
    is_read:        0,
    created_at:     new Date().toISOString(),
    sender_name:    currentUser?.name || '',
    sender_avatar:  currentUser?.avatar_url || null,
    _optimistic:    true,
  };

  appendNewMessages([optimisticMsg]);

  // Clear textarea
  if (textarea) {
    textarea.value        = '';
    textarea.style.height = 'auto';
  }
  if (sendBtn) sendBtn.disabled = true;

  try {
    const data = await API.post('/chat/send', {
      recipient_id: activeConversation.other_user_id,
      content,
      product_id:   activeConversation.product_id || null,
    });

    const realMsg = data?.data?.message;

    // Replace optimistic message with real one
    const idx = messages.findIndex(m => m._optimistic && m.content === content);
    if (idx >= 0 && realMsg) {
      messages[idx]   = realMsg;
      lastMessageId   = Math.max(lastMessageId, realMsg.id);
    }

  } catch (err) {
    // Remove the optimistic message on failure
    messages = messages.filter(m => !(m._optimistic && m.content === content));
    renderAllMessages();
    showToast('error', 'Not sent', err.message || 'Could not send message.');
  } finally {
    if (sendBtn) sendBtn.disabled = false;
    textarea?.focus();
  }
};

/* ── Polling ─────────────────────────────────────────────── */
const startPolling = (conversationId) => {
  stopPolling();
  pollInterval = setInterval(async () => {
    if (!activeConversation) return;
    try {
      const data    = await API.get(
        `/chat/conversations/${conversationId}/poll?after_id=${lastMessageId}`
      );
      const newMsgs = data?.data?.messages || [];

      // Filter out our own messages we already rendered optimistically
      const genuinelyNew = newMsgs.filter(
        m => m.sender_id !== currentUser?.id && m.id > lastMessageId
      );

      if (genuinelyNew.length > 0) {
        appendNewMessages(genuinelyNew);
        lastMessageId = Math.max(...genuinelyNew.map(m => m.id), lastMessageId);
      }
    } catch { /* Poll failures are silent */ }
  }, POLL_INTERVAL_MS);
};

const stopPolling = () => {
  if (pollInterval) {
    clearInterval(pollInterval);
    pollInterval = null;
  }
};

/* ── Scroll helpers ──────────────────────────────────────── */
const scrollToBottom = (smooth = true) => {
  const chatMsgs = $('chatMessages');
  if (!chatMsgs) return;
  chatMsgs.scrollTo({
    top:      chatMsgs.scrollHeight,
    behavior: smooth ? 'smooth' : 'auto',
  });
};

const isAtBottom = (el) => {
  if (!el) return true;
  return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
};

/* ── Utilities ───────────────────────────────────────────── */
const escapeHtml = (str) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .replace(/\n/g, '<br/>');

const linkify = (str) =>
  str.replace(
    /(https?:\/\/[^\s<>"']+)/g,
    '<a href="$1" target="_blank" rel="noopener noreferrer" style="color:var(--accent-400);text-decoration:underline;">$1</a>'
  );

/* ── Stop polling on page unload ─────────────────────────── */
window.addEventListener('beforeunload', stopPolling);

/* ── Boot ────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', init);