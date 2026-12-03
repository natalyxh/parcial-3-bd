// Fábrica de CRUD: crea las 5 rutas (crear, listar, obtener, actualizar, eliminar) para cualquier modelo
const express = require('express');

module.exports = (Model, populate = '') => {
  const router = express.Router();
  const poblar = q => (populate ? q.populate(populate) : q);
  const fallo = (res, e, code = 500) => res.status(code).json({ error: e.message });

  router.post('/', async (req, res) => {            // CREATE
    try { res.status(201).json(await Model.create(req.body)); } catch (e) { fallo(res, e, 400); }
  });
  router.get('/', async (req, res) => {             // READ (todos)
    try { res.json(await poblar(Model.find().sort({ _id: -1 }))); } catch (e) { fallo(res, e); }
  });
  router.get('/:id', async (req, res) => {          // READ (uno)
    try {
      const doc = await poblar(Model.findById(req.params.id));
      doc ? res.json(doc) : res.status(404).json({ error: 'No encontrado' });
    } catch (e) { fallo(res, e, 400); }
  });
  router.put('/:id', async (req, res) => {          // UPDATE
    try {
      const doc = await Model.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
      doc ? res.json(doc) : res.status(404).json({ error: 'No encontrado' });
    } catch (e) { fallo(res, e, 400); }
  });
  router.delete('/:id', async (req, res) => {       // DELETE
    try {
      const doc = await Model.findByIdAndDelete(req.params.id);
      doc ? res.json({ mensaje: 'Eliminado' }) : res.status(404).json({ error: 'No encontrado' });
    } catch (e) { fallo(res, e, 400); }
  });
  return router;
};
