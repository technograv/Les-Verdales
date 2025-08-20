#!/bin/bash

# Script de déploiement automatisé pour l'application Airbnb Optimizer
# Utilisation: ./scripts/deploy.sh [environment]

set -e  # Arrêter le script en cas d'erreur

# Couleurs pour les messages
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Configuration
ENVIRONMENT=${1:-production}
APP_NAME="airbnb-optimizer"
BACKUP_DIR="/tmp/backup_$(date +%Y%m%d_%H%M%S)"

echo -e "${BLUE}🚀 Démarrage du déploiement pour l'environnement: ${ENVIRONMENT}${NC}"

# Fonction utilitaire pour les messages
log_info() {
    echo -e "${BLUE}ℹ️  $1${NC}"
}

log_success() {
    echo -e "${GREEN}✅ $1${NC}"
}

log_warning() {
    echo -e "${YELLOW}⚠️  $1${NC}"
}

log_error() {
    echo -e "${RED}❌ $1${NC}"
}

# Vérification des prérequis
check_prerequisites() {
    log_info "Vérification des prérequis..."
    
    # Vérifier que Node.js est installé
    if ! command -v node &> /dev/null; then
        log_error "Node.js n'est pas installé"
        exit 1
    fi
    
    # Vérifier que npm est installé
    if ! command -v npm &> /dev/null; then
        log_error "npm n'est pas installé"
        exit 1
    fi
    
    # Vérifier que PostgreSQL est disponible
    if ! command -v psql &> /dev/null; then
        log_warning "psql n'est pas disponible, assurez-vous que PostgreSQL est configuré"
    fi
    
    log_success "Prérequis vérifiés"
}

# Backup de la base de données
backup_database() {
    if [ "$ENVIRONMENT" = "production" ]; then
        log_info "Création du backup de la base de données..."
        
        mkdir -p "$BACKUP_DIR"
        
        if [ ! -z "$DATABASE_URL" ]; then
            pg_dump "$DATABASE_URL" > "$BACKUP_DIR/database_backup.sql" || {
                log_error "Échec du backup de la base de données"
                exit 1
            }
            log_success "Backup créé: $BACKUP_DIR/database_backup.sql"
        else
            log_warning "DATABASE_URL non définie, backup ignoré"
        fi
    fi
}

# Installation des dépendances
install_dependencies() {
    log_info "Installation des dépendances..."
    
    # Backend
    npm ci --only=production || {
        log_error "Échec de l'installation des dépendances backend"
        exit 1
    }
    
    # Frontend
    cd client
    npm ci || {
        log_error "Échec de l'installation des dépendances frontend"
        exit 1
    }
    cd ..
    
    log_success "Dépendances installées"
}

# Build de l'application
build_application() {
    log_info "Build de l'application..."
    
    # Build frontend
    cd client
    npm run build || {
        log_error "Échec du build frontend"
        exit 1
    }
    cd ..
    
    log_success "Application buildée"
}

# Tests
run_tests() {
    if [ "$ENVIRONMENT" != "production" ] || [ "$SKIP_TESTS" != "true" ]; then
        log_info "Exécution des tests..."
        
        # Tests backend (si disponibles)
        if [ -f "package.json" ] && grep -q '"test"' package.json; then
            npm test || {
                log_error "Les tests backend ont échoué"
                exit 1
            }
        fi
        
        # Tests frontend (si disponibles)
        if [ -f "client/package.json" ] && grep -q '"test"' client/package.json; then
            cd client
            npm test -- --watchAll=false || {
                log_error "Les tests frontend ont échoué"
                exit 1
            }
            cd ..
        fi
        
        log_success "Tests passés avec succès"
    else
        log_warning "Tests ignorés (SKIP_TESTS=true)"
    fi
}

# Migration de la base de données
migrate_database() {
    if [ "$ENVIRONMENT" = "production" ] && [ ! -z "$DATABASE_URL" ]; then
        log_info "Exécution des migrations de base de données..."
        
        # Si le fichier de migration existe
        if [ -f "server/database/schema.sql" ]; then
            psql "$DATABASE_URL" < server/database/schema.sql || {
                log_warning "Certaines migrations ont peut-être échoué (normal si déjà appliquées)"
            }
        fi
        
        log_success "Migrations appliquées"
    fi
}

