const express = require('express');
const { Repartidor, Envio, Pago } = require('../models');
const router = express.Router();

const lista = (v, def) => (v ? String(v).split(',').map(s => s.trim()) : def);
const exacto = v => ({ $regex: `^${String(v).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' });
const rango = (min, max) => {
  const r = {};
  if (min !== undefined && min !== '') r.$gte = Number(min);
  if (max !== undefined && max !== '') r.$lte = Number(max);
  return Object.keys(r).length ? r : undefined;
};
const err = (res, e) => res.status(500).json({ error: e.message });

// 1) Envíos pendientes o en ruta, por departamento y costo de envío
router.get('/envios', async (req, res) => {
  try {
    const { estado, departamento, costoMin, costoMax } = req.query;
    const f = { estado: { $in: lista(estado, ['pendiente', 'en ruta']) } };
    if (departamento) f.departamento = exacto(departamento);
    const c = rango(costoMin, costoMax); if (c) f.costoEnvio = c;
    res.json(await Envio.find(f).populate('cliente repartidor').sort({ costoEnvio: -1 }));
  } catch (e) { err(res, e); }
});

// 2) Repartidores disponibles por zonas asignadas
router.get('/repartidores-disponibles', async (req, res) => {
  try {
    const { disponible, zona } = req.query;
    const f = { disponible: disponible === 'false' ? false : true };
    if (zona) f.zonasAsignadas = exacto(zona);
    res.json(await Repartidor.find(f));
  } catch (e) { err(res, e); }
});

// 3) Pagos que requieren revisión: estado, monto y método de pago
router.get('/pagos-revision', async (req, res) => {
  try {
    const { estado, montoMin, montoMax, metodoPago } = req.query;
    const f = { estado: { $in: lista(estado, ['pendiente', 'en revisión']) } };
    const m = rango(montoMin, montoMax); if (m) f.monto = m;
    if (metodoPago) f.metodoPago = metodoPago;
    res.json(await Pago.find(f).populate('envio').sort({ monto: -1 }));
  } catch (e) { err(res, e); }
});

// 4) Clientes con mayor cantidad de envíos y costos acumulados
router.get('/clientes-top', async (req, res) => {
  try {
    const minEnvios = Number(req.query.minEnvios) || 1;
    const limite = Number(req.query.limite) || 10;
    res.json(await Envio.aggregate([
      { $group: { _id: '$cliente', totalEnvios: { $sum: 1 }, costoAcumulado: { $sum: '$costoEnvio' } } },
      { $match: { totalEnvios: { $gte: minEnvios } } },
      { $sort: { totalEnvios: -1, costoAcumulado: -1 } },
      { $limit: limite },
      { $lookup: { from: 'clientes', localField: '_id', foreignField: '_id', as: 'cliente' } },
      { $unwind: '$cliente' },
      { $project: { _id: 0, nombre: '$cliente.nombre', departamento: '$cliente.departamento', totalEnvios: 1, costoAcumulado: 1 } }
    ]));
  } catch (e) { err(res, e); }
});

// 5) Repartidores con alto volumen de entregas (filtro: mínimo de envíos entregados)
router.get('/repartidores-top', async (req, res) => {
  try {
    const minEntregados = Number(req.query.minEntregados) || 1;
    res.json(await Envio.aggregate([
      { $match: { estado: 'entregado', repartidor: { $ne: null } } },
      { $group: { _id: '$repartidor', entregados: { $sum: 1 } } },
      { $match: { entregados: { $gte: minEntregados } } },
      { $sort: { entregados: -1 } },
      { $lookup: { from: 'repartidores', localField: '_id', foreignField: '_id', as: 'repartidor' } },
      { $unwind: '$repartidor' },
      { $project: { _id: 0, nombre: '$repartidor.nombre', telefono: '$repartidor.telefono', entregados: 1 } }
    ]));
  } catch (e) { err(res, e); }
});

module.exports = router;
