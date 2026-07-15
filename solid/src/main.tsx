import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from '@tanstack/solid-router'
import { createResource } from 'solid-js'
import { render } from 'solid-js/web'

function sleep(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

const rootRoute = createRootRoute({
  wrapInSuspense: false,
  component: () => (
    <div style="font-family: sans-serif; max-width: 640px; margin: 2rem auto">
      <nav style="display: flex; gap: 1rem; margin-bottom: 1rem">
        <Link to="/">Home</Link>
        <Link to="/about">About (suspends for 1.5s)</Link>
      </nav>
      <div style="position: relative; min-height: 240px">
        {/* only visible when the outlet renders nothing */}
        <div style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; background: #fff0f0; color: #c00; padding: 1rem">
          ❌ blank — the previous screen was unmounted while the next one is
          suspended (this box is a static sibling of the Outlet, only visible
          when the Outlet renders nothing)
        </div>
        <Outlet />
      </div>
    </div>
  ),
})

const homeRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  wrapInSuspense: false,
  component: () => (
    <div style="position: relative; background: #f0fff0; padding: 2rem; min-height: 240px; box-sizing: border-box">
      <h1>Home</h1>
      <p>
        Click "About". Its component suspends for 1.5 seconds via
        <code> createResource</code>.
      </p>
      <p>
        The About route sets <code>wrapInSuspense: false</code> and a blue
        route-level <code>pendingComponent</code>; the router sets a yellow
        <code> defaultPendingComponent</code>.
      </p>
      <p>
        <b>Expected</b> (react-router behavior): <code>wrapInSuspense:
        false</code> removes the route's own Suspense boundary, so the blue
        pendingComponent is never used and the suspension bubbles to the root
        outlet boundary, which shows the <b>yellow</b> router-level fallback.
      </p>
      <p>
        <b>Actual</b>: the <b>blue</b> route-level pendingComponent shows —
        solid-router wraps every match in its own Suspense unconditionally
        and never reads <code>wrapInSuspense</code>.
      </p>
    </div>
  ),
})

const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about',
  // explicitly opting out — silently ignored by solid-router
  wrapInSuspense: false,
  pendingComponent: () => (
    <div style="position: relative; background: #dbeafe; color: #1d4ed8; padding: 2rem; min-height: 240px; box-sizing: border-box">
      <h1>route-level pendingComponent (blue)</h1>
      <p>
        If you can read this, the route was wrapped in its own Suspense
        boundary despite <code>wrapInSuspense: false</code>.
      </p>
    </div>
  ),
  component: () => {
    const [data] = createResource(async () => {
      await sleep(1500)
      return 'resource resolved after 1.5s'
    })
    return (
      <div style="position: relative; background: #f0f4ff; padding: 2rem; min-height: 240px; box-sizing: border-box">
        <h1>About</h1>
        <p>{data()}</p>
      </div>
    )
  },
})

const routeTree = rootRoute.addChildren([homeRoute, aboutRoute])
const router = createRouter({
  routeTree,
  defaultPendingComponent: () => (
    <div style="position: relative; background: #fef9c3; color: #a16207; padding: 2rem; min-height: 240px; box-sizing: border-box">
      <h1>router-level defaultPendingComponent (yellow)</h1>
      <p>
        If you can read this, the suspension bubbled past the route (no
        per-route boundary) and was caught by the root outlet boundary —
        <code> wrapInSuspense: false</code> was respected.
      </p>
    </div>
  ),
})

render(() => <RouterProvider router={router} />, document.getElementById('root')!)
