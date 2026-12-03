const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

async function api(url, metodo = 'GET', cuerpo) {
  const r = await fetch(url, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  const datos = await r.json();
  if (!r.ok) throw new Error(datos.error || 'Error en la petición');
  return datos;
}

function tabla(filas, columnas) {
  if (!filas.length) return '<p class="vacio">Sin resultados.</p>';
  const cab = columnas.map(c => `<th>${esc(c[0])}</th>`).join('');
  const cuerpo = filas.map(f => `<tr>${columnas.map(c => `<td>${esc(c[1](f))}</td>`).join('')}</tr>`).join('');
  return `<table><thead><tr>${cab}</tr></thead><tbody>${cuerpo}</tbody></table>`;
}

/* ---------- Menú ---------- */
document.querySelectorAll('#menu button').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('#menu button').forEach(x => x.classList.remove('activo'));
  b.classList.add('activo');
  document.querySelectorAll('main > section').forEach(s => s.hidden = s.id !== b.dataset.sec);
  if (ENT[b.dataset.sec]) cargar(b.dataset.sec);
}));

/* ---------- CRUDs ---------- */
const ENT = {
  clientes: {
    titulo: 'Clientes',
    campos: [{ n: 'nombre' }, { n: 'telefono', l: 'teléfono' }, { n: 'correo' }, { n: 'direccion', l: 'dirección' }, { n: 'departamento' }]
  },
  repartidores: {
    titulo: 'Repartidores',
    campos: [{ n: 'nombre' }, { n: 'telefono', l: 'teléfono' }, { n: 'zonasAsignadas', t: 'array', l: 'zonas (separadas por coma)' }, { n: 'disponible', t: 'bool' }]
  },
  envios: {
    titulo: 'Envíos',
    campos: [
      { n: 'cliente', t: 'ref', ref: 'clientes' }, { n: 'repartidor', t: 'ref', ref: 'repartidores' },
      { n: 'descripcion', l: 'descripción' }, { n: 'departamento' },
      { n: 'costoEnvio', t: 'number', l: 'costo de envío' },
      { n: 'estado', t: 'select', op: ['pendiente', 'en ruta', 'entregado', 'cancelado'] }
    ]
  }
};
const datos = {};   // guarda las filas cargadas de cada colección
const editando = {}; // id que se está editando por colección

function valorMostrar(campo, f) {
  const v = f[campo.n];
  if (campo.t === 'ref') return v?.nombre || '—';
  if (campo.t === 'array') return (v || []).join(', ');
  if (campo.t === 'bool') return v ? 'Sí' : 'No';
  return v ?? '';
}

async function dibujar(clave) {
  const e = ENT[clave];
  const sec = document.getElementById(clave);
  let inputs = '';
  for (const c of e.campos) {
    const et = c.l || c.n;
    if (c.t === 'bool') inputs += `<label class="check"><input type="checkbox" name="${c.n}" checked> ${esc(et)}</label>`;
    else if (c.t === 'select') inputs += `<select name="${c.n}">${c.op.map(o => `<option>${o}</option>`).join('')}</select>`;
    else if (c.t === 'ref') {
      const lista = await api('/api/' + c.ref);
      inputs += `<select name="${c.n}"><option value="">— ${esc(c.n)} —</option>${lista.map(x => `<option value="${x._id}">${esc(x.nombre)}</option>`).join('')}</select>`;
    } else inputs += `<input name="${c.n}" placeholder="${esc(et)}" ${c.t === 'number' ? 'type="number" step="0.01"' : ''}>`;
  }
  sec.innerHTML = `
    <div class="tarjeta">
      <h2>${e.titulo}</h2>
      <form id="f-${clave}">${inputs}
        <button type="submit" id="g-${clave}">Guardar</button>
        <button type="button" class="gris" id="c-${clave}" hidden>Cancelar</button>
      </form>
      <div class="msg" id="m-${clave}"></div>
      <div class="tabla" id="t-${clave}"></div>
    </div>`;
  const form = document.getElementById('f-' + clave);
  form.addEventListener('submit', ev => { ev.preventDefault(); guardar(clave); });
  document.getElementById('c-' + clave).addEventListener('click', () => limpiar(clave));
}

function limpiar(clave) {
  editando[clave] = null;
  document.getElementById('f-' + clave).reset();
  document.getElementById('g-' + clave).textContent = 'Guardar';
  document.getElementById('c-' + clave).hidden = true;
}

