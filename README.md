# Petnexa

Offline-first pet vaccination tracker, emergency collar QR, pet store, AI emotion analyzer and community.
React + TypeScript + Vite + Tailwind. Fully responsive (mobile, tablet, laptop).

## Run
```
npm install
npm run dev
```
Build for production: `npm run build`

## What is inside
- Sign up / log in (first screen). Signup collects name, email, phone, city, password and an optional first pet.
- Owner profile (admin-style page): dashboard, edit account + photo, add/edit/delete pets, change password, delete account.
- Vaccination tracker per pet, Emergency QR per pet (download PNG), Community, Store with cart, AI analyzer preview.

Data is stored in the browser (localStorage), so it works offline. Accounts are demo-only: for real use, move auth and data to a backend.

## Structure
```
src/
  main.tsx, App.tsx, index.css, data.ts, types.ts
  lib/utils.ts              helpers (dates, hashing, formatting)
  hooks/                    useLocalStorage, useOnline, useRoute
  context/                  Auth, Pet (pets + vaccines), Cart, Toast
  components/               Navbar, Footer, Modal, CartDrawer, CollarTag, PetForm, ...
  pages/
    Auth.tsx                login + signup
    Home.tsx  Vaccination.tsx  EmergencyQR.tsx  Community.tsx  Store.tsx  AIAnalyzer.tsx
    Profile.tsx             owner profile shell
    profile/                ProfileOverview, AccountForm, PetsManager, SecurityForm
```
