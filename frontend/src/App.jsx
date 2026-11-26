import { useState, useEffect, useCallback } from "react";
import Login from "./components/Login/Login.jsx";
import Sidebar from "./components/Sidebar/Sidebar.jsx";
import Dashboard from "./components/Dashboard/Dashboard.jsx";
import Inventory from "./components/Inventory/Inventory.jsx";
import Billing from "./components/Billing/Billing.jsx";
import Reports from "./components/Reports/Reports.jsx";
import Settings from "./components/Settings/Settings.jsx";
import { DEFAULT_RULES, PAGES } from "./data/shop.js";
import { DEFAULT_SECURITY } from "./data/auth.js";

// ---- NEW: everything now comes from / goes to the Express + PostgreSQL backend ----
import { setUnauthorizedHandler, clearToken } from "./api/client.js";
import { logout } from "./api/authApi.js";
import { getSecurity, getShopRules } from "./api/settingsApi.js";
import { logAudit } from "./api/securityApi.js";
import { fetchMedicines, addMedicine, updateMedicine, deleteMedicine, restoreMedicine } from "./api/medicineApi.js";
import { fetchSales, createBill } from "./api/salesApi.js";

export default function App() {
  const [user, setUser] = useState(null); // after login: { name, username, role, ... }
  const [page, setPage] = useState("Dashboard");
  const [notice, setNotice] = useState(""); // message shown on the Login page (e.g. session ended)
  const [secVersion, setSecVersion] = useState(0); // bumps when Settings changes the session timeout

  // Shared data for all pages. It starts EMPTY and is filled from the database
  // right after login (see loadData below).
  const [medicines, setMedicines] = useState([]);
  const [sales, setSales] = useState([]);
  const [deleted, setDeleted] = useState([]); // IDs of deleted medicines, for "Undo Delete"
  const [rules, setRules] = useState(DEFAULT_RULES); // pharmacy name, GST, low stock (settings table)
  const [sessionTimeout, setSessionTimeout] = useState(DEFAULT_SECURITY.sessionTimeout);
  const [dataError, setDataError] = useState(""); // shown when the backend cannot be reached

  // ---------- load everything from the backend ----------
  const loadData = useCallback(async () => {
    try {
      const [meds, bills, shop] = await Promise.all([fetchMedicines(), fetchSales(), getShopRules()]);
      setMedicines(meds);
      setSales(bills);
      setRules({ ...DEFAULT_RULES, ...shop });
      setDataError("");
    } catch (err) {
      if (err.status !== 401) setDataError(err.message); // 401 is handled by the handler below
    }
  }, []);

  // Whenever the API says "your token is no longer valid" -> back to the Login page
  useEffect(() => {
    setUnauthorizedHandler(() => {
      setUser(null);
      setPage("Dashboard");
      setMedicines([]);
      setSales([]);
      setNotice("Your session has ended. Please log in again.");
    });
  }, []);

  // Session Timeout: auto logout when nobody touches the app.
  // The timeout (minutes) is read from the database after login, and again
  // whenever Settings changes it (secVersion).
  useEffect(() => {
    if (!user) return;
    getSecurity()
      .then((s) => setSessionTimeout(s.sessionTimeout))
      .catch(() => {});
  }, [user, secVersion]);

  useEffect(() => {
    if (!user || !sessionTimeout) return;
    const minutes = sessionTimeout;

    let timer;
    const expire = () => {
      logAudit(user.username, "Session expired", `${minutes} minute inactive`); // must run BEFORE the token is cleared
      clearToken();
      setUser(null);
      setPage("Dashboard");
      setNotice(`Logged out automatically after ${minutes} minute(s) of inactivity.`);
    };
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(expire, minutes * 60000);
    };

    const events = ["mousemove", "mousedown", "keydown", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    reset();

    return () => {
      clearTimeout(timer);
      events.forEach((e) => window.removeEventListener(e, reset));
    };
  }, [user, sessionTimeout]);

  // NOTE: the old "is this account still active?" check on every page change is
  // gone. The server now does it on EVERY request (middleware/auth.js) and
  // answers 401, which the handler above turns into a logout.

  const canDelete = true;

  const pages = PAGES;
  const current = pages.includes(page) ? page : pages[0];

  // ---------- Inventory actions ----------
  // Each one calls the API first and updates the screen only when the database
  // accepted the change. If the server refuses (duplicate ID, bad dates ...) the
  // error is thrown, and Inventory shows the message. Audit lines are written
  // by the server itself, so there is no logAudit() here any more.

  const addMed = async (m) => {
    const saved = await addMedicine(m);
    setMedicines((prev) => [saved, ...prev]);
  };

  const updateMed = async (id, updated) => {
    const saved = await updateMedicine(id, updated);
    setMedicines((prev) => prev.map((m) => (m.id === id ? saved : m)));
  };

  const deleteMed = async (id) => {
    if (!canDelete) return;
    await deleteMedicine(id); // soft delete in the database
    setDeleted((d) => [...d, id]);
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  };

  const undoDelete = async () => {
    if (!canDelete || deleted.length === 0) return;
    const lastId = deleted[deleted.length - 1];
    const back = await restoreMedicine(lastId);
    setDeleted((d) => d.slice(0, -1));
    setMedicines((prev) => [back, ...prev]);
  };

  // ---------- Billing action ----------
  // The server saves the bill and the database TRIGGERS subtract the stock.
  // So we do NOT subtract stock here (that would count it twice); we just
  // reload the medicines to show the new quantities.
  const addSale = async (payload) => {
    const bill = await createBill(payload);
    setSales((prev) => [...prev, bill]);
    fetchMedicines()
      .then(setMedicines)
      .catch(() => {});
    return bill; // Billing uses it to print the invoice
  };

  const handleLogin = (u) => {
    // Login + its audit line were already recorded by the server
    setNotice("");
    setPage("Dashboard");
    setUser(u);
    loadData(); // fill the pages with data from PostgreSQL
  };

  const handleLogout = async () => {
    await logout(); // audit line + forget the token
    setUser(null);
    setPage("Dashboard");
    setMedicines([]);
    setSales([]);
    setDeleted([]);
  };

  // Not logged in -> only the Login page
  if (!user) {
    return <Login onLogin={handleLogin} notice={notice} />;
  }

  return (
    <div className="app-layout">
      <Sidebar
        user={user}
        page={current}
        pages={pages}
        brand={rules.pharmacyName}
        onNavigate={setPage}
        onLogout={handleLogout}
      />
      <main className="app-main">
        {dataError && (
          <div
            role="alert"
            style={{ background: "#fdecea", color: "#b71c1c", padding: "10px 14px", borderRadius: 8, marginBottom: 12 }}
          >
            ⚠ {dataError}{" "}
            <button onClick={loadData} style={{ marginLeft: 8, cursor: "pointer" }}>
              Retry
            </button>
          </div>
        )}

        {current === "Dashboard" && <Dashboard user={user} medicines={medicines} sales={sales} rules={rules} />}

        {current === "Inventory" && (
          <Inventory
            medicines={medicines}
            rules={rules}
            canDelete={canDelete}
            onAdd={addMed}
            onUpdate={updateMed}
            onDelete={deleteMed}
            onUndo={undoDelete}
            canUndo={deleted.length > 0}
          />
        )}

        {current === "Billing" && <Billing medicines={medicines} sales={sales} rules={rules} onGenerate={addSale} />}

        {current === "Reports" && <Reports medicines={medicines} sales={sales} rules={rules} />}

        {current === "Settings" && (
          <Settings user={user} onUserUpdate={setUser} onSecurityChange={() => setSecVersion((v) => v + 1)} />
        )}
      </main>
    </div>
  );
}
