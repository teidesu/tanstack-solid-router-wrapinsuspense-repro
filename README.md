# solid-router ignores `wrapInSuspense` — every match is unconditionally wrapped in its own `Suspense`

Reproduction for [TanStack/router#5855](https://github.com/TanStack/router/issues/5855).

Two identical apps, one per adapter (`@tanstack/*-router` 1.170.x): a `Home` route and an
`About` route whose **component suspends for 1.5s** (Solid: `createResource`, React:
`use(promise)`). **Every route sets `wrapInSuspense: false` explicitly**; About also sets a
**blue** route-level `pendingComponent`, and the router sets a **yellow**
`defaultPendingComponent`.

If `wrapInSuspense: false` is respected, the route gets no Suspense boundary of its own, so its
blue `pendingComponent` can never show — the suspension bubbles up to the root outlet boundary,
which shows the yellow router-level fallback.

| | StackBlitz | Navigating Home → About shows |
|---|---|---|
| **react-router** | [open](https://stackblitz.com/github/teidesu/tanstack-solid-router-wrapinsuspense-repro/tree/main/react?file=src%2Fmain.tsx) | ✅ **yellow** `defaultPendingComponent` — the option removed the per-route boundary |
| **solid-router** | [open](https://stackblitz.com/github/teidesu/tanstack-solid-router-wrapinsuspense-repro/tree/main/solid?file=src%2Fmain.tsx) | ❌ **blue** route-level `pendingComponent` — `wrapInSuspense: false` silently ignored |

## Why

react-router only wraps a match in `Suspense` when the route needs one, and `wrapInSuspense`
can force it either way
([react-router/src/Match.tsx#L161-L168](https://github.com/TanStack/router/blob/0b178a79e2e872df0107bd7f0faa891c4c9815ef/packages/react-router/src/Match.tsx#L161-L168)):

```tsx
const ResolvedSuspenseBoundary =
  (!route.isRoot || route.options.wrapInSuspense || resolvedNoSsr) &&
  (route.options.wrapInSuspense ??
    PendingComponent ??
    ((route.options.errorComponent as any)?.preload || resolvedNoSsr))
    ? React.Suspense
    : SafeFragment
```

solid-router hardcodes the boundary — `route.options.wrapInSuspense` is never read anywhere in
the package
([solid-router/src/Match.tsx#L94](https://github.com/TanStack/router/blob/0b178a79e2e872df0107bd7f0faa891c4c9815ef/packages/solid-router/src/Match.tsx#L94)):

```tsx
const ResolvedSuspenseBoundary = () => Solid.Suspense
```

The option lives in shared `router-core` types
([router-core/src/route.ts#L1280](https://github.com/TanStack/router/blob/0b178a79e2e872df0107bd7f0faa891c4c9815ef/packages/router-core/src/route.ts#L1280)),
so in Solid it typechecks but silently does nothing.

## Consequences

Because every match gets its own always-on boundary, in solid-router there is no way to control
*where* a route component's suspension is handled: it is always caught at the suspending route
itself, never at an ancestor route's boundary, the router's `defaultPendingComponent`, or an
app-level `Suspense`. That is what the original issue ran into ("root suspense should handle
all the nested routes", "`wrapInSuspense: false` everywhere" does nothing).

Note this repro makes no claim about keeping the *previous route* on screen while the next one
suspends — neither adapter does that for component-level suspensions (React hides the previous
tree with `display: none` and shows the fallback; Solid unmounts it). The discrepancy is purely
that react-router lets you remove/relocate the boundary via `wrapInSuspense` and solid-router
does not.

## Run locally

```sh
cd solid && npm i && npm run dev   # blue  = wrapInSuspense ignored
cd react && npm i && npm run dev   # yellow = wrapInSuspense respected
```
