# Wireframes

Low-fidelity wireframes for each screen. The layout is responsive: desktop uses
a collapsible left sidebar, while mobile uses a compact top bar with a menu
button. The interface also supports light and dark themes.

## Login and register

    +------------------------------------------------------+
    |                    Finance Tracker                   |
    |                       FinTrack                       |
    |                                                      |
    |   +----------------------------------------------+   |
    |   | Log in / Create account                      |   |
    |   |                                              |   |
    |   | Email      ______________________________    |   |
    |   | Password   ______________________________    |   |
    |   | Confirm    ______________________________    |   |
    |   |                                              |   |
    |   |            [    Log in / Create    ]         |   |
    |   |                                              |   |
    |   | No account yet?  Create one                  |   |
    |   +----------------------------------------------+   |
    +------------------------------------------------------+

## Dashboard

    +------------------+-----------------------------------------------------+
    | FinTrack         | Dashboard                                           |
    |                  |                                                     |
    | [Dashboard]      | From [2026-12-01]  To [2026-12-31]  [Apply]         |
    | [Transactions]   |                                                     |
    | [Accounts]       | +-----------+ +-----------+ +-----------+           |
    | [Budgets]        | | Income    | | Expenses  | | Net       |           |
    | [Bills]          | | $1,000.00 | | $450.00   | | $550.00   |           |
    | [Reports]        | +-----------+ +-----------+ +-----------+           |
    | [Profile]        |                                                     |
    |                  | +-------------------------+ +-------------------+   |
    |                  | | Spending by category    | | Upcoming bills    |   |
    |                  | |      (pie chart)        | | Rent   $1,200.00  |   |
    |                  | |                         | | Internet  $80.00  |   |
    |                  | +-------------------------+ +-------------------+   |
    |                  |                                                     |
    |                  | Recent transactions                                 |
    |                  | --------------------------------------------------- |
    |                  | Date        Description          Amount             |
    |                  | 2026-12-02  Groceries            -$45.00             |
    |                  | 2026-12-01  Salary              +$100.00             |
    | user@example.com |                                                     |
    | [Log out]        |                                                     |
    +------------------+-----------------------------------------------------+

## Transactions

    +------------------+-----------------------------------------------------+
    | FinTrack         | Transactions                                        |
    |                  |                                                     |
    | [Dashboard]      | +-------------------------------------------------+ |
    | [Transactions]   | | New transaction                                 | |
    | [Accounts]       | | Date [2026-12-01]  Description [_____________]  | |
    | [Budgets]        | | Reference [_____________]  Status [POSTED v]    | |
    | [Bills]          | |                                                 | |
    | [Reports]        | | Lines                                           | |
    | [Profile]        | | Account [Groceries v] Debit [45.00] Credit [0]  | |
    |                  | | Account [Chequing  v] Debit [0.00]  Credit [45] | |
    |                  | | [+ Add line]                [Save transaction]  | |
    |                  | +-------------------------------------------------+ |
    |                  |                                                     |
    | user@example.com | History                                             |
    | [Log out]        | --------------------------------------------------- |
    |                  | Date        Description   Status   Actions          |
    |                  | 2026-12-01  Groceries     POSTED   [Edit] [Delete]  |
    +------------------+-----------------------------------------------------+

## Accounts

    +------------------+-----------------------------------------------------+
    | FinTrack         | Accounts                                            |
    |                  |                                                     |
    | [Dashboard]      | +-------------------------------------------------+ |
    | [Transactions]   | | Add an account                                  | |
    | [Accounts]       | | Name [________________]  Type [ASSET v]  [Add]  | |
    | [Budgets]        | +-------------------------------------------------+ |
    | [Bills]          |                                                     |
    | [Reports]        | Active accounts                                     |
    | [Profile]        | --------------------------------------------------- |
    |                  | Name              Type              Action          |
    |                  | Chequing          Asset             [Archive]       |
    |                  | Groceries         Expense           [Archive]       |
    | user@example.com |                                                     |
    | [Log out]        |                                                     |
    +------------------+-----------------------------------------------------+

