const http = require("http");
const Koa = require("koa");
const bodyParser = require("koa-bodyparser");
const serve = require("koa-static");
const path = require("path");
const cors = require("@koa/cors");
const { createStore, seedTickets } = require("./store");

const PORT = 7070;

function readBody(ctx) {
  return ctx.request.body && typeof ctx.request.body === "object"
    ? ctx.request.body
    : {};
}

function handle(ctx, store) {
  const { method, id: queryId } = ctx.query;
  const body = readBody(ctx);
  const id = queryId || body.id;

  if (method === "allTickets") {
    ctx.body = store.all();
    return;
  }

  if (method === "ticketById") {
    if (!id) {
      ctx.status = 400;
      ctx.body = { message: "Не передан идентификатор тикета" };
      return;
    }

    const ticket = store.byId(id);

    if (!ticket) {
      ctx.status = 404;
      ctx.body = { message: "Тикет не найден" };
      return;
    }

    ctx.body = ticket;
    return;
  }

  const mutations = new Set([
    "createTicket",
    "updateTicket",
    "updateStatus",
    "deleteTicketById",
  ]);

  if (!mutations.has(method)) {
    ctx.status = 405;
    ctx.body = { message: "Неизвестный метод: " + method };
    return;
  }

  if (method === "createTicket") {
    const { name, description, status } = body;

    if (!name || !String(name).trim()) {
      ctx.status = 400;
      ctx.body = { message: "Не передано имя тикета" };
      return;
    }

    ctx.status = 201;
    ctx.body = store.add({ name, description, status });
    return;
  }

  if (!id) {
    ctx.status = 400;
    ctx.body = { message: "Не передан идентификатор тикета" };
    return;
  }

  if (method === "updateTicket") {
    const ticket = store.byId(id);

    if (!ticket) {
      ctx.status = 404;
      ctx.body = { message: "Тикет не найден" };
      return;
    }

    const updated = store.update(id, {
      name: body.name,
      description: body.description,
    });

    if (body.status !== undefined) {
      ctx.body = store.setStatus(id, body.status);
      return;
    }

    ctx.body = updated;
    return;
  }

  if (method === "updateStatus") {
    if (body.status === undefined) {
      ctx.status = 400;
      ctx.body = { message: "Не передан статус тикета" };
      return;
    }

    const updated = store.setStatus(id, body.status);

    if (!updated) {
      ctx.status = 404;
      ctx.body = { message: "Тикет не найден" };
      return;
    }

    ctx.body = updated;
    return;
  }

  if (method === "deleteTicketById") {
    const removed = store.remove(id);

    if (!removed) {
      ctx.status = 404;
      ctx.body = { message: "Тикет не найден" };
      return;
    }

    ctx.body = { message: "Тикет удалён" };
    return;
  }
}

const app = new Koa();

app.use(cors());
app.use(bodyParser());

const store = createStore();
seedTickets(store);

app.use(async (ctx) => {
  if (ctx.query.method) {
    try {
      handle(ctx, store);
    } catch (err) {
      console.error(err);
      ctx.status = 500;
      ctx.body = { message: "Внутренняя ошибка сервера" };
    }
    return;
  }
  await nextTick();
});

app.use(serve(path.join(__dirname, "public")));

const server = http.createServer(app.callback());
server.listen(PORT, () => {
  console.log("Сервер запущен на порту " + PORT);
});