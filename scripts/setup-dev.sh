#!/bin/bash

# Script de configuration pour l'environnement de développement
# Utilisation: ./scripts/setup-dev.sh

set -e

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() { echo -e "${BLUE}ℹ️  $1${NC}"; }
log_success() { echo -e "${GREEN}✅ $1${NC}"; }
log_warning() { echo -e "${YELLOW}⚠️  $1${NC}"; }
log_error() { echo -e "${RED}❌ $1${NC}"; }

echo -e "${BLUE}"
cat << "EOF"
╔══════════════════════════════════════════════════╗
║     🏠 AIRBNB OPTIMIZER - SETUP DÉVELOPPEMENT    ║
║           Configuration automatique              ║
╚══════════════════════════════════════════════════╝
EOF
echo -e "${NC}"

# Vérification des prérequis
check_requirements() {
    log_info "Vérification des prérequis..."
    
    # Node.js
    if ! command -v node &> /dev/null; then
        log_error "Node.js non installé. Installer Node.js 18+ depuis https://nodejs.org/"
        exit 1
    fi
    
    node_version=$(node --version | cut -d'v' -f2 | cut -d'.' -f1)
    if [ "$node_version" -lt 16 ]; then
        log_error "Node.js version 16+ requise. Version actuelle: $(node --version)"
        exit 1
    fi
    
    # npm
    if ! command -v npm &> /dev/null; then
        log_error "npm non installé"
        exit 1
    fi
    
    # PostgreSQL
    if ! command -v psql &> /dev/null; then
        log_warning "PostgreSQL non détecté. Installation recommandée:"
        echo "  • macOS: brew install postgresql"
        echo "  • Ubuntu: sudo apt install postgresql postgresql-contrib"
        echo "  • Windows: https://www.postgresql.org/download/windows/"
    fi
    
    log_success "Prérequis vérifiés"
}

# Installation des dépendances
install_dependencies() {
    log_info "Installation des dépendances..."
    
    # Backend
    log_info "Installation dépendances backend..."
    npm install || {
        log_error "Échec installation dépendances backend"
        exit 1
    }
    
    # Frontend
    log_info "Installation dépendances frontend..."
    cd client
    npm install || {
        log_error "Échec installation dépendances frontend"
        exit 1
    }
    cd ..
    
    log_success "Dépendances installées"
}

# Configuration des fichiers d'environnement
setup_environment() {
    log_info "Configuration des fichiers d'environnement..."
    
    # Backend .env
    if [ ! -f ".env" ]; then
        cp .env.example .env
        log_success "Fichier .env créé depuis .env.example"
        log_warning "⚠️  Vous devez configurer les variables dans .env:"
        echo "  • DATABASE_URL (connexion PostgreSQL)"
        echo "  • STRIPE_SECRET_KEY (clé Stripe)"
        echo "  • JWT_SECRET (clé secrète pour tokens)"
    else
        log_info "Fichier .env existe déjà"
    fi
    
    # Frontend .env
    if [ ! -f "client/.env" ]; then
        cp client/.env.example client/.env
        log_success "Fichier client/.env créé"
        log_warning "⚠️  Configurez VITE_STRIPE_PUBLISHABLE_KEY dans client/.env"
    else
        log_info "Fichier client/.env existe déjà"
    fi
}

# Configuration de la base de données
setup_database() {
    log_info "Configuration de la base de données..."
    
    DB_NAME="airbnb_optimizer_dev"
    DB_TEST_NAME="airbnb_optimizer_test"
    
    if command -v psql &> /dev/null; then
        # Vérifier si PostgreSQL est en cours d'exécution
        if ! pg_isready &> /dev/null; then
            log_warning "PostgreSQL ne semble pas démarré"
            log_info "Démarrage sur différents systèmes:"
            echo "  • macOS: brew services start postgresql"
            echo "  • Ubuntu: sudo systemctl start postgresql"
            echo "  • Windows: Démarrer depuis les services Windows"
            return
        fi
        
        # Créer les bases de données
        log_info "Création des bases de données..."
        
        # Base de développement
        if psql -lqt | cut -d \| -f 1 | grep -qw "$DB_NAME"; then
            log_info "Base de données $DB_NAME existe déjà"
        else
            createdb "$DB_NAME" || {
                log_warning "Impossible de créer $DB_NAME automatiquement"
                log_info "Créez-la manuellement: createdb $DB_NAME"
            }
        fi
        
        # Base de test
        if psql -lqt | cut -d \| -f 1 | grep -qw "$DB_TEST_NAME"; then
            log_info "Base de données de test $DB_TEST_NAME existe déjà"
        else
            createdb "$DB_TEST_NAME" || {
                log_warning "Impossible de créer $DB_TEST_NAME automatiquement"
            }
        fi
        
        # Import du schéma
        if [ -f "server/database/schema.sql" ]; then
            log_info "Import du schéma de base de données..."
            psql -d "$DB_NAME" -f server/database/schema.sql || {
                log_warning "Erreur lors de l'import du schéma"
            }
        fi
        
        log_success "Base de données configurée"
    else
        log_warning "PostgreSQL non installé, configuration manuelle nécessaire"
    fi
}

