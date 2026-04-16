# Calculator + Budget + Business Manager App

This app combines a modular calculator with a local budget manager.

## Features

- Four basic operations: `+`, `-`, `*`, `/`
- Decimal input, clear (`AC`), and delete (`DEL`)
- Keyboard support (`0-9`, `.`, operators, `Enter`, `Backspace`, `Escape`)
- Divide-by-zero protection
- Calculation history (click an item to reuse its result)
- Monthly category budgets
- Expense tracking by date/category
- Monthly summary (budget, spent, remaining)
- Budget data persisted in browser local storage
- Client management for business records
- Income tracking per client/project
- Business monthly summary (revenue, expenses, profit)

## Structure

```text
gse/
  index.html
  styles/
    main.css
  src/
    main.js
    core/
      calculatorEngine.js
      budgetManager.js
      businessManager.js
    ui/
      calculatorController.js
      budgetManagerController.js
      businessManagerController.js
  tests/
    calculatorEngine.test.js
    budgetManager.test.js
    businessManager.test.js
```

## Run

```bash
npm run serve
```

Open: <http://localhost:5173>

Public website pages:

- <http://localhost:5173/website/index.html>
- <http://localhost:5173/website/features.html>
- <http://localhost:5173/website/about.html>
- <http://localhost:5173/website/contact.html>

## Test

```bash
npm test
```

## Product Build Steps

Use this checklist to turn the project into a handy app and website:

1. **MVP stability**
   - Keep core flows simple and fast (calculator, budget, business, import/export).
   - Ensure first-use is clear from the landing page.
2. **UX polish**
   - Confirm dialogs for delete/replace imports.
   - Better mobile spacing and form layout.
3. **Reliability**
   - Add backup/restore JSON.
   - Add startup data integrity checks.
4. **Website**
   - Create a public site with Home, Features, About, Contact.
   - Deploy app on `app.<your-domain>` and website on `www.<your-domain>`.
5. **PWA**
   - Add installable app manifest + offline support.
6. **Launch loop**
   - Release to small user group, collect top issues, iterate weekly.
