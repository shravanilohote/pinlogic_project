document.addEventListener('DOMContentLoaded', async () => {
  const user = await Pinlogic.loadCurrentUser({ requireAuth: true });
  if (!user) return;

  Pinlogic.renderShell({
    activeNav: 'notifications',
    subtitle: 'Activity & Alerts',
  });

  const listEl = document.getElementById('notificationsList');
  const summaryEl = document.getElementById('notifSummary');
  const markAllBtn = document.getElementById('markAllReadBtn');

  let filter = 'all';

  function formatRelativeTime(isoStr) {
    if (!isoStr) return '';
    const date = new Date(isoStr.replace(' ', 'T') + (isoStr.includes('Z') ? '' : 'Z'));
    const diffSec = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (diffSec < 60) return 'Just now';
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  }

  async function loadNotifications() {
    try {
      const data = await Pinlogic.api(`/api/notifications?filter=${filter}`);
      const items = data.notifications || [];
      const unread = data.unreadCount || 0;

      Pinlogic.updateNotifBadges(unread);
      summaryEl.textContent = unread > 0
        ? `${unread} unread notification${unread === 1 ? '' : 's'}`
        : 'You are all caught up on PINLOGIC.';

      if (items.length === 0) {
        listEl.innerHTML = `
          <div class="empty-state glass-panel">
            <h3 class="section-title">${filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}</h3>
            <p class="section-subtitle">When creators follow you, like your pins, or save them to boards, updates appear here.</p>
            <a href="/" class="btn-pill btn-pill--red">Explore Feed</a>
          </div>
        `;
        return;
      }

      listEl.innerHTML = items
        .map((n) => {
          const targetHref = n.pin ? `/pin.html?id=${n.pin.id}` : `/profile.html?userId=${n.actor.id}`;
          const followBtn =
            n.type === 'follow'
              ? `<button type="button" class="btn-pill btn-pill--sm ${n.actor.isFollowing ? 'btn-pill--glass' : 'btn-pill--red'}" data-follow-actor="${n.actor.id}">${n.actor.isFollowing ? 'Following' : 'Follow Back'}</button>`
              : '';
          const readBtn = !n.isRead
            ? `<button type="button" class="btn-pill btn-pill--glass btn-pill--sm" data-mark-read="${n.id}">Mark read</button>`
            : '';

          return `
            <article class="notif-card glass-panel ${n.isRead ? '' : 'unread'}" data-notif-id="${n.id}">
              <a href="${targetHref}" class="notif-left">
                ${Pinlogic.avatarHtml(n.actor)}
                <div style="min-width:0;">
                  <div style="font-size:0.92rem;font-weight:${n.isRead ? '500' : '700'};">${Pinlogic.escapeHtml(n.message)}</div>
                  <div class="section-subtitle" style="font-size:0.78rem;">${formatRelativeTime(n.created_at)}</div>
                </div>
              </a>
              <div class="notif-actions">
                ${n.pin ? `<a href="/pin.html?id=${n.pin.id}"><img class="notif-thumb" src="${Pinlogic.escapeHtml(n.pin.image_url)}" alt="" /></a>` : ''}
                ${followBtn}
                ${readBtn}
                <button type="button" class="pin-dot-btn" data-delete-notif="${n.id}" title="Dismiss" aria-label="Dismiss">&times;</button>
              </div>
            </article>
          `;
        })
        .join('');

      listEl.querySelectorAll('[data-follow-actor]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const actorId = Number(btn.dataset.followActor);
          const result = await Pinlogic.toggleFollow(actorId, btn);
          if (result && !result.following) btn.textContent = 'Follow Back';
        });
      });

      listEl.querySelectorAll('[data-mark-read]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.dataset.markRead);
          await Pinlogic.api(`/api/notifications/${id}/read`, { method: 'POST' });
          await loadNotifications();
        });
      });

      listEl.querySelectorAll('[data-delete-notif]').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = Number(btn.dataset.deleteNotif);
          await Pinlogic.api(`/api/notifications/${id}`, { method: 'DELETE' });
          await loadNotifications();
        });
      });
    } catch (err) {
      listEl.innerHTML = `<div class="empty-state glass-panel"><p class="field-error">${Pinlogic.escapeHtml(err.message)}</p></div>`;
    }
  }

  document.querySelectorAll('.tab-pill[data-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      filter = btn.dataset.filter;
      document.querySelectorAll('.tab-pill[data-filter]').forEach((b) => b.classList.toggle('active', b === btn));
      loadNotifications();
    });
  });

  markAllBtn?.addEventListener('click', async () => {
    try {
      await Pinlogic.api('/api/notifications/read-all', { method: 'POST' });
      Pinlogic.toast('All notifications marked as read');
      await loadNotifications();
    } catch (err) {
      Pinlogic.toast(err.message, 'error');
    }
  });

  await loadNotifications();
});
