# Guide de Contribution - Application d'Optimisation Airbnb

Merci de votre intérêt pour contribuer à ce projet ! Ce guide vous aidera à comprendre comment participer au développement de l'application.

## 🌟 Comment Contribuer

### Types de Contributions Appréciées

- 🐛 **Corrections de bugs**
- ✨ **Nouvelles fonctionnalités**
- 📚 **Amélioration de la documentation**
- 🎨 **Améliorations UI/UX**
- ⚡ **Optimisations de performance**
- 🧪 **Tests automatisés**
- 🌍 **Internationalisation**

## 🚀 Pour Commencer

### 1. Fork et Clone

```bash
# Fork le projet sur GitHub, puis clonez votre fork
git clone https://github.com/votre-username/airbnb-optimizer.git
cd airbnb-optimizer

# Ajouter le repo original comme remote
git remote add upstream https://github.com/username-original/airbnb-optimizer.git
```

### 2. Installation de Développement

```bash
# Installation des dépendances
npm run install:all

# Configuration de l'environnement
cp .env.example .env
cp client/.env.example client/.env

# Démarrage en mode développement
npm run dev
```

### 3. Configuration de la Base de Données

```bash
# Créer une base de données locale
createdb airbnb_optimizer_dev

# Exécuter les migrations
psql airbnb_optimizer_dev < server/database/schema.sql

# (Optionnel) Charger des données de test
psql airbnb_optimizer_dev < server/database/seed.sql
```

## 📝 Standards de Code

### Structure des Commits