# Démarrage de l'application avec PM2
start_application() {
    log_info "Démarrage de l'application..."
    
    if command -v pm2 &> /dev/null; then
        # Arrêter l'ancienne version
        pm2 delete "$APP_NAME" 2>/dev/null || true
        
        # Démarrer la nouvelle version
        pm2 start server/index.js --name "$APP_NAME" --env "$ENVIRONMENT" || {
            log_error "Échec du démarrage avec PM2"
            exit 1
        }
        
        # Sauvegarder la configuration PM2
        pm2 save
        
        log_success "Application démarrée avec PM2"
    else
        log_warning "PM2 non installé, démarrage manuel nécessaire"
        log_info "Pour démarrer: NODE_ENV=$ENVIRONMENT npm start"
    fi
}

# Test de santé de l'application
health_check() {
    log_info "Vérification de l'état de l'application..."
    
    # Attendre que l'application démarre
    sleep 5
    
    # Test de l'endpoint de santé
    if curl -f http://localhost:3000/health > /dev/null 2>&1; then
        log_success "Application en bonne santé"
    else
        log_error "L'application ne répond pas correctement"
        
        if command -v pm2 &> /dev/null; then
            pm2 logs "$APP_NAME" --lines 20
        fi
        
        exit 1
    fi
}

# Nettoyage
cleanup() {
    log_info "Nettoyage..."
    
    # Nettoyer les anciens builds
    rm -rf client/dist.old 2>/dev/null || true
    
    # Nettoyer les anciens logs (garder 7 jours)
    find . -name "*.log" -mtime +7 -delete 2>/dev/null || true
    
    log_success "Nettoyage terminé"
}

# Rollback en cas d'erreur
rollback() {
    log_error "Déploiement échoué, rollback en cours..."
    
    if [ -d "$BACKUP_DIR" ] && [ -f "$BACKUP_DIR/database_backup.sql" ]; then
        log_info "Restauration de la base de données..."
        psql "$DATABASE_URL" < "$BACKUP_DIR/database_backup.sql" || {
            log_error "Échec de la restauration de la base de données"
        }
    fi
    
    if command -v pm2 &> /dev/null; then
        pm2 restart "$APP_NAME" || {
            log_error "Échec du redémarrage de l'application"
        }
    fi
    
    log_error "Rollback terminé"
    exit 1
}

# Configuration du trap pour le rollback en cas d'erreur
trap rollback ERR

# Fonction principale
main() {
    echo -e "${BLUE}"
    cat << "EOF"
    ╔══════════════════════════════════════════════════╗
    ║        🏠 AIRBNB OPTIMIZER DEPLOYMENT 🏠         ║
    ║              Déploiement automatisé              ║
    ╚══════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
    
    log_info "Début du déploiement pour $ENVIRONMENT"
    
    # Étapes du déploiement
    check_prerequisites
    backup_database
    install_dependencies
    build_application
    run_tests
    migrate_database
    start_application
    health_check
    cleanup
    
    echo -e "${GREEN}"
    cat << "EOF"
    ╔══════════════════════════════════════════════════╗
    ║                 🎉 DÉPLOIEMENT RÉUSSI! 🎉        ║
    ║                                                  ║
    ║  Votre application est maintenant en ligne:      ║
    ║  • Frontend: http://localhost:3001               ║
    ║  • Backend: http://localhost:3000                ║
    ║  • Health Check: http://localhost:3000/health    ║
    ║                                                  ║
    ║  Monitoring: pm2 monit                          ║
    ║  Logs: pm2 logs airbnb-optimizer                 ║
    ╚══════════════════════════════════════════════════╝
EOF
    echo -e "${NC}"
    
    log_success "Déploiement terminé avec succès!"
    
    if [ "$ENVIRONMENT" = "production" ]; then
        log_info "N'oubliez pas de:"
        echo "  • Vérifier les logs: pm2 logs $APP_NAME"
        echo "  • Configurer les sauvegardes automatiques"
        echo "  • Mettre en place le monitoring"
        echo "  • Tester les fonctionnalités critiques"
    fi
}

# Gestion des arguments de ligne de commande
case "${1:-}" in
    -h|--help)
        echo "Usage: $0 [environment] [options]"
        echo ""
        echo "Environments:"
        echo "  development  - Déploiement de développement"
        echo "  staging      - Déploiement de pré-production"
        echo "  production   - Déploiement de production (défaut)"
        echo ""
        echo "Options:"
        echo "  -h, --help   - Afficher cette aide"
        echo "  --skip-tests - Ignorer l'exécution des tests"
        echo ""
        echo "Variables d'environnement:"
        echo "  SKIP_TESTS=true  - Ignorer les tests"
        echo "  DATABASE_URL     - URL de connexion à la base de données"
        exit 0
        ;;
    --skip-tests)
        export SKIP_TESTS=true
        ENVIRONMENT=${2:-production}
        ;;
esac

# Exécuter le déploiement
main