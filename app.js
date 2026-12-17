const $ = id => document.getElementById(id);
const money = n => new Intl.NumberFormat("es-MX",{style:"currency",currency:"MXN"}).format(Number(n)||0);
const KEY = "natnation_pos_orders_v1";
let orders = JSON.parse(localStorage.getItem(KEY) || "[]");
let editing = null;

function save(){localStorage.setItem(KEY,JSON.stringify(orders));render();}
function render(){
  const pending = orders.filter(x=>!x.purchased).reduce((s,x)=>s+x.cost*x.quantity,0);
  const profit = orders.reduce((s,x)=>s+(x.price-x.cost)*x.quantity,0);
  $("investment").textContent=money(pending); $("profit").textContent=money(profit);
  $("count").textContent=`${orders.length} ${orders.length===1?"modelo":"modelos"}`;
  const root=$("orders"); root.innerHTML="";
  if(!orders.length){root.innerHTML='<div class="empty"><strong>Aún no tienes pedidos</strong><p>Registra los tenis que tus clientes te soliciten.</p></div>';return;}
  orders.forEach(o=>{
    const card=document.createElement("article");card.className="order-card";
    const status=o.purchased?'<span class="pill done">COMPRADO</span>':'<span class="pill">PENDIENTE</span>';
    card.innerHTML=`<div class="card-top"><h3></h3>${status}</div><div class="card-meta">${o.quantity} pares · ${o.supplier?escapeHtml(o.supplier):"Proveedor no registrado"}</div>
      <div class="details">
      <div class="card-row"><span>Costo por par</span><b>${money(o.cost)}</b></div>
      <div class="card-row"><span>Precio de venta</span><b>${money(o.price)}</b></div>
      <div class="card-row"><span>Ganancia por par</span><b>${money(o.price-o.cost)}</b></div>
      <div class="card-row"><span>Inversión total</span><b>${money(o.cost*o.quantity)}</b></div>
      <div class="card-row"><span>Ganancia total</span><b>${money((o.price-o.cost)*o.quantity)}</b></div>
      ${o.reminder?`<div class="card-row"><span>Recordatorio</span><b>${new Date(o.reminder).toLocaleString("es-MX")}</b></div>`:""}
      </div><div class="card-actions">
      <button class="small-btn" data-action="edit">Editar</button><button class="small-btn" data-action="duplicate">Duplicar</button>
      <button class="small-btn" data-action="toggle">${o.purchased?"Marcar pendiente":"Marcar comprado"}</button>
      ${o.phone?'<button class="small-btn" data-action="whatsapp">WhatsApp</button>':""}
      <button class="small-btn red" data-action="delete">Eliminar</button></div>`;
    card.querySelector("h3").textContent=o.model;
    card.querySelectorAll("[data-action]").forEach(b=>b.addEventListener("click",()=>act(b.dataset.action,o.id)));
    root.appendChild(card);
  });
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
function act(action,id){
  const o=orders.find(x=>x.id===id);if(!o)return;
  if(action==="edit")openForm(o);
  if(action==="duplicate"){orders.push({...o,id:crypto.randomUUID(),purchased:false});save();}
  if(action==="toggle"){o.purchased=!o.purchased;save();}
  if(action==="delete"&&confirm(`¿Eliminar el pedido "${o.model}"?`)){orders=orders.filter(x=>x.id!==id);save();}
  if(action==="whatsapp"){const phone=o.phone.replace(/\D/g,"");if(phone)window.open(`https://wa.me/${phone}`,"_blank");}
}
function openForm(o=null){
  editing=o?.id||null;$("orderForm").reset();$("editId").value=editing||"";
  $("dialogTitle").textContent=o?"Editar pedido":"Nuevo modelo";
  $("model").value=o?.model||"";$("cost").value=o?.cost??"";$("price").value=o?.price??"";
  $("quantity").value=o?.quantity??1;$("supplier").value=o?.supplier||"";$("phone").value=o?.phone||"";
  $("reminder").value=o?.reminder||"";$("purchased").checked=!!o?.purchased;
  calculate();$("orderDialog").showModal();
}
function calculate(){
  const c=Number($("cost").value)||0,p=Number($("price").value)||0,q=Math.max(1,Number($("quantity").value)||1);
  $("suggested").textContent=money(c*1.4);$("perProfit").textContent=money(p-c);
  $("totalInvestment").textContent=money(c*q);$("totalProfit").textContent=money((p-c)*q);
}
["cost","price","quantity"].forEach(id=>$(id).addEventListener("input",calculate));
$("addOrder").addEventListener("click",()=>openForm());
$("closeDialog").addEventListener("click",()=>$("orderDialog").close());
$("cancelDialog").addEventListener("click",()=>$("orderDialog").close());
$("orderForm").addEventListener("submit",e=>{
  e.preventDefault();
  const model=$("model").value.trim(),cost=Number($("cost").value),price=Number($("price").value),quantity=Math.floor(Number($("quantity").value));
  if(!model||cost<=0||price<=0||quantity<1)return;
  const item={id:editing||crypto.randomUUID(),model,cost,price,quantity,supplier:$("supplier").value.trim(),phone:$("phone").value.trim(),reminder:$("reminder").value,purchased:$("purchased").checked};
  const idx=orders.findIndex(x=>x.id===item.id);if(idx>=0)orders[idx]=item;else orders.push(item);
  save();$("orderDialog").close();scheduleReminder(item);
});
function scheduleReminder(o){
  if(o.purchased||!o.reminder||new Date(o.reminder)<=new Date())return;
  if(!("Notification" in window)||!navigator.serviceWorker)return;
  if(Notification.permission==="granted")navigator.serviceWorker.ready.then(reg=>reg.showNotification("Nat.Nation 👟",{body:`No olvides comprar ${o.model}`})); 
  else if(Notification.permission==="default")Notification.requestPermission();
}
document.querySelectorAll(".tab").forEach(btn=>btn.addEventListener("click",()=>{
  document.querySelectorAll(".tab").forEach(b=>b.classList.toggle("active",b===btn));
  document.querySelectorAll(".view").forEach(v=>v.classList.add("hidden"));
  $("view-"+btn.dataset.view).classList.remove("hidden");
}));
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./service-worker.js").catch(console.error));
render();