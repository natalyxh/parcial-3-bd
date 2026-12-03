require('dns').setServers(['8.8.8.8','1.1.1.1']);
// Llena la base con datos de prueba:  npm run seed
require('dotenv').config();
const mongoose = require('mongoose');
const { Cliente, Repartidor, Envio, Pago } = require('./models');

(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  await Promise.all([Cliente.deleteMany(), Repartidor.deleteMany(), Envio.deleteMany(), Pago.deleteMany()]);

  const clientes = await Cliente.insertMany([
    { nombre: 'Ana López', telefono: '7000-0001', correo: 'ana@mail.com', direccion: 'Col. Centro', departamento: 'San Miguel' },
    { nombre: 'Carlos Pérez', telefono: '7000-0002', correo: 'carlos@mail.com', direccion: 'Barrio Concepción', departamento: 'Usulután' },
    { nombre: 'María Gómez', telefono: '7000-0003', correo: 'maria@mail.com', direccion: 'Av. Roosevelt', departamento: 'San Salvador' },
    { nombre: 'José Rivas', telefono: '7000-0004', correo: 'jose@mail.com', direccion: 'Col. Escalón', departamento: 'La Unión' }
  ]);
  const reps = await Repartidor.insertMany([
    { nombre: 'Luis Martínez', telefono: '7100-0001', zonasAsignadas: ['San Miguel', 'Usulután'], disponible: true },
    { nombre: 'Pedro Hernández', telefono: '7100-0002', zonasAsignadas: ['San Salvador'], disponible: true },
    { nombre: 'Rosa Chávez', telefono: '7100-0003', zonasAsignadas: ['La Unión', 'San Miguel'], disponible: false }
  ]);
  const E = (c, r, d, dep, costo, estado) => ({ cliente: clientes[c]._id, repartidor: r === null ? null : reps[r]._id, descripcion: d, departamento: dep, costoEnvio: costo, estado });
  const envios = await Envio.insertMany([
    E(0, 0, 'Documentos', 'San Miguel', 3.5, 'pendiente'),
    E(0, 0, 'Paquete pequeño', 'San Miguel', 5, 'en ruta'),
    E(1, 0, 'Ropa', 'Usulután', 6.75, 'entregado'),
    E(1, 0, 'Zapatos', 'Usulután', 7, 'entregado'),
    E(2, 1, 'Laptop', 'San Salvador', 12, 'en ruta'),
    E(2, 1, 'Libros', 'San Salvador', 4.5, 'entregado'),
    E(2, 1, 'Caja mediana', 'San Salvador', 8, 'entregado'),
    E(3, 2, 'Medicinas', 'La Unión', 9, 'pendiente'),
    E(3, null, 'Repuestos', 'La Unión', 10, 'pendiente')
  ]);
  await Pago.insertMany([
    { envio: envios[0]._id, monto: 3.5, metodoPago: 'efectivo', estado: 'pendiente' },
    { envio: envios[1]._id, monto: 5, metodoPago: 'tarjeta', estado: 'en revisión' },
    { envio: envios[2]._id, monto: 6.75, metodoPago: 'transferencia', estado: 'aprobado' },
    { envio: envios[4]._id, monto: 12, metodoPago: 'tarjeta', estado: 'en revisión' },
    { envio: envios[7]._id, monto: 9, metodoPago: 'transferencia', estado: 'pendiente' }
  ]);
  console.log('🌱 Datos de prueba insertados');
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
