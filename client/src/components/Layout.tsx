import { NavLink, Outlet } from "react-router-dom";

const navigation = [
  { label: "Dashboard", to: "/" },
  { label: "Transactions", to: "/transactions" },
  { label: "Accounts", to: "/accounts" },
  { label: "Budgets", to: "/budgets" },
  { label: "Bills", to: "/bills" },
  { label: "Reports", to: "/reports" },
];

export function Layout() {
  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 md:flex">
      <aside className="w-full shrink-0 bg-slate-900 px-5 py-6 text-white md:min-h-screen md:w-64">
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">
            Finance Tracker
          </p>
          <h1 className="mt-1 text-xl font-bold">FinTrack</h1>
        </div>

        <nav className="grid gap-1">
          {navigation.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? "bg-white text-slate-900"
                    : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 p-5 md:p-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
