import {
  createRootRoute,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterProvider,
} from '@tanstack/react-router'
import { use } from 'react'
import { createRoot } from 'react-dom/client'

function sleep(ms: number) {
  return new Promise<void>(resolve => setTimeout(resolve, ms))
}

// module-level cache so the promise survives React throwing the tree away
// while suspended; Home resets it so every navigation suspends again
let aboutPromise: Promise<string> | null = null

const rootRoute = createRootRoute({
  wrapInSuspense: false,
  component: () => (
    <div style={{ fontFamily: 'sans-serif', maxWidth: 640, margin: '2rem auto' }}>
      <nav style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
        <Link to="/">Home</Link>
        <Link to="/about">About (suspends for 1.5s)</Link>
      </nav>
      <div style={{ position: 'relative', minHeight: 240 }}>
        {/* only visible when the outlet renders nothing */}
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', textAlign: 'center', background: '#fff0f0', color: '#c00', padding: '1rem' }}>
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
  component: function Home() {
    aboutPromise = null
    return (
      <div style={{ position: 'relative', background: '#f0fff0', padding: '2rem', minHeight: 240, boxSizing: 'border-box' }}>
        <h1>Home</h1>
        <p>
          Click "About". Its component suspends for 1.5 seconds via
          <code> use(promise)</code>.
        </p>
        <p>
          The About route sets <code>wrapInSuspense: false</code> and a blue
          route-level <code>pendingComponent</code>; the router sets a yellow
          <code> defaultPendingComponent</code>.
        </p>
        <p>
          <b>Observed</b>: react-router respects
          <code> wrapInSuspense: false</code> — the route gets no boundary of
          its own, so the blue pendingComponent is never used and the
          suspension bubbles up to the root outlet boundary, which shows the
          <b> yellow</b> router-level fallback.
        </p>
      </div>
    )
  },
})

const aboutRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/about',
  wrapInSuspense: false,
  pendingComponent: () => (
    <div style={{ position: 'relative', background: '#dbeafe', color: '#1d4ed8', padding: '2rem', minHeight: 240, boxSizing: 'border-box' }}>
      <h1>route-level pendingComponent (blue)</h1>
      <p>
        If you can read this, the route was wrapped in its own Suspense
        boundary despite <code>wrapInSuspense: false</code>.
      </p>
    </div>
  ),
  component: function About() {
    aboutPromise ??= sleep(1500).then(() => 'promise resolved after 1.5s')
    const data = use(aboutPromise)
    return (
      <div style={{ position: 'relative', background: '#f0f4ff', padding: '2rem', minHeight: 240, boxSizing: 'border-box' }}>
        <h1>About</h1>
        <p>{data}</p>
      </div>
    )
  },
})

const routeTree = rootRoute.addChildren([homeRoute, aboutRoute])
const router = createRouter({
  routeTree,
  defaultPendingComponent: () => (
    <div style={{ position: 'relative', background: '#fef9c3', color: '#a16207', padding: '2rem', minHeight: 240, boxSizing: 'border-box' }}>
      <h1>router-level defaultPendingComponent (yellow)</h1>
      <p>
        If you can read this, the suspension bubbled past the route (no
        per-route boundary) and was caught by the root outlet boundary —
        <code> wrapInSuspense: false</code> was respected.
      </p>
    </div>
  ),
})

createRoot(document.getElementById('root')!).render(<RouterProvider router={router} />)
