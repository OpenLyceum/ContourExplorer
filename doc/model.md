# Model — Contour Explorer

Contour Explorer models scalar functions of two variables \(z = f(x, y)\), their level curves, gradients, directional derivatives, critical points, and directional cross-sections across two screens: **Explore** (2D contour map) and **Surface** (3D surface mesh and 1D slice graph).

## Surface Library

Both screens choose from seven smooth surfaces over the square domain \(|x|, |y| \le 2.35\) (`EXTENT = 2.35`):

| Key | Formula \(f(x, y)\) | Analytic gradient \(\nabla f(x, y)\) | Notable critical points in \([-2.35, 2.35]^2\) |
|---|---|---|---|
| `bowl` | \(x^2 + y^2\) | \((2x,\, 2y)\) | Minimum at \((0, 0)\) |
| `saddle` | \(x^2 - y^2\) | \((2x,\, -2y)\) | Saddle at \((0, 0)\) |
| `monkey` | \(x^3 - 3xy^2\) | \((3x^2 - 3y^2,\, -6xy)\) | Degenerate critical point at \((0, 0)\) |
| `hill` | \(3e^{-(x^2 + y^2)}\) | \(-2f(x,y)\,(x,\, y)\) | Maximum at \((0, 0)\) |
| `twoHills` | \(2e^{-((x-1)^2 + y^2)} + 1.5e^{-((x+1)^2 + (y-0.6)^2)}\) | Sum of the two Gaussian gradients | Two maxima and an intervening saddle |
| `waves` | \(2\sin x \cos y\) | \((2\cos x \cos y,\, -2\sin x \sin y)\) | Maxima/minima at \((\pm\pi/2, 0)\) and saddles at \((0, \pm\pi/2)\) |
| `valley` | \(0.2\bigl((1 - x)^2 + 5(y - x^2)^2\bigr)\) | \(\bigl(0.2[-2(1-x) - 20x(y-x^2)],\, 2(y-x^2)\bigr)\) | Minimum at \((1, 1)\) along a curved Rosenbrock-like valley |

## Gradients, Directional Derivatives & Level Curves

At a probe point \(\mathbf{p} = (x, y)\) and direction angle \(\theta\) (measured counterclockwise from the positive \(x\)-axis), the unit direction vector is
\[
\mathbf{u} = (\cos\theta,\, \sin\theta),
\]
and the directional derivative is
\[
D_{\mathbf{u}} f(\mathbf{p}) = \nabla f(\mathbf{p}) \cdot \mathbf{u}.
\]

- The **level curve** through \(\mathbf{p}\) is the set \(f(x, y) = f(\mathbf{p})\). Where \(\|\nabla f(\mathbf{p})\| > 0\), its tangent line is perpendicular to \(\nabla f(\mathbf{p})\), with unit tangent \((-\partial_y f, \partial_x f) / \|\nabla f\|\).
- On the saddle at \((1, 1)\), \(\nabla f = (2, -2)\) and \(\theta = 45^\circ\) gives \(D_{\mathbf{u}}f = 0\) along the zero contour; at \((0, 0)\), \(D_{\mathbf{u}}f = 0\) in every direction even though the surface rises along \(x\) and falls along \(y\).

---

## Screen Models

### 1. Explore (`Contour Map`)

- **Color map & contours:** Samples \(f\) on a \(100 \times 100\) grid (`GRID = 100`) over \([-2.35, 2.35]^2\). Grid cells are shaded by height relative to a midpoint (zero when the surface crosses zero, otherwise the midpoint of the 1st–90th percentile height range). Approximately \(9\) evenly spaced round contour levels (`CONTOUR_LEVEL_COUNT = 9`, steps of \(1, 2, 5 \times 10^n\)) spanning the 1st to 90th percentile of sampled values are traced by marching squares; the level step is displayed at the top-left of the plot.
- **Probe & direction:** Highlights the level curve through \(\mathbf{p}\) together with its dashed tangent line, and draws \(\mathbf{u}\) (nominal length \(0.8\) model units, shortened near the plot border so its tip grip stays inside the canvas).
- **Reveal \(\nabla f\) and \(D_{\mathbf{u}}f\):** When enabled, draws \(\nabla f\) using a fixed per-surface scale (`0.9 / p75(|∇f|)`) so arrow lengths reflect relative steepness across the surface, together with the orthogonal projection of \(\nabla f\) onto the line of \(\mathbf{u}\) (signed length \(D_{\mathbf{u}}f\)). When unchecked, numeric \(\nabla f\) and \(D_{\mathbf{u}}f\) readouts display `?` so students can estimate before checking.
- **Show critical points:** Marks and lists all critical points found inside \([-2.35, 2.35]^2\), classified as `minimum`, `maximum`, `saddle`, or `degenerate`.

