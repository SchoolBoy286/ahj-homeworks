import TicketView from './TicketView';
import TicketForm from './TicketForm';

export default class HelpDesk {
  constructor(container, ticketService) {
    if (!(container instanceof HTMLElement)) {
      throw new Error('This is not HTML element!');
    }
    this.container = container;
    this.ticketService = ticketService;
    this.ticketForm = new TicketForm();
  }

  init() {
    this.renderLayout();
    this.createDeleteModal();
    this.bindEvents();
    this.loadTickets();
  }

  renderLayout() {
    this.container.innerHTML = `
      <div class="browser-window">
        <div class="browser-header">
          <span class="browser-dot"></span>
          <span class="browser-dot"></span>
          <span class="browser-dot"></span>
        </div>
        <div class="browser-body">
          <header class="header">
            <button type="button" id="add-ticket-btn" class="btn">Добавить тикет</button>
          </header>
          <main>
            <div id="loader" class="loader hidden">Загрузка...</div>
            <div id="tickets-list" class="tickets-list"></div>
          </main>
        </div>
      </div>
    `;

    this.addBtn = this.container.querySelector('#add-ticket-btn');
    this.loaderEl = this.container.querySelector('#loader');
    this.ticketsListEl = this.container.querySelector('#tickets-list');
  }

  createDeleteModal() {
    this.deleteModal = document.createElement('div');
    this.deleteModal.className = 'modal hidden';
    this.deleteModal.innerHTML = `
      <div class="modal-content">
        <h2 class="modal-title">Удалить тикет</h2>
        <p class="modal-text">Вы уверены, что хотите удалить тикет? Это действие необратимо.</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-secondary" data-close>Отмена</button>
          <button type="button" id="confirm-delete-btn" class="btn btn-primary">Ок</button>
        </div>
      </div>
    `;
    document.body.append(this.deleteModal);
    this.confirmDeleteBtn = this.deleteModal.querySelector('#confirm-delete-btn');
  }

  bindEvents() {
    this.addBtn.addEventListener('click', () => {
      this.ticketForm.open({
        title: 'Добавить тикет',
        onSubmit: (data) => {
          this.ticketService.create(data, (err) => {
            if (err) return alert('Не удалось создать тикет');
            this.loadTickets();
          });
        },
      });
    });

    this.deleteModal.addEventListener('click', (e) => {
      if (e.target === this.deleteModal || e.target.hasAttribute('data-close')) {
        this.deleteModal.classList.add('hidden');
      }
    });
  }

  toggleLoader(show) {
    this.loaderEl.classList.toggle('hidden', !show);
  }

  loadTickets() {
    this.toggleLoader(true);
    this.ticketService.list((err, tickets) => {
      this.toggleLoader(false);
      if (err) {
        alert('Ошибка соединения с сервером');
        return;
      }
      this.renderTickets(tickets);
    });
  }

  renderTickets(tickets) {
    const expandedIds = new Set(
      Array.from(this.ticketsListEl.querySelectorAll('.ticket-item'))
        .filter((item) => !item.querySelector('.ticket-description').classList.contains('hidden'))
        .map((item) => item.dataset.id),
    );

    this.ticketsListEl.innerHTML = '';

    tickets.forEach((ticket) => {
      const ticketEl = TicketView.createTicketElement(ticket, {
        onToggleStatus: (item) => this.handleToggleStatus(item),
        onToggleDescription: (item, descEl) => this.handleToggleDescription(item, descEl),
        onEdit: (item) => this.handleEdit(item),
        onDelete: (item) => this.handleDelete(item),
      });

      if (expandedIds.has(String(ticket.id))) {
        const descEl = ticketEl.querySelector('.ticket-description');
        descEl.textContent = ticket.description || 'Подробное описание отсутствует';
        descEl.classList.remove('hidden');
      }

      this.ticketsListEl.append(ticketEl);
    });
  }

  handleToggleStatus(ticket) {
    this.ticketService.update(ticket.id, { status: !ticket.status }, (err, updatedTickets) => {
      if (err) return alert('Не удалось обновить статус');
      this.renderTickets(updatedTickets);
    });
  }

  handleToggleDescription(ticket, descEl) {
    if (!descEl.classList.contains('hidden')) {
      descEl.classList.add('hidden');
      return;
    }

    this.ticketService.get(ticket.id, (err, fullTicket) => {
      if (err) return alert('Не удалось загрузить описание');
      descEl.textContent = fullTicket.description || 'Подробное описание отсутствует';
      descEl.classList.remove('hidden');
    });
  }

  handleEdit(ticket) {
    this.ticketService.get(ticket.id, (err, fullTicket) => {
      if (err) return alert('Не удалось загрузить данные тикета');

      this.ticketForm.open({
        title: 'Изменить тикет',
        name: fullTicket.name,
        description: fullTicket.description || '',
        onSubmit: (data) => {
          this.ticketService.update(ticket.id, data, (updateErr, updatedTickets) => {
            if (updateErr) return alert('Ошибка при обновлении тикета');
            this.renderTickets(updatedTickets);
          });
        },
      });
    });
  }

  handleDelete(ticket) {
    this.deleteModal.classList.remove('hidden');

    this.confirmDeleteBtn.onclick = () => {
      this.ticketService.delete(ticket.id, (err) => {
        if (err) return alert('Ошибка при удалении тикета');
        this.deleteModal.classList.add('hidden');
        this.loadTickets();
      });
    };
  }
}