Nous utilisons [Conventional Commits](https://www.conventionalcommits.org/) :

```
type(scope): description

feat(pricing): add dynamic pricing for weekends
fix(sync): resolve calendar conflict resolution
docs(readme): update installation instructions
style(ui): improve booking form layout
refactor(api): optimize database queries
test(reservation): add unit tests for booking flow
```

**Types de commits :**
- `feat`: nouvelle fonctionnalité
- `fix`: correction de bug
- `docs`: documentation
- `style`: formatage, pas de changement de code
- `refactor`: refactoring sans nouvelle fonctionnalité
- `test`: ajout/modification de tests
- `chore`: tâches de maintenance

### Standards de Codage

#### **JavaScript/React**
```javascript
// ✅ Bon
/**
 * Calcule le prix total d'une réservation avec les frais inclus
 * @param {Object} reservation - Données de réservation
 * @param {number} reservation.nights - Nombre de nuits
 * @param {number} reservation.basePrice - Prix de base par nuit
 * @returns {number} Prix total en euros
 */
const calculateTotalPrice = (reservation) => {
  const { nights, basePrice } = reservation;
  const subtotal = nights * basePrice;
  const fees = subtotal * 0.03; // 3% frais de service
  return Math.round((subtotal + fees) * 100) / 100;
};

// ❌ À éviter
const calc = (r) => r.nights * r.basePrice * 1.03;
```

#### **CSS/Styling**
```css
/* ✅ Utiliser Tailwind CSS quand possible */
<button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition duration-200">
  Réserver
</button>

/* ✅ CSS personnalisé avec nomenclature BEM si nécessaire */
.booking-form__submit-button {
  @apply bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg;
}
```

#### **Backend/Node.js**
```javascript
// ✅ Gestion d'erreurs appropriée
const createReservation = async (req, res) => {
  try {
    const { property_id, guest_email, check_in_date } = req.body;
    
    // Validation des données
    if (!property_id || !guest_email || !check_in_date) {
      return res.status(400).json({
        error: 'Champs obligatoires manquants',
        required: ['property_id', 'guest_email', 'check_in_date']
      });
    }

    // Logique métier
    const reservation = await Reservation.create(req.body);
    
    // Réponse cohérente
    res.status(201).json({
      success: true,
      data: reservation
    });

  } catch (error) {
    console.error('Erreur création réservation:', error);
    res.status(500).json({
      error: 'Erreur interne du serveur',
      ...(process.env.NODE_ENV === 'development' && { details: error.message })
    });
  }
};
```

## 🧪 Tests

### Exécution des Tests

```bash
# Tests backend
npm test

# Tests frontend  
cd client && npm test

# Tests de bout en bout
npm run test:e2e

# Coverage
npm run test:coverage
```

### Écriture de Tests

#### **Tests Unitaires (Jest)**
```javascript
// server/tests/models/Reservation.test.js
describe('Reservation Model', () => {
  test('should create a valid reservation', async () => {
    const reservationData = {
      property_id: 1,
      guest_name: 'Jean Dupont',
      guest_email: 'jean@example.com',
      check_in_date: '2024-06-01',
      check_out_date: '2024-06-07',
      number_of_guests: 4,
      total_price: 840
    };

    const reservation = await Reservation.create(reservationData);
    
    expect(reservation).toBeDefined();
    expect(reservation.id).toBeDefined();
    expect(reservation.guest_email).toBe('jean@example.com');
    expect(reservation.status).toBe('pending');
  });

  test('should reject reservation with invalid dates', async () => {
    const invalidData = {
      property_id: 1,
      check_in_date: '2024-06-07',
      check_out_date: '2024-06-01', // Date de fin avant début
    };

    await expect(Reservation.create(invalidData))
      .rejects
      .toThrow('Date de départ doit être postérieure à la date d\'arrivée');
  });
});
```

#### **Tests d'Intégration (Supertest)**
```javascript
// server/tests/routes/reservations.test.js
describe('POST /api/reservations', () => {
  test('should create reservation with valid data', async () => {
    const response = await request(app)
      .post('/api/reservations')
      .send({
        property_id: 1,
        guest_name: 'Marie Martin',
        guest_email: 'marie@example.com',
        check_in_date: '2024-07-01',
        check_out_date: '2024-07-07',
        number_of_guests: 2
      })
      .expect(201);

    expect(response.body.reservation).toBeDefined();
    expect(response.body.reservation.guest_email).toBe('marie@example.com');
  });
});
```

## 🎨 Conventions UI/UX

### Design System

- **Couleurs principales :** Bleu (#3B82F6), Vert (#10B981), Rouge (#EF4444)
- **Typographie :** Inter (Google Fonts)
- **Espacement :** Multiples de 4px (Tailwind scale)
- **Radius :** 8px pour cards, 6px pour buttons
- **Ombres :** Subtiles, cohérentes avec Tailwind

### Composants

```jsx
// ✅ Composant réutilisable avec props typées
const Button = ({ 
  children, 
  variant = 'primary', 
  size = 'md', 
  disabled = false, 
  onClick,
  className = '',
  ...props 
}) => {
  const baseClasses = 'font-semibold rounded-lg transition duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variants = {
    primary: 'bg-blue-600 hover:bg-blue-700 text-white focus:ring-blue-500',
    secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-900 focus:ring-gray-500',
    danger: 'bg-red-600 hover:bg-red-700 text-white focus:ring-red-500'
  };

  const sizes = {
    sm: 'py-1 px-3 text-sm',
    md: 'py-2 px-4',
    lg: 'py-3 px-6 text-lg'
  };

  return (
    <button
      className={`${baseClasses} ${variants[variant]} ${sizes[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
      disabled={disabled}
      onClick={onClick}
      {...props}
    >
      {children}
    </button>
  );
};
```

## 🔄 Workflow de Développement

### 1. Créer une Branche

```bash
# Toujours partir de main à jour
git checkout main
git pull upstream main

# Créer une branche pour votre fonctionnalité
git checkout -b feat/dynamic-pricing-weekends
```

### 2. Développer et Tester

```bash
# Commits fréquents et atomiques
git add .
git commit -m "feat(pricing): add weekend multiplier logic"

# Tests avant push
npm run test
npm run lint
```

### 3. Pull Request

1. **Poussez votre branche**
```bash
git push origin feat/dynamic-pricing-weekends
```

2. **Créez une PR avec :**
   - Titre descriptif
   - Description détaillée des changements
   - Screenshots si changements UI
   - Liste des tests effectués
   - Lien vers les issues concernées

3. **Template de PR :**
```markdown
## 🎯 Objectif

Brève description de ce que fait cette PR.

## 🔄 Changements

- [ ] Ajout de la fonctionnalité X
- [ ] Correction du bug Y
- [ ] Mise à jour de la documentation Z

## 🧪 Tests

- [ ] Tests unitaires ajoutés/mis à jour
- [ ] Tests d'intégration passent
- [ ] Tests manuels effectués

## 📷 Screenshots

(Si applicable)

## 📝 Notes

Informations importantes pour les reviewers.
```

## 🔍 Code Review

### Pour les Reviewers

- ✅ **Vérifier la logique métier**
- ✅ **Sécurité (validation, authentification)**
- ✅ **Performance (requêtes DB, algorithmes)**
- ✅ **Lisibilité et maintenance**
- ✅ **Tests appropriés**
- ✅ **Documentation mise à jour**

### Pour les Contributeurs

- Répondez aux commentaires de façon constructive
- Effectuez les modifications demandées
- Remerciez pour les reviews utiles

## 🚀 Processus de Release

### Versioning

Nous suivons [Semantic Versioning](https://semver.org/) :

- **MAJOR** (1.0.0) : Changements incompatibles
- **MINOR** (1.1.0) : Nouvelles fonctionnalités compatibles
- **PATCH** (1.1.1) : Corrections de bugs

### Release Process

1. **Préparation**
   - Tous les tests passent
   - Documentation mise à jour
   - CHANGELOG.md mis à jour

2. **Tag et Release**
```bash
npm version minor
git push --tags
```

## 📚 Ressources Utiles

### Documentation Technique

- **React :** [React Docs](https://reactjs.org/docs)
- **Node.js :** [Node.js API](https://nodejs.org/api/)
- **PostgreSQL :** [PostgreSQL Docs](https://www.postgresql.org/docs/)
- **Tailwind CSS :** [Tailwind Docs](https://tailwindcss.com/docs)

### Outils de Développement

- **VS Code Extensions :**
  - ES7+ React/Redux/React-Native snippets
  - Tailwind CSS IntelliSense
  - PostgreSQL formatter
  - GitLens

## 🤝 Communauté

### Code de Conduite

- Respectueux et inclusif
- Constructif dans les critiques
- Patient avec les débutants
- Collaboration plutôt que compétition

### Communication

- **Issues :** Bugs et demandes de fonctionnalités
- **Discussions :** Questions générales et idées
- **Email :** contact@votre-domaine.com pour questions privées

## 🎉 Remerciements

Chaque contribution compte ! Votre nom sera ajouté à la liste des contributeurs.

---

**Merci de contribuer à l'amélioration de l'application ! 🚀**