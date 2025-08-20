# Guide de Déploiement - Application d'Optimisation Airbnb

## 🚀 Options de Déploiement

### Option 1: Déploiement Cloud (Recommandé)

#### **Heroku (Le plus simple)**

1. **Préparation**
```bash
# Installer Heroku CLI
npm install -g heroku

# Login Heroku
heroku login

# Créer l'application
heroku create votre-app-airbnb
```

2. **Configuration Base de Données**
```bash
# Ajouter PostgreSQL
heroku addons:create heroku-postgresql:hobby-dev

# Obtenir l'URL de la DB
heroku config:get DATABASE_URL
```

3. **Variables d'Environnement**
```bash
heroku config:set NODE_ENV=production
heroku config:set JWT_SECRET=votre_super_secret_jwt_key
heroku config:set STRIPE_SECRET_KEY=sk_live_votre_cle_stripe
heroku config:set STRIPE_PUBLISHABLE_KEY=pk_live_votre_cle_publique
heroku config:set EMAIL_HOST=smtp.gmail.com
heroku config:set EMAIL_USER=votre@email.com
heroku config:set EMAIL_PASS=votre_mot_de_passe_app
```

4. **Déploiement**
```bash
# Commit et push
git add .
git commit -m "Initial deployment"
git push heroku main

# Créer les tables
heroku run npm run db:migrate
```

#### **DigitalOcean App Platform**

1. **Via l'interface web DigitalOcean**
   - Connecter votre repo GitHub
   - Sélectionner Node.js
   - Configurer les variables d'environnement
   - Ajouter une base PostgreSQL

2. **Configuration automatique**
   - Build Command: `npm run build`
   - Run Command: `npm start`

#### **Railway (Alternative moderne)**

1. **Déploiement en un clic**
```bash
npx @railway/cli login
railway init
railway up
```

2. **Ajouter PostgreSQL**
```bash
railway add postgresql
```

### Option 2: VPS Personnel

