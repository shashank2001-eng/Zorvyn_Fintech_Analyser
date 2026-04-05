# Zorvyn Finance Dashboard

A ultra-modern, highly responsive, and fully interactive frontend finance dashboard built strictly using **Vanilla HTML, CSS, and JavaScript**. The project demonstrates advanced DOM routing, state management, complex CSS variables, and seamless real-time data integration natively without the reliance on heavyweight tools or frameworks.

## Setup Instructions

Because this application leverages a purely static architecture to maximize flexibility, there are **no package managers**, **no CLI tools**, and **zero build steps** required.

1. Unzip or download the repository to your local machine.
2. Locate the core files:
   - `index.html` (Application structure)
   - `styles.css` (Premium Theming & Layouts)
   - `app.js` (Core controllers & logic)
   - `data.js` (State Manager & Live Feed Simulation)
3. Open `index.html` strictly in any modern web browser to run the application instantly.
   *(Note: You can simply double-click the file, or use a tool like VSCode Live Server).*

## Overview of Approach

My primary approach focused on balancing a high-end, premium aesthetic—utilizing complex concepts like **glassmorphism** and dynamic **CSS variable-driven Dark Mode**—with raw execution speed.

To prove deep competency with core frontend capabilities, I built a lightweight Reactive framework in vanilla JS. Specifically, I created a `Store` class (similar to Zustand/Redux) in `data.js`. The UI securely subscribes to this `Store` to watch state changes (like adding a new transaction or receiving pinged API data). Whenever the Store mutates, it notifies the components to diff and re-render only the necessary segments, resulting in an exceptionally smooth single-page feeling framework.

## Explanation of Features

### 1. The Premium Dashboard (Live Data)
- **Live Trading Integration:** The dashboard is directly wired into the public **Binance Trades WebSocket/API**. Every few seconds, it pulls an actual financial transaction, assigns it to one of 5 distinct organizational expense categories (like `Cloud Hosting`, `Hardware`), and pushes it to the store.
- **Dynamic Charting:** Utilizing `Chart.js` securely via CDN, the "Balance Trend" line chart and the "Categorical Expense" doughnut chart calculate entirely on the fly and morph visually as real-time transactions arrive.
- **AI Insights:** The dashboard leverages live mathematical calculations to automatically identify and flag your highest area of expenditure immediately.

### 2. Transactions Interface
- **Real-Time Filtering:** You can perform live regex-based searches by description or category. Selecting "Income" or "Expense" instantly snaps the table down to matching criteria.
- **Micro-Animations:** Every row is mapped with hover-physics and transition opacity to make the transaction log feel like a living ledger.

### 3. State Management & Role-Based UI
- **Local Storage Syncing:** The `Store` automatically captures every transaction, view-preference, and theme state and writes them natively to `localStorage`, protecting your dashboard context across browser refreshes.
- **Viewer vs Admin Modes:** Built-in pseudo RBAC. Changing the slider from "Viewer" to "Admin" globally dispatches an event that seamlessly unhides restricted DOM areas, such as the `Add Transaction` modal system and inline `Delete` functionality on the ledger.
