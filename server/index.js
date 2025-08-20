const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const path = require('path');
const { RateLimiterMemory } = require('rate-limiter-flexible');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Configuration de sécurité
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginEmbedderPolicy: false,
  contentSecurityPolicy: false // Désactiver pour développement local
}));

// Servir les fichiers statiques
app.use('/static', express.static(path.join(__dirname, 'public')));

// Configuration du rate limiting
const rateLimiter = new RateLimiterMemory({
  keyGenerator: (req) => req.ip,
  points: 100, // Nombre de requêtes
  duration: 60, // Par minute
});

app.use(async (req, res, next) => {
  try {
    await rateLimiter.consume(req.ip);
    next();
  } catch (rejRes) {
    res.status(429).json({
      error: 'Trop de requêtes, veuillez réessayer plus tard'
    });
  }
});

// Configuration CORS
app.use(cors({
  origin: [
    'http://localhost:3001',
    'http://127.0.0.1:3001',
    process.env.FRONTEND_URL
  ].filter(Boolean),
  credentials: false, // Désactiver les credentials pour éviter les warnings de partitionnement
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
}));

// Headers supplémentaires pour éviter les warnings de partitionnement
app.use((req, res, next) => {
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
  res.setHeader('Cross-Origin-Embedder-Policy', 'unsafe-none');
  next();
});

// Middleware pour parser le JSON (sauf pour les webhooks Stripe)
app.use('/api/reservations/webhook', express.raw({type: 'application/json'}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Import des routes
const reservationsRoutes = require('./routes/reservations');
const propertiesRoutes = require('./routes/properties');
const analyticsRoutes = require('./routes/analytics');
const syncRoutes = require('./routes/sync');
const icalRoutes = require('./routes/ical');

// Routes API
app.use('/api/reservations', reservationsRoutes);
app.use('/api/properties', propertiesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/sync', syncRoutes);
app.use('/api/ical', icalRoutes);

// Route de santé
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// Route favicon
app.get('/favicon.ico', (req, res) => {
  res.setHeader('Content-Type', 'image/x-icon');
  res.setHeader('Cache-Control', 'public, max-age=31536000');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.sendFile(path.join(__dirname, 'public', 'favicon.ico'));
});

// Route par défaut
app.get('/', (req, res) => {
  // Si c'est une requête depuis un navigateur, servir la page HTML
  const acceptHeader = req.get('Accept') || '';
  if (acceptHeader.includes('text/html')) {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
  } else {
    // Pour les API calls, retourner JSON
    res.json({ 
      message: 'API Optimisation Airbnb',
      version: '1.0.0',
      documentation: '/api/docs'
    });
  }
});

// Gestion des erreurs 404
app.use('*', (req, res) => {
  res.status(404).json({ 
    error: 'Route non trouvée',
    path: req.originalUrl 
  });
});

// Gestionnaire d'erreurs global
app.use((error, req, res, next) => {
  console.error('Erreur serveur:', error);
  
  // Erreur de validation Joi
  if (error.isJoi) {
    return res.status(400).json({
      error: 'Données invalides',
      details: error.details.map(detail => detail.message)
    });
  }

  // Erreur base de données
  if (error.code === '23505') { // Contrainte d'unicité PostgreSQL
    return res.status(409).json({
      error: 'Conflit de données - enregistrement déjà existant'
    });
  }

  if (error.code === '23503') { // Contrainte de clé étrangère PostgreSQL
    return res.status(400).json({
      error: 'Référence invalide - données liées introuvables'
    });
  }

  // Erreur par défaut
  res.status(error.status || 500).json({
    error: process.env.NODE_ENV === 'production' ? 
      'Erreur interne du serveur' : 
      error.message,
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
  });
});

// Gestionnaire de fermeture propre
process.on('SIGINT', async () => {
  console.log('📊 Fermeture du serveur...');
  
  try {
    // Fermer les connexions base de données
    await require('./config/database').end();
    console.log('✅ Base de données fermée');
    
    process.exit(0);
  } catch (error) {
    console.error('❌ Erreur fermeture:', error);
    process.exit(1);
  }
});

// Démarrage du serveur
app.listen(PORT, () => {
  console.log(`🚀 Serveur démarré sur le port ${PORT}`);
  console.log(`🌍 Environnement: ${process.env.NODE_ENV || 'development'}`);
  console.log(`📍 URL: http://localhost:${PORT}`);
  
  // Initialiser les services
  require('./services/SynchronizationService');
  console.log('🔄 Service de synchronisation initialisé');
});

module.exports = app;