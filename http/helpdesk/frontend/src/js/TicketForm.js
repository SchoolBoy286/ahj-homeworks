export default class TicketForm {
  constructor() {
    this.modal = this.createModal();
    document.body.append(this.modal);

    this.titleEl = this.modal.querySelector('.modal-title');
    this.form = this.modal.querySelector('form');
    this.nameInput = this.modal.querySelector('[name="name"]');
    this.descInput = this.modal.querySelector('[name="description"]');
    this.onSubmitCallback = null;

    this.bindEvents();
  }

  createModal() {
    const modal = document.createElement('div');
    modal.className = 'modal hidden';
    modal.innerHTML = `
      <div class="modal-content">
        <h2 class="modal-title">Добавить тикет</h2>
        <form>
          <div class="form-group">
            <label>Краткое описание</label>
            <input type="text" name="name" required>
          </div>
          <div class="form-group">
            <label>Подробное описание</label>
            <textarea name="description" rows="4"></textarea>
          </div>
          <div class="modal-actions">
            <button type="button" class="btn btn-secondary" data-close>Отмена</button>
            <button type="submit" class="btn btn-primary">Ок</button>
          </div>
        </form>
      </div>
    `;
    return modal;
  }

  bindEvents() {
    this.modal.addEventListener('click', (e) => {
      if (e.target === this.modal || e.target.hasAttribute('data-close')) {
        this.hide();
      }
    });

    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const data = {
        name: this.nameInput.value.trim(),
        description: this.descInput.value.trim(),
      };
      if (!data.name) return;

      if (this.onSubmitCallback) {
        this.onSubmitCallback(data);
      }
      this.hide();
    });
  }

  open({ title = 'Добавить тикет', name = '', description = '', onSubmit }) {
    this.titleEl.textContent = title;
    this.nameInput.value = name;
    this.descInput.value = description;
    this.onSubmitCallback = onSubmit;
    this.modal.classList.remove('hidden');
  }

  hide() {
    this.modal.classList.add('hidden');
    this.form.reset();
    this.onSubmitCallback = null;
  }
}
