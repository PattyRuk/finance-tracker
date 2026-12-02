import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AccountsPage } from "./pages/AccountsPage";
import { PlaceholderPage } from "./pages/PlaceholderPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route
            index
            element={
              <PlaceholderPage
                title="Dashboard"
                description="Income, expenses, and recent activity will appear here."
              />
            }
          />

          <Route
            path="transactions"
            element={
              <PlaceholderPage
                title="Transactions"
                description="Record and review balanced journal entries."
              />
            }
          />

          <Route path="accounts" element={<AccountsPage />} />

          <Route
            path="budgets"
            element={
              <PlaceholderPage
                title="Budgets"
                description="Set monthly spending limits by category."
              />
            }
          />

          <Route
            path="bills"
            element={
              <PlaceholderPage
                title="Bills"
                description="Track recurring bills and upcoming due dates."
              />
            }
          />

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
