const mongoose = require('mongoose');
const { Schema } = mongoose;

const Cliente = mongoose.model('Cliente', new Schema({
  nombre: { type: String, required: true },
  telefono: String,
  correo: String,
  direccion: String,
  departamento: String
}), 'clientes');

const Repartidor = mongoose.model('Repartidor', new Schema({
  nombre: { type: String, required: true },
  telefono: String,
  zonasAsignadas: [String],
  disponible: { type: Boolean, default: true }
}), 'repartidores');

const Envio = mongoose.model('Envio', new Schema({
  cliente: { type: Schema.Types.ObjectId, ref: 'Cliente', required: true },
  repartidor: { type: Schema.Types.ObjectId, ref: 'Repartidor' },
  descripcion: String,
  departamento: String,
  costoEnvio: { type: Number, default: 0 },
  estado: { type: String, enum: ['pendiente', 'en ruta', 'entregado', 'cancelado'], default: 'pendiente' },
  fecha: { type: Date, default: Date.now }
}), 'envios');

const Pago = mongoose.model('Pago', new Schema({
  envio: { type: Schema.Types.ObjectId, ref: 'Envio', required: true },
  monto: { type: Number, required: true },
  metodoPago: { type: String, enum: ['efectivo', 'tarjeta', 'transferencia'], default: 'efectivo' },
  estado: { type: String, enum: ['pendiente', 'en revisión', 'aprobado', 'rechazado'], default: 'pendiente' },
  fecha: { type: Date, default: Date.now }
}), 'pagos');

module.exports = { Cliente, Repartidor, Envio, Pago };
