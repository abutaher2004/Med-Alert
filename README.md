<div align="center">

# 💊 MedAlert — Smart Pharmacy

### Inventory, expiry alerts and billing for pharmacies — never sell an expired medicine again.

![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)

</div>

---

## 🔑 Try it now (demo login)

| | |
|---|---|
| 🌐 **Live demo** | `https://YOUR-APP.onrender.com` ← *replace with your link* |
| 📧 **Email** | `abu91011taher@gmail.com` |
| 🔒 **Password** | `abutaher123` |

> ⏳ The live demo runs on free hosting. If it has been idle, the **first load can take up to a minute** while the server wakes up.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="50%" align="center">
      <img src="https://res.cloudinary.com/dcuq2c2d/image/upload/f_auto/q_auto/screencapture-localhost-5173-2026-11-26-17_55_02.png" alt="MedAlert login page" width="100%">
      <br><sub><b>🔐 Secure login</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="https://res.cloudinary.com/dcuq2c2d/image/upload/f_auto/q_auto/screencapture-localhost-5173-2026-11-26-17_55_37.png" alt="MedAlert dashboard" width="100%">
      <br><sub><b>📊 Dashboard</b></sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="https://res.cloudinary.com/dcuq2c2d/image/upload/f_auto/q_auto/screencapture-localhost-5173-2026-11-26-17_56_53.png" alt="MedAlert inventory page" width="100%">
      <br><sub><b>📦 Inventory</b></sub>
    </td>
    <td width="50%" align="center">
      <img src="https://res.cloudinary.com/dcuq2c2d/image/upload/f_auto/q_auto/screencapture-localhost-5173-2026-11-26-17_57_15.png" alt="MedAlert billing page" width="100%">
      <br><sub><b>🧾 Billing</b></sub>
    </td>
  </tr>
  <tr>
    <td colspan="2" align="center">
      <img src="https://res.cloudinary.com/dcuq2c2d/image/upload/f_auto/q_auto/screencapture-localhost-5173-2026-11-26-17_57_41.png" alt="MedAlert settings page" width="100%">
      <br><sub><b>⚙️ Settings</b></sub>
    </td>
  </tr>
</table>

---

## 🩺 The problem

Small pharmacies often track stock on paper or in spreadsheets. Medicines expire unnoticed, shelves run out without warning, and bills are written by hand. An expired or missing medicine is not just a loss of money — it is a risk to patients.

## ✨ What MedAlert does

| Feature | Description |
|---|---|
| 🚨 **Stock alerts** | Warns when a medicine is *nearing its reorder level*, *low*, or *out of stock*, and shows which supplier to order from. |
| ⏰ **Expiry alerts** | Lists medicines that are *already expired* or *expiring soon*. The warning window (days) is configurable in Settings. |
| 🧾 **Smart billing** | Pick medicines, set quantities, and generate a bill with automatic GST and a unique bill number like `PH-20261126-0001`. |
| 🛡️ **Safe selling** | The database itself **blocks** selling an expired medicine or selling more than the stock available. |
| 📦 **Inventory management** | Add, edit and delete medicines. Delete is a *soft delete*, so old bills stay correct and **Undo** works. |
| 📊 **Dashboard & reports** | Quick overview of stock, alerts and sales. |
| 🔐 **Secure login** | Passwords are hashed with bcrypt, sessions use JWT, and an account is **temporarily locked** after too many wrong attempts. |
| 🕵️ **Audit log & login history** | Every important action and every login attempt (success or fail, with device) is recorded. |
| ⚙️ **Settings** | Shop name, GST rate, expiry window, password rules, session timeout and lock rules. |

## 🧰 Tech stack

| Layer | Technology |
|---|---|
| **Frontend** | React, Vite |
| **Backend** | Node.js, Express, JWT, bcrypt |
| **Database** | PostgreSQL (tables, constraints, triggers, views, transactions) |

---

## 🏗️ How it works

```mermaid
flowchart LR
    A["React + Vite<br/>(frontend)"] -- "REST API /api + JWT" --> B["Node.js + Express<br/>(backend)"]
    B -- "pg driver" --> C[("PostgreSQL<br/>tables, triggers, views")]
```

