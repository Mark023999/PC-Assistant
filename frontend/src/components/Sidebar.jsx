import { NavLink } from "react-router-dom";
import { Terminal, BookOpen, Users, Archive, Radio, Zap } from "lucide-react";

const items = [
  { to: "/",         icon: Terminal, label: "Chat",     testId: "nav-chat" },
  { to: "/library",  icon: BookOpen, label: "Library",  testId: "nav-library" },
  { to: "/contacts", icon: Users,    label: "Contacts", testId: "nav-contacts" },
  { to: "/vault",    icon: Archive,  label: "Vault",    testId: "nav-vault" },
  { to: "/bridge",   icon: Radio,    label: "Bridge",   testId: "nav-bridge" },
];

export default function Sidebar() {
  return (
    <nav className="left-rail" data-testid="left-rail">
      <div style={{ padding: "6px 0 16px 0", color: "var(--primary)" }} className="glow">
        <Zap size={22} strokeWidth={1.6} />
      </div>
      {items.map(it => (
        <NavLink
          key={it.to}
          to={it.to}
          end
          data-testid={it.testId}
          title={it.label}
          className={({ isActive }) => `rail-btn ${isActive ? "active" : ""}`}
        >
          <it.icon size={20} strokeWidth={1.6} />
        </NavLink>
      ))}
    </nav>
  );
}
