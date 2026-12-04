import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AccountsPage } from "./pages/AccountsPage";
import { BillsPage } from "./pages/BillsPage";
import { BudgetsPage } from "./pages/BudgetsPage";
import { DashboardPage } from "./pages/DashboardPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";
import { TransactionsPage } from "./pages/TransactionsPage";
import { Layout } from "./components/Layout";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="accounts" element={<AccountsPage />} />
          <Route path="budgets" element={<BudgetsPage />} />
          <Route path="bills" element={<BillsPage />} />

          <Route
            path="reports"
            element={
              <PlaceholderPage
                title="Reports"
                description="Review category summaries and cash flow."
              />
            }
          />

          <Route
            path="*"
            element={
              <PlaceholderPage
                title="Page not found"
                description="That page does not exist."
              />
            }
          />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
