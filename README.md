# 📦 InventoryOS — Smart SaaS Inventory Management

InventoryOS is a modern, event-driven, multi-tenant inventory management system designed for scale. It allows multiple brands to seamlessly manage their products, track live stock updates, and confidently handle high-concurrency purchase scenarios without race conditions.

---

## 🏗️ Architecture & Core Concepts

### 1. Multi-Tenant Architecture
Instead of building for a single store, the underlying database models are strictly partitioned by `brandId`. When a user registers an account, the system dynamically provisions a workspace for their brand. All incoming REST, webhook, and Socket queries interact strictly within this filtered namespace.

### 2. High-Concurrency Event Handling (Atomic Drops)
Handling large volumes of simultaneous purchase requests requires protecting inventory consistency.
- **Problem**: 2 global users trying to reserve the last 1 pair of shoes identically over the network.
- **Solution**: Implemented native MongoDB `$expr` checks nested inside atomic update calls (`findOneAndUpdate`) to guarantee stock levels natively deflect against zero or sub-zero states.

### 3. Event-Driven Side-Effects (BullMQ & Redis)
Actions like triggering real-time UI stock updates, sending low-stock notification emails to team members, or broadcasting to configured third-party webhooks are completely decoupled into `inventory-events` queues via **BullMQ + Redis**, ensuring the primary API stays lightweight, highly available, and instantly responsive.

---

## 🛠️ The Tech Stack

### Client Framework
* **React 18** via Vite (Optimized HMR Build)
* **Axios** (Robust, intercepted networking config wrapper)
* **Socket.io Client** (Durable 2-way WebSockets)
* **CSS 3 / Premium Dark Variables** (Fully tailorable custom design system without the bulk of UI kits)

### Server Framework
* **Node.js + Express** (High-performance API handling)
* **Express Validator** (Strict security layer checking incoming HTTP request schemas)
* **Socket.io** (Room-partitioned real-time WebSocket communication)

### Persistence & Queues
* **MongoDB & Mongoose ODM** (High-throughput NoSQL document storage)
* **Redis** (Handles caching strategies and event queue state)
* **BullMQ** (Professional-grade Node.js distributed jobs engine)

### External Tools
* **Nodemailer** (Constructing and dispatching intelligent SMTP updates)
* **HMAC / Crypto** (Generating hashed signatures to cryptographically secure the webhook payloads mapping out of the system)

---

## 🚀 Setup & Installation

### Requirements
You will need instances of both `MongoDB` and `Redis` running on your local machine to fully utilize the system.

### 1. Install Dependencies
Install modules for both frontend and backend configurations:
```bash
# Install Server Dependencies
cd server
npm install

# Install Client Dependencies
cd ../client
npm install
```

### 2. Environment Variables
Navigate into `/server/.env` and configure your credentials. Defaults have been set for immediate local bootstrapping (assuming MongoDB runs on 27017 and Redis on 6379).

### 3. Boot The Network
**Initialize the Server:**
```bash
cd server
npm run dev
```

**Initialize The Client Display:**
```bash
cd client
npm run dev
```

Visit the designated Vite endpoint locally (typically `http://localhost:5173`) to launch into the dashboard.

---

## 💻 Webhook Configuration (For Integrations)
Users are capable of configuring URLs to listen to real-time events. Webhook payloads are automatically signed with `X-InventoryOS-Signature` using `SHA-256`. 
Supported Events:
- `stock.updated`
- `stock.low`
- `stock.out`
- `purchase.completed`