#### **Prérequis Serveur**
- Ubuntu 20.04+ / CentOS 8+
- Node.js 18+
- PostgreSQL 14+
- Nginx
- SSL Certificate (Let's Encrypt)

#### **Installation**
```bash
# Mise à jour système
sudo apt update && sudo apt upgrade -y

# Installation Node.js
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Installation PostgreSQL
sudo apt install postgresql postgresql-contrib

# Installation Nginx
sudo apt install nginx

# Installation PM2 (Process Manager)
sudo npm install -g pm2
```

#### **Configuration Base de Données**
```bash
# Connexion PostgreSQL
sudo -u postgres psql

# Création utilisateur et base
CREATE USER airbnb_user WITH PASSWORD 'mot_de_passe_securise';
CREATE DATABASE airbnb_optimizer OWNER airbnb_user;
GRANT ALL PRIVILEGES ON DATABASE airbnb_optimizer TO airbnb_user;
\q

# Import du schéma
psql -U airbnb_user -d airbnb_optimizer < server/database/schema.sql
```

#### **Configuration Nginx**
```nginx
# /etc/nginx/sites-available/airbnb-optimizer
server {
    listen 80;
    server_name votre-domaine.com www.votre-domaine.com;

    # API Backend
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Frontend Static Files
    location / {
        root /var/www/airbnb-optimizer/client/dist;
        try_files $uri $uri/ /index.html;
        
        # Cache static assets
        location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
            expires 1y;
            add_header Cache-Control "public, immutable";
        }
    }
}
```

#### **SSL avec Let's Encrypt**
```bash
# Installation Certbot
sudo apt install certbot python3-certbot-nginx

# Obtenir certificat SSL
sudo certbot --nginx -d votre-domaine.com -d www.votre-domaine.com

# Auto-renouvellement
sudo crontab -e
# Ajouter: 0 12 * * * /usr/bin/certbot renew --quiet
```

#### **Démarrage avec PM2**
```bash
# Configuration PM2
cat > ecosystem.config.js << EOF
module.exports = {
  apps: [{
    name: 'airbnb-optimizer',
    script: 'server/index.js',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'development'
    },
    env_production: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
EOF

# Démarrer l'application
pm2 start ecosystem.config.js --env production

# Sauvegarder la configuration PM2
pm2 save
pm2 startup
```

## 🔧 Configuration Production

### Variables d'Environnement Obligatoires

```bash
# Base de données
DATABASE_URL=postgresql://user:password@host:port/database

# JWT
JWT_SECRET=votre_secret_jwt_super_securise_256_bits

# Stripe
STRIPE_SECRET_KEY=sk_live_votre_cle_stripe_live
STRIPE_PUBLISHABLE_KEY=pk_live_votre_cle_publique_live
STRIPE_WEBHOOK_SECRET=whsec_votre_webhook_secret

# APIs Externes (optionnelles mais recommandées)
AIRBNB_API_KEY=votre_cle_airbnb
BOOKING_API_KEY=votre_cle_booking
VRBO_API_KEY=votre_cle_vrbo

# Email
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=587
EMAIL_USER=votre@email.com
EMAIL_PASS=votre_mot_de_passe_application

# Application
NODE_ENV=production
PORT=3000
FRONTEND_URL=https://votre-domaine.com
```

### Optimisations Production

#### **1. Build Optimisé**
```bash
# Frontend
cd client
npm run build

# Backend (si TypeScript)
npm run build
```

#### **2. Compression et Cache**
```javascript
// server/index.js - Ajouter
const compression = require('compression')
app.use(compression())

// Cache headers pour assets statiques
app.use(express.static('client/dist', {
  maxAge: '1y',
  etag: false
}))
```

#### **3. Monitoring et Logs**
```bash
# Installation Winston pour les logs
npm install winston winston-daily-rotate-file

# PM2 Monitoring
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:compress true
```

## 🛡️ Sécurité Production

### **1. Firewall**
```bash
# Ubuntu UFW
sudo ufw allow ssh
sudo ufw allow 80
sudo ufw allow 443
sudo ufw enable
```

### **2. Mise à jour automatique**
```bash
# Crontab pour mises à jour sécurité
sudo crontab -e
# Ajouter: 0 6 * * 1 apt update && apt upgrade -y
```

### **3. Monitoring**
```bash
# Installation htop et netdata
sudo apt install htop
bash <(curl -Ss https://my-netdata.io/kickstart.sh)
```

### **4. Backup Automatique**
```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
pg_dump -U airbnb_user airbnb_optimizer > /backup/db_$DATE.sql
find /backup -name "db_*.sql" -mtime +7 -delete

# Crontab: 0 2 * * * /path/to/backup.sh
```

## 📊 Monitoring et Maintenance

### **1. Health Checks**
```javascript
// server/routes/health.js
router.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    database: 'connected' // Vérifier connection DB
  })
})
```

### **2. Alertes**
```bash
# Script d'alerte simple
#!/bin/bash
if ! curl -f http://localhost:3000/health > /dev/null 2>&1; then
    echo "Application down!" | mail -s "Alert: Airbnb App Down" admin@votre-domaine.com
fi
```

### **3. Logs Centralisés**
- Utiliser services comme Loggly, Papertrail
- Ou ElasticSearch + Kibana pour setup avancé

## 🚀 Mise en Production - Checklist

- [ ] Variables d'environnement configurées
- [ ] Base de données créée et migrée
- [ ] SSL/HTTPS activé
- [ ] Firewall configuré
- [ ] Backup automatique activé
- [ ] Monitoring en place
- [ ] Logs configurés
- [ ] Tests de charge effectués
- [ ] Plan de rollback préparé
- [ ] Documentation à jour

## 🔄 Mise à jour Production

```bash
# Script de déploiement
#!/bin/bash
echo "🚀 Déploiement en cours..."

# Backup DB
npm run backup:db

# Pull code
git pull origin main

# Install dependencies
npm install
cd client && npm install && cd ..

# Build frontend
npm run build

# Restart application
pm2 restart airbnb-optimizer

echo "✅ Déploiement terminé!"
```

## 📞 Support

En cas de problème :
1. Vérifier les logs : `pm2 logs`
2. Status application : `pm2 status`
3. Monitoring : `htop`, `netdata`
4. Base de données : `psql -U airbnb_user -d airbnb_optimizer`

---

**Bon déploiement ! 🎉**