async function guardar(clave) {
  const e = ENT[clave], form = document.getElementById('f-' + clave), msg = document.getElementById('m-' + clave);
  const cuerpo = {};
  for (const c of e.campos) {
    const el = form.elements[c.n];
    if (c.t === 'bool') cuerpo[c.n] = el.checked;
    else if (c.t === 'array') cuerpo[c.n] = el.value.split(',').map(s => s.trim()).filter(Boolean);
    else if (c.t === 'number') cuerpo[c.n] = Number(el.value || 0);
    else if (c.t === 'ref' && !el.value) { if (c.n === 'cliente') { msg.innerHTML = '<span class="error">Selecciona un cliente</span>'; return; } }
    else cuerpo[c.n] = el.value;
  }
  try {
    const id = editando[clave];
    await api('/api/' + clave + (id ? '/' + id : ''), id ? 'PUT' : 'POST', cuerpo);
    msg.textContent = id ? 'Actualizado ✅' : 'Creado ✅';
    limpiar(clave);
    cargar(clave, false);
  } catch (err) { msg.innerHTML = `<span class="error">${esc(err.message)}</span>`; }
}

async function cargar(clave, redibujar = true) {
  if (redibujar) await dibujar(clave);
  const e = ENT[clave];
  datos[clave] = await api('/api/' + clave);
  const cols = e.campos.map(c => [c.l || c.n, f => valorMostrar(c, f)]);
  const cont = document.getElementById('t-' + clave);
  cont.innerHTML = tabla(datos[clave], cols).replace('</tr></thead>', '<th>Acciones</th></tr></thead>');
  cont.querySelectorAll('tbody tr').forEach((tr, i) => {
    const f = datos[clave][i];
    const td = document.createElement('td');
    td.innerHTML = '<button class="editar">Editar</button> <button class="rojo borrar">Eliminar</button>';
    td.querySelector('.editar').addEventListener('click', () => editar(clave, f));
    td.querySelector('.borrar').addEventListener('click', () => borrar(clave, f._id));
    tr.appendChild(td);
  });
}

function editar(clave, f) {
  const form = document.getElementById('f-' + clave);
  for (const c of ENT[clave].campos) {
    const el = form.elements[c.n];
    if (c.t === 'bool') el.checked = !!f[c.n];
    else if (c.t === 'array') el.value = (f[c.n] || []).join(', ');
    else if (c.t === 'ref') el.value = f[c.n]?._id || '';
    else el.value = f[c.n] ?? '';
  }
  editando[clave] = f._id;
  document.getElementById('g-' + clave).textContent = 'Actualizar';
  document.getElementById('c-' + clave).hidden = false;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function borrar(clave, id) {
  if (!confirm('¿Eliminar este registro?')) return;
  try { await api('/api/' + clave + '/' + id, 'DELETE'); cargar(clave, false); }
  catch (err) { document.getElementById('m-' + clave).innerHTML = `<span class="error">${esc(err.message)}</span>`; }
}

/* ---------- Búsquedas ---------- */
const COLS = {
  r1: [['Cliente', f => f.cliente?.nombre || '—'], ['Descripción', f => f.descripcion], ['Departamento', f => f.departamento], ['Costo', f => '$' + f.costoEnvio], ['Estado', f => f.estado], ['Repartidor', f => f.repartidor?.nombre || 'Sin asignar']],
  r2: [['Nombre', f => f.nombre], ['Teléfono', f => f.telefono], ['Zonas', f => (f.zonasAsignadas || []).join(', ')], ['Disponible', f => f.disponible ? 'Sí' : 'No']],
  r3: [['Envío', f => f.envio?.descripcion || '—'], ['Monto', f => '$' + f.monto], ['Método', f => f.metodoPago], ['Estado', f => f.estado]],
  r4: [['Cliente', f => f.nombre], ['Departamento', f => f.departamento], ['Total de envíos', f => f.totalEnvios], ['Costo acumulado', f => '$' + f.costoAcumulado.toFixed(2)]],
  r5: [['Repartidor', f => f.nombre], ['Teléfono', f => f.telefono], ['Envíos entregados', f => f.entregados]]
};

document.querySelectorAll('#busquedas form').forEach(form => {
  const buscar = async () => {
    const params = new URLSearchParams();
    new FormData(form).forEach((v, k) => { if (v !== '') params.append(k, v); });
    const cont = document.getElementById(form.dataset.res);
    try {
      const filas = await api(form.dataset.url + '?' + params.toString());
      cont.innerHTML = tabla(filas, COLS[form.dataset.res]);
    } catch (err) { cont.innerHTML = `<p class="error">${esc(err.message)}</p>`; }
  };
  form.addEventListener('submit', ev => { ev.preventDefault(); buscar(); });
  buscar(); // carga inicial
});

cargar('clientes');
