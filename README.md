# MathBook – Turf Booking Platform

## Problem
Booking a turf by phone is slow and can lead to two teams getting the same slot.
MathBook lets players book and pay online.

## Roles
- **Player:** search turfs, book, pay, cancel or delete pending bookings
- **Turf Owner:** manage own turfs, approve, decline or complete bookings
- **Admin:** view users, change roles, block users, view all payments and stats

## Features
Email and Google login, JWT, role-based access, server-side search, filter,
sort and pagination, SSLCommerz sandbox payment, double-booking protection.

## Tech Stack
Next.js, TypeScript, Tailwind CSS, Express, Prisma, PostgreSQL (Neon), Vercel

## Live Links
- Client: https://mathbook-client.vercel.app
- Server: https://mathbook-server.vercel.app

## Test Accounts
| Role | Email | Password |
|---|---|---|
| Admin | admin@example.com | 123456 |
| Owner | owner@example.com | 123456 |
| Player | test@example.com | 123456 |

## Token Storage
The JWT is kept in an httpOnly cookie, so page JavaScript cannot read it.
Next.js rewrites /api requests to the server, so the cookie stays first-party.

## Design Decision
A partial unique index on (turfId, date, startHour), ignoring cancelled
bookings, prevents double booking even when two requests arrive together.

## Known Limitations
No automatic refund for declined bookings and no email verification.
