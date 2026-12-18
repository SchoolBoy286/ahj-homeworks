export default class TicketView {
  static formatDate(timestamp) {
    const date = new Date(timestamp);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = String(date.getFullYear()).slice(-2);
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  }

  static createTicketElement(ticket, handlers) {
    const item = document.createElement('div');
    item.className = 'ticket-item';
    item.dataset.id = ticket.id;

    item.innerHTML = `
      <div class="ticket-main">
        <button class="ticket-status ${ticket.status ? 'done' : ''}" title="Изменить статус"></button>
        <div class="ticket-body">
          <div class="ticket-name"></div>
          <div class="ticket-description hidden"></div>
        </div>
        <div class="ticket-date">${TicketView.formatDate(ticket.created)}</div>
        <div class="ticket-controls">
          <button class="control-btn edit-btn" title="Редактировать">✎</button>
          <button class="control-btn delete-btn" title="Удалить">✕</button>
        </div>
      </div>
    `;

    item.querySelector('.ticket-name').textContent = ticket.name;

    const statusBtn = item.querySelector('.ticket-status');
    const bodyEl = item.querySelector('.ticket-body');
    const descEl = item.querySelector('.ticket-description');
    const editBtn = item.querySelector('.edit-btn');
    const deleteBtn = item.querySelector('.delete-btn');

    statusBtn.addEventListener('click', () => handlers.onToggleStatus(ticket));
    bodyEl.addEventListener('click', () => handlers.onToggleDescription(ticket, descEl));
    editBtn.addEventListener('click', () => handlers.onEdit(ticket));
    deleteBtn.addEventListener('click', () => handlers.onDelete(ticket));

    return item;
  }
}