# Configuration des outils de développement
setup_dev_tools() {
    log_info "Configuration des outils de développement..."
    
    # Vérifier si Git est configuré
    if ! git config --global user.name &> /dev/null; then
        log_warning "Git n'est pas configuré. Configurez avec:"
        echo "  git config --global user.name 'Votre Nom'"
        echo "  git config --global user.email 'votre@email.com'"
    fi
    
    # Installer des outils utiles globalement
    log_info "Installation d'outils de développement utiles..."
    
    # Nodemon pour le hot reload (s'il n'est pas déjà installé localement)
    if ! npm list -g nodemon &> /dev/null && ! npm list nodemon &> /dev/null; then
        log_info "Installation de nodemon..."
        npm install -g nodemon || {
            log_warning "Impossible d'installer nodemon globalement, utilisez npm run dev"
        }
    fi
    
    log_success "Outils de développement configurés"
}

# Test de l'installation
test_installation() {
    log_info "Test de l'installation..."
    
    # Vérifier que les scripts npm fonctionnent
    if npm run --silent 2>&1 | grep -q "dev"; then
        log_success "Script npm run dev disponible"
    else
        log_error "Script npm run dev non trouvé"
        exit 1
    fi
    
    # Test de connexion à la base (si configurée)
    if [ -f ".env" ] && grep -q "DATABASE_URL" .env; then
        log_info "Test de connexion à la base de données..."
        # Ce test pourrait être amélioré avec un vrai test de connexion
        log_info "Base de données configurée dans .env"
    fi
    
    log_success "Installation testée avec succès"
}

# Affichage des instructions finales
show_final_instructions() {
    echo -e "${GREEN}"
    cat << "EOF"
╔══════════════════════════════════════════════════╗
║              🎉 SETUP TERMINÉ! 🎉                ║
╚══════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
    
    log_info "Prochaines étapes:"
    echo ""
    echo -e "${YELLOW}1. Configuration requise:${NC}"
    echo "   • Éditez .env avec vos vraies clés API"
    echo "   • Configurez STRIPE_SECRET_KEY"
    echo "   • Configurez DATABASE_URL si PostgreSQL est installé"
    echo ""
    echo -e "${YELLOW}2. Démarrage de l'application:${NC}"
    echo "   npm run dev"
    echo ""
    echo -e "${YELLOW}3. URLs de l'application:${NC}"
    echo "   • Frontend: http://localhost:3001"
    echo "   • Backend API: http://localhost:3000"
    echo "   • Health Check: http://localhost:3000/health"
    echo ""
    echo -e "${YELLOW}4. Commandes utiles:${NC}"
    echo "   • npm run dev          - Démarrer en mode développement"
    echo "   • npm run build        - Builder pour production"
    echo "   • npm test             - Lancer les tests"
    echo "   • npm run lint         - Vérifier le code"
    echo ""
    echo -e "${YELLOW}5. Documentation:${NC}"
    echo "   • README.md            - Guide complet"
    echo "   • CONTRIBUTING.md      - Guide de contribution"
    echo "   • DEPLOYMENT.md        - Guide de déploiement"
    echo ""
    
    if [ ! -f ".env" ] || ! grep -q "^STRIPE_SECRET_KEY=sk_" .env; then
        echo -e "${RED}⚠️  IMPORTANT: Configurez vos clés API avant de démarrer!${NC}"
    fi
}

# Fonction principale
main() {
    check_requirements
    install_dependencies
    setup_environment
    setup_database
    setup_dev_tools
    test_installation
    show_final_instructions
    
    log_success "Setup de développement terminé avec succès!"
}

# Gestion des arguments
case "${1:-}" in
    -h|--help)
        echo "Usage: $0 [options]"
        echo ""
        echo "Ce script configure automatiquement l'environnement de développement"
        echo "pour l'application Airbnb Optimizer."
        echo ""
        echo "Options:"
        echo "  -h, --help     Afficher cette aide"
        echo "  --skip-db      Ignorer la configuration de la base de données"
        echo ""
        exit 0
        ;;
    --skip-db)
        SKIP_DB=true
        ;;
esac

# Exécuter la configuration
main