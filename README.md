# Ascend

A full-stack personal finance dashboard for tracking accounts, transactions, investments, budgets, savings goals, and financial trends in one place.

**Live Demo:** https://ascend-six-blond.vercel.app

## Overview

Ascend is a personal finance application designed to bring day-to-day financial activity into a single dashboard.

The application combines account balances, transaction tracking, investment holdings, budgeting, savings goals, net worth history, and financial analytics with a customizable interface.

I built Ascend as a full-stack project using Next.js, TypeScript, Supabase, and Vercel.

## Features

### Dashboard

- Net worth overview
- Account summaries
- Recent transactions
- Financial health metrics
- Net worth history
- Income and spending summaries

### Accounts

- Create, edit, and delete financial accounts
- Track balances across multiple account types
- Separate assets and liabilities

### Transactions

- Record income, expenses, and transfers
- Categorize transactions
- Track transaction history
- Calculate cash flow
- Prevent transfers from being counted as spending

### Investments

- Organize holdings by investment account
- Track stocks, ETFs, and manually valued assets
- Track shares and average purchase price
- Calculate cost basis
- Calculate gains and returns
- Refresh individual stock and ETF market prices
- Market price integration through Twelve Data

### Budgets

- Create monthly category budgets
- Compare actual spending against budget limits
- Track remaining budget capacity
- Identify categories approaching or exceeding limits

### Savings Goals

- Create financial goals
- Define target amounts
- Track current savings
- Add contributions
- Visualize progress toward completion

### Analytics

- Net worth analysis
- Income and expense analysis
- Savings rate
- Cash flow visualization
- Spending by category
- Historical net worth tracking

### Authentication and Data Persistence

- User authentication through Supabase
- Protected application routes
- User-specific financial data
- Persistent accounts, transactions, investments, budgets, goals, and settings

### Customization

- Multiple visual themes
- Persistent appearance settings
- Responsive interface
- Desktop and mobile layouts

## Tech Stack

| Layer | Technology |
| --- | --- |
| Framework | Next.js |
| Frontend | React |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Database | Supabase / PostgreSQL |
| Authentication | Supabase Auth |
| Market Data | Twelve Data API |
| Hosting | Vercel |
| Version Control | Git / GitHub |

## Security

Ascend includes several safeguards for protecting user data:

- Supabase Row Level Security (RLS)
- User-specific database policies
- Protected application routes
- Authenticated market-price API requests
- Server-side handling of the Twelve Data API key
- Environment variables excluded from source control
- Separate access rules for each user's financial records

## Project Structure

```text
app/
  Next.js pages, layouts, authentication routes, and API routes

components/
  Reusable UI and feature components

context/
  Shared application state

lib/
  Finance logic, Supabase clients, services, and utilities

public/
  Static assets and visual themes

types/
  Shared TypeScript types