### 2. Surface (`3D Surface & Directional Slice`)

- **3D surface view:** Renders \(z = f(x, y)\) as a depth-sorted \(26 \times 26\) quadrilateral mesh (`SURFACE_MESH = 26`) using orthographic projection at fixed pitch \(32^\circ\) and user-controlled yaw. Vertical relief is linearly scaled to `SURFACE_RELIEF = 2.2` model units between the sampled floor and ceiling heights so every surface fits comfortably in view; the probe, slice curve, and tangent arrow share the exact same vertical scale.
- **Directional slice & 1D graph:** Traces the cross-section \(g(t) = f(\mathbf{p} + t\mathbf{u})\) for \(t \in [-2, 2]\) (`SLICE_HALF = 2`, clipped to the \([-2.35, 2.35]^2\) domain on the 3D mesh) and draws the tangent segment of slope \(D_{\mathbf{u}}f\) centered at \(t = 0\) (half-span \(0.7\)). Beside the 3D view, a 2D graph plots \(g(t)\) against \(t\) with its tangent line at \(t = 0\), directly linking the 3D surface slice to single-variable differentiation.

---

## Controls, Ranges & Defaults

Each screen owns an independent `ContourModel` instance with these shared properties:

| Control | Screen(s) | Range | Default | Step |
|---|---|---|---|---|
| Surface | Explore, Surface | 7 surfaces | `bowl` | — |
| Probe \(x\) | Explore, Surface | \([-2.3, 2.3]\) | \(1\) | \(0.05\) |
| Probe \(y\) | Explore, Surface | \([-2.3, 2.3]\) | \(1\) | \(0.05\) |
| Direction angle \(\theta\) | Explore, Surface | \([0^\circ, 360^\circ]\) | \(45^\circ\) | \(5^\circ\) |
| Reveal \(\nabla f\) and \(D_{\mathbf{u}}f\) | Explore | boolean | `false` | — |
| Show critical points | Explore | boolean | `false` | — |
| View angle (yaw) | Surface | \([-90^\circ, 90^\circ]\) | \(-35^\circ\) | \(5^\circ\) |

---

## Numerical Algorithms & Simplifications

- **Marching squares:** Level curves (`contourSegments`) are extracted cell-by-cell on the \(100 \times 100\) grid with linear interpolation along each crossed cell edge. At saddle intersections where a level passes through all four cell edges, segments pair consecutive edge crossings without disambiguation beyond the fine grid resolution.
- **Critical-point finder:** Runs 2D Newton’s method on \(\nabla f = \mathbf{0}\) for up to \(40\) iterations from a \(13 \times 13\) grid of starting points over \([-2.35, 2.35]^2\), using central finite differences (\(h = 10^{-5}\)) of the analytic gradient to form the Hessian \(H\). Converged points (\(\|\nabla f\| < 10^{-8}\)) inside the domain are deduplicated within \(10^{-4}\) units. Because Newton’s method stalls where \(\det H = 0\) (such as the monkey saddle), the origin \((0, 0)\) is also tested directly.
- **Second-derivative classification:** Points with \(|\det H| < 10^{-6}\) are classified as `degenerate`; otherwise \(\det H < 0\) is `saddle`, \(f_{xx} > 0\) is `minimum`, and \(f_{xx} < 0\) is `maximum`.
- **Percentile contour bounds:** Selecting contour levels between the 1st and 90th percentiles prevents steep outer rims (e.g., on the Rosenbrock valley or monkey saddle) from compressing contours out of the central region of interest.
