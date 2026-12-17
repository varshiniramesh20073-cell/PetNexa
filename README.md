# Petnexa – Website Overview

Offline-first pet vaccination tracker, emergency collar QR, pet store, AI emotion analyzer & community.
This repo is the front-end overview (React + TypeScript + Vite + Tailwind). All tabs are working UI previews with sample data.

## Run
```
npm install
npm run dev
```

## Structure
```
src/
  main.tsx          entry
  App.tsx           header + tab navigation
  index.css         tailwind
  data.ts           sample data
  tabs/
    Overview.tsx    home / feature overview
    Vaccination.tsx offline vaccine tracker preview
    EmergencyQR.tsx collar QR generator preview
    Community.tsx   social feed + newborn alerts preview
    Store.tsx       pet store preview with cart
    AIAnalyzer.tsx  video upload + emotion result preview
    TechStack.tsx   tech stack table
```
