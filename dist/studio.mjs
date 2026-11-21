const studio = document.querySelector(".menudot-studio");
const menu = [
  {id:"corn", name:"Chilli corn", detail:"Roasted sweet corn, lime and chilli", price:120},
  {id:"paneer", name:"Paneer wrap", detail:"Grilled paneer with pickled onions", price:210},
  {id:"rice", name:"Lemon rice", detail:"Turmeric rice, curry leaves and peanuts", price:160},
  {id:"soda", name:"Lime soda", detail:"Fresh lime with sparkling water", price:85},
];
const tableIds = ["01","02","03","04"];
const statuses = ["received","preparing","ready"];
const key = "ferric:menudot-studio:v1";
const quantities = 9;

function blankState(){
  return {
    table:"01",
    mode:"guest",
    counter:0,
    tables:Object.fromEntries(tableIds.map(table => [table,{cart:{},ticket:null}])),
  };
}

function validItems(items){
  return Object.fromEntries(menu.flatMap(item => {
    const value = items?.[item.id];
    return Number.isInteger(value) && value > 0 && value <= quantities ? [[item.id,value]] : [];
  }));
}

function readState(){
  const fresh = blankState();
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if(!saved) return fresh;
    if(tableIds.includes(saved.table)) fresh.table = saved.table;
    if(saved.mode === "kitchen") fresh.mode = "kitchen";
    if(Number.isSafeInteger(saved.counter) && saved.counter >= 0 && saved.counter < 1000000) fresh.counter = saved.counter;
    for(const table of tableIds){
      const source = saved.tables?.[table];
      if(!source) continue;
      fresh.tables[table].cart = validItems(source.cart);
      const ticket = source.ticket;
      const items = validItems(ticket?.items);
      if(Number.isSafeInteger(ticket?.number) && ticket.number > 0 && ticket.number <= fresh.counter &&
          statuses.includes(ticket.status) && Object.keys(items).length){
        fresh.tables[table].ticket = {number:ticket.number,status:ticket.status,items};
      }
    }
  } catch {
    // Session controls still work when storage is unavailable.
  }
  return fresh;
}

