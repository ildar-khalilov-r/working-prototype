# Task #2. Working Prototype Development

**Time limit:** 35 minutes

Build a small management analytics web interface based on the provided test data.

## Test Data

### Inventory Receipts

| Date | Product | Quantity | Purchase Price |
| :--- | :--- | :---: | :---: |
| 01.12 | Product A | 1 | 800 ₽ |
| 03.12 | Product A | 3 | 1,000 ₽ |
| 04.12 | Product B | 5 | 600 ₽ |

### Sales

| Date | Marketplace | Product | Quantity | Unit Price |
| :--- | :--- | :--- | :---: | :---: |
| 05.12 | Ozon | Product A | 2 | 1,500 ₽ |
| 06.12 | WB | Product A | 1 | 1,500 ₽ |
| 07.12 | Ozon | Product B | 2 | 1,200 ₽ |

### Expenses

| Marketplace | Product | Commission | Logistics | Advertising |
| :--- | :--- | :---: | :---: | :---: |
| Ozon | Product A | 300 ₽ | 100 ₽ | 150 ₽ |
| WB | Product A | 150 ₽ | 50 ₽ | 100 ₽ |
| Ozon | Product B | 240 ₽ | 120 ₽ | 80 ₽ |

> **Note:** For simplicity, the expenses correspond to the sales listed above. Additional taxes and general overhead expenses are not taken into account.

## Functional Requirements

Implement a working prototype that allows the user to:

* View inventory receipts and sales.
* Calculate cost of goods sold (COGS) using FIFO.
* View remaining inventory balances and their value.
* Calculate revenue, expenses, profit, and profit margin.
* View metrics broken down by product and marketplace.
* Filter data by date range.
* View calculation breakdowns.
* Add a new receipt or sale with automatic recalculation of metrics.

## Interface Requirements

Independently propose an interface structure that would be convenient for a company executive to use.

Imagine that the business owner opens the system in the morning and wants to understand within a few minutes:

* How much the company earned.
* Which products are generating profit.
* Where the highest expenses are.
* How much money is tied up in remaining inventory.
* Which transactions make up a specific financial metric.

The visual design, navigation, layout of blocks, and visualization methods are left to the candidate's discretion.

## Technical Conditions

Within the scope of this test assignment, the following are permitted:

* A local database
* SQLite
* Mock JSON data
* Mocked marketplace API responses
* Simplified local setup/launch

Connecting to real marketplace seller accounts is not required.

You must include at least one SQL query used to generate reporting, along with 2–3 automated tests covering the core business logic.

## Expected Deliverable

A working prototype that can be opened, explored, and verified with modified data.