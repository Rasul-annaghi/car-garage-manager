# GARAGE

Luxury, editorial-grade car collection manager for automotive enthusiasts. Track every vehicle you own, shortlist, or dream about in one obsidian-dark vault.

## Stack
- **Frontend**: React, Vite, TypeScript, Tailwind CSS, Framer Motion, React Router, Lucide React
- **Backend**: Firebase Authentication (Email/Password + Google) & Cloud Firestore (`users/{uid}/cars/{carId}`)

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure Firebase**
   - The app is preconfigured for the `car-garage-860ec` Firebase project using the `(default)` Firestore database in `src/lib/firebase.ts`.
   - To override with another Firebase project, copy `.env.example` to `.env` and populate the `VITE_FIREBASE_*` variables from your Firebase Web App settings.
   - In the [Firebase Console](https://console.firebase.google.com/) under **Authentication → Sign-in method**:
     - Verify **Google** is enabled.
     - Enable **Email/Password** if you want email/password login and signup enabled in your project.

3. **Hero Media Assets**
   - Place `hero.mp4` (10s silent cinematic shot) and `poster.jpg` in `/public`.
   - If either file is absent, the hero renders an obsidian backdrop with a subtle deep-blue radial glow.

4. **Deploy Security Rules**
   - Rules live in `firestore.rules` and restrict `users/{uid}/cars/{carId}` reads and writes strictly to the signed-in owner while validating required fields and bounds.
   - Lint rules with `npx eslint firestore.rules`.

5. **Run & Test**
   ```bash
   npm run dev
   npx tsx --test src/utils/garage.test.ts firestore.rules.test.ts
   npm run build
   ```
