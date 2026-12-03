require('dns').setServers(['8.8.8.8','1.1.1.1']);
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/api/clientes', require('./routes/clientes'));
app.use('/api/repartidores', require('./routes/repartidores'));
app.use('/api/envios', require('./routes/envios'));
app.use('/api/pagos', require('./routes/pagos'));
app.use('/api/busquedas', require('./routes/busquedas'));

const PORT = process.env.PORT || 3000;
mongoose.connect(process.env.MONGO_URI)
  .then(() => {
    console.log('✅ Conectado a MongoDB Atlas');
    app.listen(PORT, () => console.log(`🚀 http://localhost:${PORT}`));
  })
  .catch(err => { console.error('❌ Error de conexión:', err.message); process.exit(1); });
