# Sorting Feature — Implementation Plan

**Status:** Proposed. **No code has been written.** This document is the design only.
**Date:** 2026-09-21
**Scope:** Column sorting on the Customers (client) table
**Classification:** Bounded change — the flow already exists and is being extended

---

## 1. Goal

Make every column of the Customers table sortable. Clicking a column header sorts the
table by that column; an up/down arrow control in the header shows and toggles direction.
Sorting must be **alphabetical as a human reads it**, not as a computer does.

### Agreed requirements

| Decision | Choice | Rationale |
|---|---|---|
| Case sensitivity | **Case-insensitive**, applied in the shared CRUD path | "Alphabetical" means `apple` before `Banana`. One code path so every table behaves the same. |
| Country column | **Sortable, ordered by ISO code** | Still groups identical countries together, which is most of the value. Zero extra code. Exact label order is knowingly imperfect — see §7. |
| Columns affected | All 5: Name, Country, Address, Phone, Email | |

---

## 2. Current state — what already exists

Most of the plumbing is already in place and simply not connected. This is why the change
is small.

**① Ant Design already hands us the sort event, and we discard it**

`frontend/src/components/DataTable/DataTable.jsx:170`
```js
const handelDataTableLoad = useCallback((pagination) => {
  const options = { page: pagination.current || 1, items: pagination.pageSize || 10 };
  dispatch(crud.list({ entity, options }));
}, []);
```
Ant's `<Table onChange>` signature is `(pagination, filters, sorter, extra)`. Only the
first argument is read.

**② The backend already accepts sort parameters**

`backend/src/controllers/middlewaresControllers/createCRUDController/paginatedList.js:6`
```js
const { sortBy = 'enabled', sortValue = -1, filter, equal } = req.query;
...
.sort({ [sortBy]: sortValue })
```

**③ The request layer already forwards arbitrary options as query params**

`frontend/src/request/request.js` — `list()` iterates the `options` object into a query
string. Adding `sortBy` / `sortValue` to `options` requires **no change here**.

### What's missing

1. Columns don't declare `sorter`, so no arrow control renders.
2. The sorter argument isn't read or forwarded.
3. MongoDB's default string sort is not alphabetical (see §3).

---

## 3. The one real problem: MongoDB sorts by bytes, not letters

Verified against the project's actual MongoDB 7 container:

```
default sort     : Apricot, Banana, apple, cherry     ← ASCII order, uppercase first
collation sort   : apple, Apricot, Banana, cherry     ← what "alphabetical" means
```

MongoDB compares strings by raw BSON byte value unless a **collation** is supplied. In
ASCII every uppercase letter precedes every lowercase one, so `Zebra` sorts before `apple`.

The fix is `.collation({ locale: 'en', strength: 2 })`:
- `locale: 'en'` — English collation rules
- `strength: 2` — compare base letters and accents, **ignore case**

---

## 4. Implementation

Three files. No new dependencies. Diffs below are **proposed, not applied**.

### 4.1 Backend — `createCRUDController/paginatedList.js`

Two changes.

**(a) Normalise `sortValue` at the trust boundary.** Today it defaults to the number `-1`
and no client ever sends it. Once the frontend sends `?sortValue=1` it arrives as the
**string** `"1"`. Anything unexpected should fall back rather than reach Mongo.

```js
// after the existing destructure of sortBy / sortValue
const sortDirection = sortValue === '1' || sortValue === 1 ? 1 : -1;
```

**(b) Add the collation to the find query.**

```js
  const resultsPromise = Model.find({ removed: false, ...filterCondition, ...fields })
    .skip(skip)
    .limit(limit)
    .sort({ [sortBy]: sortDirection })
+   .collation({ locale: 'en', strength: 2 })
    .populate()
    .exec();
```

`countDocuments` does **not** need collation — it counts, it doesn't order.

