const API_URL = "http://localhost:7070/";

const els = {
  list: document.getElementById("tickets"),
  spinner: document.getElementById("spinner"),
  error: document.getElementById("error"),
  addBtn: document.getElementById("add-ticket"),
  ticketModal: document.getElementById("ticket-modal"),
  ticketModalTitle: document.getElementById("ticket-modal-title"),
  form: document.getElementById("ticket-form"),
  formHint: document.getElementById("form-hint"),
  inputName: document.getElementById("ticket-name"),
  inputDescription: document.getElementById("ticket-description"),
  confirmModal: document.getElementById("confirm-modal"),
  confirmDelete: document.getElementById("confirm-delete"),
};

let editingId = null;
let pendingDeleteId = null;

async function api(method, params = null) {
  const url = new URL(API_URL);
  url.searchParams.set("method", method);

  const options = {};

  if (method === "allTickets" || method === "ticketById") {
    options.method = "GET";
    if (params) {
      for (const [key, value] of Object.entries(params)) {
        url.searchParams.set(key, value);
      }
    }
  } else {
    options.method = "POST";
    if (params) {
      options.headers = { "Content-Type": "application/json" };
      options.body = JSON.stringify(params);
    }
  }

  const response = await fetch(url, options);

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Ошибка сервера");
  }

  return response.json();
}

function formatDate(ts) {
  return new Date(ts).toLocaleString("ru-RU", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function showSpinner(visible) {
  els.spinner.hidden = !visible;
}

function showError(message) {
  els.error.textContent = message;
  els.error.hidden = false;
}

function hideError() {
  els.error.hidden = true;
}

function openModal(modal) {
  modal.hidden = false;
}

function closeModal(modal) {
  modal.hidden = true;
}

function createTicketElement(ticket) {
  const li = document.createElement("li");
  li.className = "ticket" + (ticket.status ? " ticket--done" : "");
  li.dataset.id = ticket.id;

  const main = document.createElement("div");
  main.className = "ticket__main";
  main.setAttribute("role", "button");
  main.setAttribute("tabindex", "0");

  const check = document.createElement("button");
  check.type = "button";
  check.className = "ticket__check";
  check.setAttribute("aria-pressed", String(ticket.status));
  check.title = "Сделано";
  check.dataset.action = "status";
  check.innerHTML =
    '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" ' +
    'stroke="currentColor" stroke-width="3" stroke-linecap="round" ' +
    'stroke-linejoin="round"><path d="M4 12l6 6L20 6"/></svg>';

  const name = document.createElement("p");
  name.className = "ticket__name";
  name.textContent = ticket.name;

  const date = document.createElement("span");
  date.className = "ticket__date";
  date.textContent = formatDate(ticket.created);

  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "ticket__icon";
  edit.title = "Редактировать";
  edit.dataset.action = "edit";
  edit.textContent = "✎";

  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "ticket__icon";
  remove.title = "Удалить";
  remove.dataset.action = "delete";
  remove.textContent = "✕";

  const description = document.createElement("div");
  description.className = "ticket__description";
  description.hidden = true;

  main.append(check, name, date, edit, remove);
  li.append(main, description);
  return li;
}

function renderTickets(tickets) {
  els.list.replaceChildren(...tickets.map(createTicketElement));
}

async function refresh() {
  showSpinner(true);
  try {
    renderTickets(await api("allTickets"));
    hideError();
  } catch (err) {
    showError(err.message || "Не удалось загрузить список тикетов");
  } finally {
    showSpinner(false);
  }
}

els.addBtn.addEventListener("click", () => {
  editingId = null;
  els.ticketModalTitle.textContent = "Добавить тикет";
  els.form.reset();
  els.formHint.hidden = true;
  openModal(els.ticketModal);
  els.inputName.focus();
});

async function openEditModal(id) {
  try {
    const ticket = await api("ticketById", { id });
    editingId = id;
    els.ticketModalTitle.textContent = "Изменить тикет";
    els.inputName.value = ticket.name;
    els.inputDescription.value = ticket.description;
    els.formHint.hidden = true;
    openModal(els.ticketModal);
    els.inputName.focus();
  } catch (err) {
    showError(err.message || "Не удалось загрузить тикет");
  }
}

els.form.addEventListener("submit", async (event) => {
  event.preventDefault();

  const name = els.inputName.value.trim();
  if (!name) return;

  const description = els.inputDescription.value;
  const body = editingId
    ? { id: editingId, name, description }
    : { name, description };
  const method = editingId ? "updateTicket" : "createTicket";

  try {
    await api(method, body);
    closeModal(els.ticketModal);
    await refresh();
  } catch (err) {
    els.formHint.textContent = err.message || "Не удалось сохранить тикет";
    els.formHint.hidden = false;
  }
});

async function toggleStatus(id, pressed) {
  try {
    await api("updateStatus", { id, status: pressed });
    await refresh();
  } catch (err) {
    showError(err.message || "Не удалось изменить статус");
    await refresh();
  }
}

async function toggleDescription(li) {
  const description = li.querySelector(".ticket__description");

  if (!description.hidden) {
    description.hidden = true;
    return;
  }

  if (!description.textContent) {
    try {
      const ticket = await api("ticketById", { id: li.dataset.id });
      description.textContent = ticket.description || "(описания нет)";
    } catch (err) {
      showError(err.message || "Не удалось загрузить тикет");
      return;
    }
  }

  description.hidden = false;
}

els.list.addEventListener("click", async (event) => {
  const li = event.target.closest(".ticket");
  if (!li) return;

  const action = event.target.dataset.action;

  if (action === "status") {
    await toggleStatus(li.dataset.id, event.target.getAttribute("aria-pressed") !== "true");
    return;
  }

  if (action === "edit") {
    await openEditModal(li.dataset.id);
    return;
  }

  if (action === "delete") {
    pendingDeleteId = li.dataset.id;
    openModal(els.confirmModal);
    return;
  }

  if (event.target.closest(".ticket__main")) {
    await toggleDescription(li);
  }
});

els.list.addEventListener("keydown", async (event) => {
  if (event.key !== "Enter" && event.key !== " ") return;

  const main = event.target.closest(".ticket__main");
  if (!main) return;

  event.preventDefault();
  await toggleDescription(main.closest(".ticket"));
});

els.confirmDelete.addEventListener("click", async () => {
  try {
    await api("deleteTicketById", { id: pendingDeleteId });
    closeModal(els.confirmModal);
    await refresh();
  } catch (err) {
    showError(err.message || "Не удалось удалить тикет");
    closeModal(els.confirmModal);
  }
});

document.addEventListener("click", (event) => {
  const closer = event.target.closest("[data-close]");
  if (closer) {
    closeModal(closer.closest(".modal"));
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;

  const openModalEl = [...document.querySelectorAll(".modal")].find((m) => !m.hidden);
  if (openModalEl) closeModal(openModalEl);
});

refresh();