The backend is split into layers so each file has one job: **routes** (URLs) → **controllers** (validation) → **models** (all SQL) → **PostgreSQL**.

### 🗄️ Database design

```mermaid
erDiagram
    CATEGORIES ||--o{ MEDICINES : "groups"
    SUPPLIERS  ||--o{ MEDICINES : "supplies"
    USERS      ||--o{ BILLS     : "creates"
    BILLS      ||--|{ SALES     : "contains"
    MEDICINES  ||--o{ SALES     : "sold in"
```

9 tables: `suppliers`, `categories`, `medicines`, `users`, `bills`, `sales`, `login_history`, `audit_log`, `settings`.

**Database concepts used**

- **Normalization** — category and supplier names live in their own tables instead of being repeated on every medicine.
- **Constraints** — `PRIMARY KEY`, `FOREIGN KEY`, `UNIQUE`, `NOT NULL` and `CHECK` (for example: stock can never be negative, expiry date must be after manufacturing date).
- **Triggers (PL/pgSQL)**
  - `before_sale_insert` — rejects expired medicine or not-enough-stock, and copies the current price onto the sale.
  - `after_sale_insert` — automatically deducts the sold quantity from stock.
- **Views** — `stock_alerts`, `expiry_alerts`, `sales_report`, `sales_summary`, `never_sold`.
- **Transactions** — creating a bill touches 3 tables, so it is all-or-nothing: if any item fails, nothing is saved.
- **Joins & subqueries** — used in views and in `database/05_demo_queries.sql`.

---

## 🚀 Run it on your computer

**You need:** [Node.js](https://nodejs.org) 18+ and [PostgreSQL](https://www.postgresql.org/download/) 12+

### 1️⃣ Database

```bash
createdb -U postgres medalert
psql -U postgres -d medalert -f database/medalert_all.sql
```

*(Or in pgAdmin: create a database named `medalert`, open the Query Tool on it, and run `database/medalert_all.sql`.)*

### 2️⃣ Backend

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
# open .env and set DB_PASSWORD to your PostgreSQL password
npm install
npm start
```

You should see `[db] connected to "medalert"` and `[api] listening on http://localhost:5000/api`.

### 3️⃣ Frontend (new terminal)

```bash
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** and log in with the demo account above.

---

## 📁 Project structure

```
Med Alert/
├── database/        PostgreSQL files
│   ├── 01_schema.sql         tables, keys, constraints, indexes
│   ├── 02_triggers.sql       sale validation + automatic stock deduction
│   ├── 03_views.sql          alert and report views
│   ├── 04_seed.sql           demo medicines, suppliers, admin, sample bills
│   ├── 05_demo_queries.sql   JOIN / subquery examples
│   └── medalert_all.sql      all of the above in one file
├── backend/         Node.js + Express REST API
│   └── src/         config · routes · controllers · models · middleware · utils
└── frontend/        React + Vite app
    └── src/         components · api · data
```

## 🔌 API overview

| Endpoint | Purpose |
|---|---|
| `POST /api/auth/login` · `/logout` · `GET /api/auth/me` | Login (bcrypt + JWT, lockout) |
| `GET/POST /api/medicines` · `PUT/DELETE /api/medicines/:code` | Inventory (soft delete + restore) |
| `GET/POST /api/sales` | Billing (runs in a transaction, triggers check stock) |
| `GET /api/alerts` | Stock and expiry alerts from the database views |
| `PUT /api/account/profile` · `/password` | Account settings |
| `GET/PUT /api/settings/security` · `GET /api/settings/shop` | Shop and security settings |
| `GET/DELETE /api/security/login-history` · `/audit` | Login history and audit log |

---

## ⚠️ Known limits (it is a hackathon build)

- **Forgot password** only asks for the email — there is no email sending yet.
- The login token is kept in memory, so refreshing the page logs you out.
- Only the **ADMIN** role is available in the UI.
- The demo account is public. Do not store real patient or shop data in the live demo.

## 🔭 What we would build next

- Email / SMS reminders for expiring stock
- Staff accounts with limited permissions
- Barcode scanning for faster billing
- Automatic purchase orders to suppliers

---

<div align="center">

Made with ❤️ for the hackathon by [**abutaher2004**](https://github.com/abutaher2004)

</div>