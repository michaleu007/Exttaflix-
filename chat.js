
(async function () {
  const SUPABASE_URL = 'https://rvqczvrcprcvoddbeiuz.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_TSTAWEgP4cmy3FCdPl7fPQ_7gLl_mmH';

  const { createClient } = await import(
    'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm'
  );

  const db = createClient(SUPABASE_URL, SUPABASE_KEY);

  const form = document.getElementById('chatForm');
  const input = document.getElementById('chatInput');
  const messages = document.getElementById('chatMessages');

  if (!form || !input || !messages) {
    console.error('Elementos do chat não encontrados.');
    return;
  }

  let conversationId = localStorage.getItem('exclusive_chat_id');
  let channel = null;
  let sending = false;

  function showMessage(message, mine) {
    const note = messages.querySelector('.chat-note');
    if (note) note.remove();

    const bubble = document.createElement('div');
    bubble.className = mine
      ? 'chat-bubble mine'
      : 'chat-bubble';

    bubble.textContent = message;
    messages.appendChild(bubble);
    messages.scrollTop = messages.scrollHeight;
  }

  async function initializeChat() {
    let { data: { user }, error } = await db.auth.getUser();

    if (error || !user) {
      const result = await db.auth.signInAnonymously();
      if (result.error) throw result.error;
      user = result.data.user;
    }

    if (conversationId) {
  const { data } = await db
    .from('conversations')
    .select('id')
    .eq('id', conversationId)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!data) {
    conversationId = null;
    localStorage.removeItem('exclusive_chat_id');
  }
}

    if (!conversationId) {
      const { data, error: insertError } = await db
        .from('conversations')
        .insert({ user_id: user.id })
        .select('id')
        .single();

      if (insertError) throw insertError;

      conversationId = data.id;
      localStorage.setItem('exclusive_chat_id', conversationId);
    }

    const { data: history, error: historyError } = await db
      .from('messages')
      .select('sender_id, body')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (historyError) throw historyError;

    messages.innerHTML = '';

    if (!history || history.length === 0) {
      messages.innerHTML =
        '<div class="chat-note">Olá! Envie sua mensagem para iniciar o atendimento.</div>';
    } else {
      history.forEach(item => {
        showMessage(item.body, item.sender_id === user.id);
      });
    }

    channel = db
      .channel('exclusive-chat-' + conversationId)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: 'conversation_id=eq.' + conversationId
        },
        payload => {
          const item = payload.new;
          if (item.sender_id !== user.id) {
            showMessage(item.body, false);
          }
        }
      )
      .subscribe();
  }

  form.addEventListener('submit', async function (event) {
    event.preventDefault();
    event.stopImmediatePropagation();

    const message = input.value.trim();
    if (!message || sending) return;

    sending = true;
    input.disabled = true;

    try {
      const { data: { user } } = await db.auth.getUser();

      const { error } = await db
        .from('messages')
        .insert({
          conversation_id: conversationId,
          sender_id: user.id,
          sender_role: 'customer',
          body: message
        });

      if (error) throw error;

      showMessage(message, true);
      input.value = '';
    } catch (error) {
      alert('Erro: ' + (error.message || JSON.stringify(error)));
console.error(error);
    } finally {
      sending = false;
      input.disabled = false;
      input.focus();
    }
  }, true);

  try {
    await initializeChat();
  } catch (error) {
    console.error('Erro ao iniciar o chat:', error);
    messages.innerHTML =
      '<div class="chat-note">Não foi possível conectar ao atendimento. Atualize a página.</div>';
  }
})();
