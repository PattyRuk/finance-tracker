# Entity Relationship Diagram

The database has six core entities. A `User` owns accounts, transactions,
budgets, and bills. Transactions are made of journal lines, and budgets and
bills reference ledger accounts.

## Diagram

```mermaid
erDiagram
    User ||--o{ LedgerAccount : owns
    User ||--o{ JournalEntry : records
    User ||--o{ Budget : sets
    User ||--o{ RecurringBill : tracks

    JournalEntry ||--o{ JournalLine : contains
    LedgerAccount ||--o{ JournalLine : "posted to"
    LedgerAccount ||--o{ Budget : "budgeted by"
    LedgerAccount ||--o{ RecurringBill : "expense account"
    LedgerAccount ||--o{ RecurringBill : "payment account"
    LedgerAccount ||--o{ LedgerAccount : "parent of"

    User {
        string id PK
        string email UK
        string passwordHash
        string displayName
        string firstName
        string lastName
        string phone
        string addressLine1
        string addressLine2
        string city
        string province
        string postalCode
        string country
        string avatarUrl
        datetime createdAt
        datetime updatedAt
    }

    LedgerAccount {
        string id PK
        string userId FK
        string name
        string accountType
        string parentId FK
        boolean isActive
        datetime createdAt
    }

    JournalEntry {
        string id PK
        string userId FK
        datetime entryDate
        string description
        string reference
        string status
        datetime createdAt
    }

    JournalLine {
        string id PK
        string journalEntryId FK
        string ledgerAccountId FK
        int debitCents
        int creditCents
        string memo
    }

    Budget {
        string id PK
        string userId FK
        string categoryAccountId FK
        string month
        int limitCents
        datetime createdAt
    }

    RecurringBill {
        string id PK
        string userId FK
        string name
        string expenseAccountId FK
        string paymentAccountId FK
        int amountCents
        string frequency
        datetime nextDueDate
        boolean isActive
    }
```

## Relationships in plain language

- **User → LedgerAccount (one-to-many):** one user has many accounts; each
  account belongs to one user.
- **User → JournalEntry (one-to-many):** one user records many transactions;
  each transaction belongs to one user.
- **JournalEntry → JournalLine (one-to-many):** one transaction contains two or
  more lines; each line belongs to one transaction. Lines cascade-delete with
  the transaction.
- **LedgerAccount → JournalLine (one-to-many):** an account appears in many
  lines; each line references one account.
- **User → Budget (one-to-many):** one user sets many budgets.
- **LedgerAccount → Budget (many-to-one):** each budget applies to one expense
  category account. A user can have one budget per category per month
  (`@@unique([userId, categoryAccountId, month])`).
- **User → RecurringBill (one-to-many):** one user tracks many bills.
- **LedgerAccount → RecurringBill (two many-to-one relations):** each bill has
  one expense account and one payment account.
- **LedgerAccount → LedgerAccount (self-relation):** an account can optionally
  have a parent, forming an account tree.

## Notes

- `accountType` is one of `ASSET`, `LIABILITY`, `EQUITY`, `INCOME`, `EXPENSE`.
- `status` on `JournalEntry` is one of `DRAFT` or `POSTED`.
- `frequency` on `RecurringBill` is one of `WEEKLY`, `MONTHLY`, `QUARTERLY`,
  `YEARLY`.
- All money values are stored as integer cents.
- Enum-like fields are stored as strings and validated by Zod.