> **Note on `sortBy`:** it is interpolated into the sort object straight from the query
> string. This is not an injection risk — a sort key is a field name, and an unknown field
> is a harmless no-op in MongoDB. It is *not* comparable to the `filter`/`equal` pair,
> which is guarded at line 24 precisely because those values reach the *query document*.

### 4.2 Frontend — `utils/dataStructure.jsx`

Add `sorter: true` to the generated column definitions (the `defaultComponent` object and
the `country` component).

`sorter: true` is Ant Design's **server-side** sort flag. It renders the arrow control and
reports clicks through `onChange`, but does not reorder rows locally. This is essential:
pagination is server-side, so a client-side sort would reorder only the 10 rows currently
on screen — which looks correct and is wrong.

### 4.3 Frontend — `components/DataTable/DataTable.jsx`

Widen the handler to read the sorter Ant already passes:

```js
const handelDataTableLoad = useCallback((pagination, filters, sorter) => {
  const options = { page: pagination?.current || 1, items: pagination?.pageSize || 10 };
  if (sorter?.order) {
    options.sortBy = Array.isArray(sorter.field) ? sorter.field.join('.') : sorter.field;
    options.sortValue = sorter.order === 'ascend' ? 1 : -1;
  }
  dispatch(crud.list({ entity, options }));
}, []);
```

Three details:
- **`dataIndex` is an array** (`['name']`), so it needs joining into `'name'`.
- **Ant's sort is tri-state.** A third click clears it; `sorter.order` becomes `undefined`,
  we omit both params, and the backend default applies.
- **`pagination?.` is required, not defensive noise.** The Refresh button is wired
  `onClick={handelDataTableLoad}`, which passes a *click event* where `pagination` is
  expected. It currently works by accident (`event.current` is `undefined` → page 1). The
  optional chaining preserves that accident instead of turning it into a crash.

---

## 5. Impact analysis

### Frontend blast radius — Customers table only

`dataForTable()` is called from exactly one place (`components/DataTable/DataTable.jsx:101`)
and only when a page supplies `fields`:

| Page | Column source | Affected? |
|---|---|---|
| Customer | `fields` → `dataForTable` | **Yes** |
| Invoice | explicit `dataTableColumns` | No |
| Payment | explicit `dataTableColumns` | No |

Invoice and Payment render through `modules/ErpPanelModule/DataTable.jsx`, a separate
component with its own `handelDataTableLoad(pagination)` — untouched by this change.

### Backend blast radius — Client and Payment, not Invoice

`createCRUDController/paginatedList.js` serves every entity **except** Invoice, which
overrides `list` with its own near-duplicate copy
(`invoiceController/paginatedList.js`, wired at `invoiceController/index.js:17`).

| Entity | List implementation | Gets collation? |
|---|---|---|
| Client | shared | **Yes** |
| Payment | shared | **Yes** |
| Invoice | own copy | **No** |

**Consequence:** correct alphabetical ordering becomes available to Payment as a free side
effect, but Invoice keeps byte-order sorting. That asymmetry is invisible today — no UI
sends sort params yet — but it must be fixed before the Invoice table gets sort arrows.
Options: apply the same change to Invoice's copy (fast, keeps the duplication), or delete
the duplicate and give Invoice the shared implementation plus its `populate('createdBy')`
(better, but a separate refactor). **Out of scope here; tracked in §9.**

### Behaviour changes to existing features

- **Default ordering is unchanged.** With no sort params the backend still uses
  `sortBy = 'enabled'`, `-1`. Adding a collation does not alter which documents match or
  how many are returned — only the ordering of string comparisons.
- **No API contract change.** `sortBy`/`sortValue` are existing optional query params.
  Old clients that omit them are unaffected.
- **No database change.** No migration, no schema edit, no index required.

### Two pre-existing issues this work surfaces (not fixed here)

1. **`sortBy = 'enabled'` is a no-op on Invoice and Payment.** Neither model defines an
   `enabled` field (only `Client` does), so the default sort silently does nothing and those
   lists come back in natural order.
