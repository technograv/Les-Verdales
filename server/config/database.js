require('dotenv').config();

// Vérifier si PostgreSQL est configuré
const hasPostgreSQL = process.env.DATABASE_URL || (
  process.env.DB_HOST && 
  process.env.DB_NAME && 
  process.env.DB_USER && 
  process.env.DB_PASSWORD &&
  process.env.DB_HOST !== 'localhost' // Éviter les erreurs de connexion locale
);

if (!hasPostgreSQL || process.env.NODE_ENV === 'demo') {
  // Mode démo sans PostgreSQL
  console.log('🟡 DEMO MODE: PostgreSQL non configuré, utilisation de données mockées');
  module.exports = require('./database-demo');
} else {
  // Mode production avec vraie base de données
  const { Pool } = require('pg');
  
  const pool = new Pool({
    connectionString: process.env.DATABASE_URL,
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false
  });

  // Test de connexion
  pool.connect((err, client, release) => {
    if (err) {
      console.error('❌ Erreur de connexion à la base de données:', err.message);
      console.log('🔄 Basculement vers le mode démo...');
      module.exports = require('./database-demo');
    } else {
      console.log('✅ Connexion à PostgreSQL réussie');
      release();
    }
  });

  module.exports = pool;
}