## Budgets

    +------------------+-----------------------------------------------------+
    | FinTrack         | Budgets                                             |
    |                  |                                                     |
    | [Dashboard]      | Month [2026-12]                                     |
    | [Transactions]   |                                                     |
    | [Accounts]       | +-------------------------------------------------+ |
    | [Budgets]        | | Category [Groceries v]  Limit [$500]  [Add]     | |
    | [Bills]          | +-------------------------------------------------+ |
    | [Reports]        |                                                     |
    | [Profile]        | Groceries    $125.00 / $500.00   [######------]     |
    |                  | Internet      $80.00 / $100.00   [########----]     |
    |                  | Rent       $1,200.00 / $1,200.00 [##############]   |
    | user@example.com |                                     [Edit] [Delete] |
    | [Log out]        |                                                     |
    +------------------+-----------------------------------------------------+

## Bills

    +------------------+-----------------------------------------------------+
    | FinTrack         | Recurring bills                                     |
    |                  |                                                     |
    | [Dashboard]      | +-------------------------------------------------+ |
    | [Transactions]   | | Name [________]  Expense [v]  Payment [v]       | |
    | [Accounts]       | | Amount [$____]  Frequency [MONTHLY v]           | |
    | [Budgets]        | | Next due [2026-12-25]  Active [x]  [Save]       | |
    | [Bills]          | +-------------------------------------------------+ |
    | [Reports]        |                                                     |
    | [Profile]        | Show: [All] [Active]                                |
    |                  | --------------------------------------------------- |
    |                  | Name       Amount     Frequency  Due       Actions  |
    |                  | Rent       $1,200.00  Monthly    Dec 25    [Edit]   |
    |                  | Internet     $80.00   Monthly    Dec 18    [Edit]   |
    | user@example.com |                                                     |
    | [Log out]        |                                                     |
    +------------------+-----------------------------------------------------+

## Reports

    +------------------+-----------------------------------------------------+
    | FinTrack         | Reports                                             |
    |                  |                                                     |
    | [Dashboard]      | Month [2026-12]                                     |
    | [Transactions]   | +-------------------------+ +-------------------+   |
    | [Accounts]       | | Spending by category    | | Cash flow         |   |
    | [Budgets]        | |      (bar/pie chart)    | |   (line chart)    |   |
    | [Bills]          | +-------------------------+ +-------------------+   |
    | [Reports]        |                                                     |
    | [Profile]        | From [2026-12-01]  To [2026-12-31]  [Download CSV]  |
    |                  |                                                     |
    |                  | Category totals                                     |
    |                  | --------------------------------------------------- |
    |                  | Groceries     $45.00                                |
    | user@example.com | Internet      $80.00                                |
    | [Log out]        |                                                     |
    +------------------+-----------------------------------------------------+

## Profile

    +------------------+-----------------------------------------------------+
    | FinTrack         | Profile settings                                    |
    |                  |                                                     |
    | [Dashboard]      | +------------------+  +---------------------------+  |
    | [Transactions]   | | Profile picture  |  | Personal details          |  |
    | [Accounts]       | |                  |  | Display name [__________] |  |
    | [Budgets]        | |    (avatar)      |  | Email        [read-only]  |  |
    | [Bills]          | |                  |  | First name   [__________] |  |
    | [Reports]        | |  Pat             |  | Last name    [__________] |  |
    | [Profile]        | |  pat@example.com |  | Phone        [__________] |  |
    |                  | |                  |  |                           |  |
    |                  | | Avatar URL       |  | Address                   |  |
    |                  | | [______________] |  | Address 1    [__________] |  |
    |                  | +------------------+  | Address 2    [__________] |  |
    |                  |                       | City / Prov / Postal / C  |  |
    |                  |                       | [____] [____] [____] [__] |  |
    |                  |                       |                           |  |
    | user@example.com |                       |            [Save profile] |  |
    | [Log out]        |                       +---------------------------+  |
    +------------------+-----------------------------------------------------+
