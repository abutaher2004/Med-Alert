import "./Sidebar.css";

// pages = ei user jei page gulo dekhte pabe (role onujayi App.jsx dey)
export default function Sidebar({ user, page, pages, brand, onNavigate, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <span className="sidebar-logo">⚕</span>
        <div>
          <div className="sidebar-title">{brand}</div>
          <div className="sidebar-sub">Inventory System</div>
        </div>
      </div>

      <div className="sidebar-label">MAIN MENU</div>
      <nav className="sidebar-nav">
        {pages.map((item) => (
          <button
            key={item}
            className={page === item ? "active" : ""}
            onClick={() => onNavigate(item)}
          >
            {item}
          </button>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-user">
          <span className="sidebar-avatar">👤</span>
          <div>
            <div className="sidebar-username">{user.name}</div>
            <div className="sidebar-role">{user.role}</div>
          </div>
        </div>
        <button className="sidebar-logout" onClick={onLogout}>
          ⏻ Logout
        </button>
      </div>
    </aside>
  );
}