# Approved Task Catalog Reference

This file records the tested and verified Admin Task Catalog categories, task titles, and UI/tracking modes for **Al-Mu'allim V2** (for reference when configuring staging/production in **Admin Dashboard → Task Catalog**).

> **Note:** Nothing is auto-seeded in the database; an Admin creates these categories and task titles in the Admin Dashboard before Teachers and Students can assign them.

---

## 1. `Zikr`
- **Available In (`scope`):** `both` (Class & Personal)
- **Allow Custom Titles:** `false` (Dropdown Only)

| Task Title | UI / Tracking Mode | Default Target | Unit |
|---|---|---:|---|
| `La ilaha illallah` | `counter` — Target Number (Counter) | `100` | `Times` |
| `Alhamdullilah` | `checkbox` — Done / Not Done (Checkbox) | `1` | `—` |
| `Astaghfirullah` *(tested with `reading`; set to `counter` 100 `Times` for standard Zikr)* | `reading` / `counter` | `1` | `—` |

---

## 2. `Jamaat prayer`
- **Available In (`scope`):** `both` (Class & Personal)
- **Allow Custom Titles:** `false` (Dropdown Only)

| Task Title | UI / Tracking Mode | Default Target | Unit |
|---|---|---:|---|
| `Five Time Jamaat Prayer` | `prayer_5` — 5-Time Daily Prayer (Fajr–Isha) | `1` | `—` |
| `Nafl Awwabin` | `checkbox` — Done / Not Done (Checkbox) | `1` | `—` |

---

## 3. `Mukarat`
- **Available In (`scope`):** `both` (Class & Personal)
- **Allow Custom Titles:** `true` (Custom Titles: ON)

| Task Title | UI / Tracking Mode | Default Target | Unit |
|---|---|---:|---|
| `Avoid Telling Lie` | `percentage` — Percentage (100% → 0%) | `0` | `%` |
| `Avoid Earing Wrongs` | `percentage` — Percentage (100% → 0%) | `0` | `%` |
| `Avoid Wrong Watching` | `percentage` — Percentage (100% → 0%) | `0` | `%` |
| `Avoid Wrong Toching` | `percentage` — Percentage (100% → 0%) | `0` | `%` |
| `Avoid Smelling Wrongs` | `percentage` — Percentage (100% → 0%) | `0` | `%` |

---

## 4. `Charity`
- **Available In (`scope`):** `both` (Class & Personal)
- **Allow Custom Titles:** `false` (Dropdown Only)

| Task Title | UI / Tracking Mode | Default Target | Unit |
|---|---|---:|---|
| `Give away 10 Afghani to poor each day` | `checkbox` — Done / Not Done (Checkbox) | `1` | `—` |
| `Feed a poor for a meal` | `checkbox` — Done / Not Done (Checkbox) | `1` | `—` |
| `Sadaqa a hot bread` | `checkbox` — Done / Not Done (Checkbox) | `1` | `—` |

---

## 5. `Reading`
- **Available In (`scope`):** `both` (Class & Personal)
- **Allow Custom Titles:** `false` (Dropdown Only)

| Task Title | UI / Tracking Mode | Default Target | Unit |
|---|---|---:|---|
| `Reading Quran (Roba each day)` | `reading` — Reading / Library Resource | `1` | `—` |
