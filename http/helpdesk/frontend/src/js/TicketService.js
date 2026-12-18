import Ticket from './Ticket';

export default class TicketService {
  constructor(baseUrl = 'http://localhost:7070') {
    this.baseUrl = baseUrl;
  }

  async request(params, options = {}) {
    const url = new URL(this.baseUrl);
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.set(key, value);
    });

    const response = await fetch(url, options);

    if (!response.ok) {
      throw new Error(`Ошибка сервера: ${response.status}`);
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  list(callback) {
    this.request({ method: 'allTickets' })
      .then((data) =>
        callback(
          null,
          data.map((item) => new Ticket(item)),
        ),
      )
      .catch((err) => callback(err));
  }

  get(id, callback) {
    this.request({ method: 'ticketById', id })
      .then((data) => callback(null, new Ticket(data)))
      .catch((err) => callback(err));
  }

  create(data, callback) {
    this.request(
      { method: 'createTicket' },
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
    )
      .then((res) => callback(null, new Ticket(res)))
      .catch((err) => callback(err));
  }

  update(id, data, callback) {
    this.request(
      { method: 'updateById', id },
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      },
    )
      .then((res) =>
        callback(
          null,
          res.map((item) => new Ticket(item)),
        ),
      )
      .catch((err) => callback(err));
  }

  delete(id, callback) {
    this.request({ method: 'deleteById', id })
      .then(() => callback(null))
      .catch((err) => callback(err));
  }
}