function setupStudio(){
  const select = id => studio.querySelector("#" + id);
  const tableField = select("md-table");
  const modeButtons = [...studio.querySelectorAll("[data-md-mode]")];
  const menuList = select("md-menu");
  const queue = select("md-queue");
  const guest = select("md-guest");
  const kitchen = select("md-kitchen");
  const submit = select("md-submit");
  const advance = select("md-advance");
  const ticket = studio.querySelector(".md-ticket");
  const ticketItems = select("md-ticket-items");
  const ticketTotal = select("md-ticket-total");
  const steps = studio.querySelector(".md-steps");
  const stepLabels = [...steps.querySelectorAll("[data-md-status]")];
  const live = select("md-live");
  const rupees = value => "₹" + value.toLocaleString("en-IN");
  const statusLabel = value => value[0].toUpperCase() + value.slice(1);
  const ticketNumber = value => "#" + String(value).padStart(3,"0");
  let state = readState();

  function persist(){
    try { localStorage.setItem(key,JSON.stringify(state)); } catch { /* Session-only fallback. */ }
  }

  function current(){
    return state.tables[state.table];
  }

  function announce(message){
    live.textContent = message;
  }

  function totals(items){
    return menu.reduce((sum,item) => {
      const count = items[item.id] ?? 0;
      return {count:sum.count+count,price:sum.price+count*item.price};
    },{count:0,price:0});
  }

  function element(tag, className, text){
    const node = document.createElement(tag);
    if(className) node.className = className;
    if(text !== undefined) node.textContent = text;
    return node;
  }

  const menuRows = menu.map(item => {
    const row = element("li","md-menu-row");
    const copy = element("div","md-menu-copy");
    const name = element("strong",null,item.name);
    const detail = element("small",null,item.detail);
    const price = element("span","md-price",rupees(item.price));
    const controls = element("div","md-quantity");
    controls.setAttribute("role","group");
    controls.setAttribute("aria-label","Quantity for " + item.name);
    const less = element("button",null,"−");
    const more = element("button",null,"+");
    const count = element("output",null,"0");
    for (const [button,step] of [[less,-1],[more,1]]) {
      button.type = "button";
      button.setAttribute("aria-label",(step < 0 ? "Remove one " : "Add one ") + item.name);
      button.addEventListener("click",() => changeQuantity(item,step));
    }
    copy.append(name,detail);
    controls.append(less,count,more);
    row.append(copy,price,controls);
    menuList.append(row);
    return {item,less,more,count};
  });

  const queueRows = tableIds.map(table => {
    const button = element("button","md-queue-row");
    button.type = "button";
    const name = element("strong",null,"Table " + table);
    const note = element("span");
    button.append(name,note);
    button.addEventListener("click",() => selectTable(table));
    queue.append(button);
    return {table,button,note};
  });

  function render(){
    const {cart,ticket:order} = current();
    const inFlight = order && order.status !== "ready";
    const amount = totals(cart);
    tableField.value = state.table;
    guest.hidden = state.mode !== "guest";
    kitchen.hidden = state.mode !== "kitchen";
    modeButtons.forEach(button => button.setAttribute("aria-pressed",String(button.dataset.mdMode === state.mode)));
    for(const {item,less,more,count} of menuRows){
      const value = cart[item.id] ?? 0;
      count.textContent = String(value);
      less.disabled = Boolean(inFlight) || value === 0;
      more.disabled = Boolean(inFlight) || value === quantities;
    }
    submit.disabled = Boolean(inFlight) || !amount.count;
    select("md-cart-total").textContent = inFlight
      ? "This table has an active order."
      : `${amount.count} ${amount.count === 1 ? "item" : "items"} · ${rupees(amount.price)}`;

    for(const {table,button,note} of queueRows){
      const entry = state.tables[table].ticket;
      button.setAttribute("aria-pressed",String(table === state.table));
      note.textContent = entry ? ticketNumber(entry.number) + " · " + statusLabel(entry.status) : "No order";
      button.dataset.status = entry?.status ?? "";
    }
    advance.disabled = !order || order.status === "ready";
    advance.textContent = order?.status === "preparing" ? "Mark ready" : "Start preparing";
    select("md-kitchen-action").textContent = !order ? "Waiting for a guest order."
      : order.status === "ready" ? "The guest can collect this order."
      : order.status === "received" ? "Start this ticket when the kitchen picks it up." : "Mark this ticket ready when finished.";
    select("md-ticket-table").textContent = "Table " + state.table;
    select("md-ticket-number").textContent = order ? ticketNumber(order.number) : "";
    select("md-ticket-status").textContent = order ? statusLabel(order.status) : "No order sent";
    ticket.dataset.status = order?.status ?? "";
    steps.hidden = ticketItems.hidden = ticketTotal.hidden = !order;
    const at = order ? statuses.indexOf(order.status) : -1;
    stepLabels.forEach((step,index) => {
      step.dataset.step = index < at ? "complete" : index === at ? "active" : "";
      if(index === at) step.setAttribute("aria-current","step");
      else step.removeAttribute("aria-current");
    });
    ticketItems.replaceChildren(...menu.flatMap(item => {
      const value = order?.items[item.id] ?? 0;
      if(!value) return [];
      const row = element("li");
      row.append(element("span",null,`${value} × ${item.name}`),element("span",null,rupees(value*item.price)));
      return [row];
    }));
    ticketTotal.textContent = order ? "Sample total " + rupees(totals(order.items).price) : "";
  }

  function apply(message){
    persist();
    render();
    announce(message);
  }

  function changeQuantity(item,step){
    const {cart,ticket:order} = current();
    if(order && order.status !== "ready") return;
    const next = (cart[item.id] ?? 0) + step;
    if(next < 0 || next > quantities) return;
    if(next) cart[item.id] = next;
    else delete cart[item.id];
    apply(`${item.name}, ${next} in cart for Table ${state.table}.`);
  }

  function selectTable(table){
    if(!tableIds.includes(table) || state.table === table) return;
    state.table = table;
    apply("Table " + table + " selected.");
  }

  tableField.addEventListener("change",() => selectTable(tableField.value));
  modeButtons.forEach(button => button.addEventListener("click",() => {
    if(state.mode === button.dataset.mdMode) return;
    state.mode = button.dataset.mdMode;
    apply((state.mode === "guest" ? "Guest view" : "Kitchen view") + ", Table " + state.table + ".");
  }));
  submit.addEventListener("click",() => {
    const origin = current();
    if(!Object.keys(origin.cart).length || (origin.ticket && origin.ticket.status !== "ready")) return;
    state.counter++;
    origin.ticket = {number:state.counter,status:"received",items:{...origin.cart}};
    origin.cart = {};
    apply(`Sample order ${ticketNumber(state.counter)} received for Table ${state.table}.`);
  });
  advance.addEventListener("click",() => {
    const order = current().ticket;
    if(!order || order.status === "ready") return;
    order.status = statuses[statuses.indexOf(order.status)+1];
    apply(`Order ${ticketNumber(order.number)} for Table ${state.table} is ${order.status}.`);
  });
  select("md-reset").addEventListener("click",() => {
    state = blankState();
    apply("Demo reset. All sample orders and carts have been cleared.");
  });
  render();
}

if(studio) setupStudio();