2. **`invoiceController/paginatedList.js` lacks the NoSQL-injection guard** its shared
   sibling has. The shared version rejects an object-valued `equal` at line 24; the Invoice
   copy interpolates `{ [filter]: equal }` directly, so `?filter=removed&equal[$ne]=true`
   reaches the query document. Low severity — it can expose soft-deleted rows — but it is
   the exact bug the shared guard exists to prevent, and it is a concrete argument for
   deleting the duplicate. **Should be its own fix; do not bundle it into this feature.**

---

## 6. Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Collation forces an in-memory sort when no collation-aware index exists; MongoDB aborts sorts above 32 MB | Low now, real at scale | Fine for hundreds/thousands of clients. If the collection grows, add an index created with the same collation. Record as a known ceiling. |
| `sorter.field` shape differs from what the backend expects for nested columns | Low | Customer columns are all top-level. The `join('.')` handles nesting if it appears later. |
| Refresh button passes a click event into the handler | Low | Already the case; optional chaining preserves current behaviour. |
| A user sends `?sortBy=` with a nonsense field | Low | MongoDB ignores unknown sort keys. No error, no leak. |

---

## 7. Known limitation — the Country column

Country is stored as an ISO code (`'AF'`) but rendered as a translated country name plus a
flag emoji (`utils/dataStructure.jsx`, `country` component). Sorting therefore orders by
**code, not by the label on screen**.

Concretely: `GB` < `GR`, so *United Kingdom* appears above *Greece*.

Accepted deliberately. Identical countries still group together, which is what column
sorting is mostly used for. Sorting by display name would require either a label→code map
on the backend or a denormalised country name on the `Client` model — a data-model change,
and its own task.

---

## 8. Test plan

No test framework exists in this repo, so verification is manual plus one scripted check.

**Setup:** create clients with deliberately mixed-case names — `apple`, `Banana`, `cherry`,
`Apricot`.

**Assertions:**

| Check | Expected |
|---|---|
| `GET /api/client/list?sortBy=name&sortValue=1` | `apple, Apricot, Banana, cherry` (**not** `Apricot, Banana, apple, cherry`) |
| `GET /api/client/list?sortBy=name&sortValue=-1` | exact reverse |
| `GET /api/client/list` (no params) | unchanged from today |
| UI: click "Name" | ascending, up-arrow active |
| UI: click again | descending |
| UI: click a third time | sort cleared, default order returns |
| UI: sort, then page 2 | ordering holds across the page boundary (proves server-side) |
| UI: Refresh button | still works, does not crash |
| Invoice + Payment tables | visually unchanged |

**Optional artefact:** a ~20-line `backend/scripts/check-sort.mjs` that seeds, queries and
asserts, so the logic has one runnable check. Requires approval — it adds a file.

---

## 9. Out of scope

Deliberately excluded. Each is a separate task.

- **Sort persistence across search and Refresh.** `filterTable()` and `dispatcher()` dispatch
  their own `crud.list` without sort params, so sorting resets. Fixing it means lifting sort
  into component state and threading it through three call sites.
- **Sorting on Invoice and Payment tables.** Different component (`ErpPanelModule/DataTable`)
  and, for Invoice, a different backend path.
- **Applying collation to `invoiceController/paginatedList.js`.**
- **Deleting the duplicated Invoice paginatedList.**
- **The NoSQL-injection gap in the Invoice copy** (§5).
- **Multi-column sorting.**
- **Sorting by displayed country name** (§7).

---

## 10. Rollback

Three isolated edits, no migration, no data change. `git revert` of the single commit fully
restores current behaviour. Partial rollback also works: removing `sorter: true` hides the
controls while leaving the harmless backend capability in place.

---

## 11. Open questions

1. Should `backend/scripts/check-sort.mjs` be created, or is manual verification enough?
2. Should this land as one commit, or split backend / frontend?
3. Sorting resets on search — acceptable for v1, or in scope after all?
