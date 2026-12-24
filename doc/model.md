# Contour Explorer — Model

The mathematics behind Contour Explorer: functions \(z = f(x, y)\), their level curves, gradients, directional derivatives and critical points. How the code is organised is in [implementation-notes.md](implementation-notes.md).

## Overview

Two screens share one surface library and the same probe \(\mathbf{p} = (x, y)\) and direction \(\mathbf{u}\) (each screen keeps its own copy):

- **Explore** (Contour Map): a shaded contour map. Students move the probe, turn \(\mathbf{u}\), predict the direction of steepest ascent, then reveal \(\nabla f\) and \(D_{\mathbf{u}}f\), and can mark the critical points.
- **Surface** (3D Surface & Directional Slice): the surface \(z = f(x, y)\) in 3D with the slice along \(\mathbf{u}\), and beside it the graph of \(g(t) = f(\mathbf{p} + t\mathbf{u})\) with its tangent at \(t = 0\), whose slope is \(D_{\mathbf{u}}f\).

## Surfaces

Seven smooth surfaces on the square \(|x|, |y| \le 2.35\). Gradients are analytic (`src/common/model/ContourMath.ts`).

| Key | \(f(x, y)\) | \(\nabla f\) | Critical points in the square |
|---|---|---|---|
| `bowl` | \(x^2 + y^2\) | \((2x, 2y)\) | minimum at the origin |
| `saddle` | \(x^2 - y^2\) | \((2x, -2y)\) | saddle at the origin |
| `monkey` | \(x^3 - 3xy^2\) | \((3x^2 - 3y^2, -6xy)\) | degenerate point at the origin |
| `hill` | \(3e^{-(x^2 + y^2)}\) | \(-2f\,(x, y)\) | maximum at the origin |
| `twoHills` | \(2e^{-((x-1)^2 + y^2)} + 1.5e^{-((x+1)^2 + (y-0.6)^2)}\) | sum of the two bump gradients | two maxima and a saddle between them |
| `waves` | \(2\sin x \cos y\) | \((2\cos x \cos y, -2\sin x \sin y)\) | maxima, minima and saddles (e.g. max at \((\pi/2, 0)\), saddle at \((0, \pi/2)\)) |
| `valley` | \(0.2\bigl((1 - x)^2 + 5(y - x^2)^2\bigr)\) | \(\bigl(0.2[-2(1 - x) - 20x(y - x^2)],\ 2(y - x^2)\bigr)\) | minimum at \((1, 1)\) in a curved, Rosenbrock-like valley |

## Gradient and directional derivative

With \(\theta\) measured counterclockwise from the \(+x\) axis, \(\mathbf{u} = (\cos\theta, \sin\theta)\) and

\[
D_{\mathbf{u}} f(\mathbf{p}) = \nabla f(\mathbf{p}) \cdot \mathbf{u}.
\]

The level curve through \(\mathbf{p}\) is \(f = f(\mathbf{p})\); where \(\nabla f \neq \mathbf{0}\) its tangent is perpendicular to \(\nabla f\). Two cases worth showing on the saddle: at \((1, 1)\), \(\nabla f = (2, -2)\) and \(\theta = 45°\) gives \(D_{\mathbf{u}}f = 0\) along the level curve; at the origin, \(D_{\mathbf{u}}f = 0\) in every direction although the surface rises along \(x\) and falls along \(y\).

## Explore

- **Contours:** \(f\) is sampled on a 100 × 100-cell grid (101 × 101 points) over the square. About nine round levels (steps of 1, 2 or 5 × 10ⁿ) between the 1st and 90th percentiles of the sampled values are traced. The valley instead uses the uneven levels 0.1, 0.5, 1, 2, 5, 10 and 20, so its floor is not blank. Each level carries its value once, and a key shows the low and high colours. The cells are shaded by height in two hues, split at 0 when that range crosses zero and at its middle otherwise.
- **Probe:** the level curve through \(\mathbf{p}\) is highlighted with its tangent line; \(\mathbf{u}\) is drawn 0.8 units long (shortened near the border so its tip stays on the plot).
- **Predict, then reveal:** students turn \(\mathbf{u}\) to where they think the surface rises fastest and press **Check**. The sim reports the angle between \(\mathbf{u}\) and \(\nabla f\); the angle is rounded to whole degrees, within 10° counts as right, and a flat point (both components of \(\nabla f\) below 0.005, so shown as 0) is reported as such. The result is cleared when the probe or \(\mathbf{u}\) moves, but Reveal stays available. Only after a check can **Reveal** be turned on; until then the readout shows \(\nabla f = ?\) and \(D_{\mathbf{u}}f = ?\). A new surface asks again and hides the gradient. \(\mathbf{u}\) starts at 0°, which is not uphill at the default probe.
- **Reveal** draws \(\nabla f\) at a fixed scale per surface (0.9 units for the 75th-percentile \(|\nabla f|\) on the grid), so arrow length compares steepness across the map, plus the projection of \(\nabla f\) on the line of \(\mathbf{u}\), whose signed length is \(D_{\mathbf{u}}f\). Where either would leave the plot, both are shortened by the same factor and the arrow is marked "not to scale".
- **Show critical points** marks and lists each critical point in the square as minimum, maximum, saddle or degenerate.

## Surface

The surface is drawn as a 26 × 26 mesh seen at a fixed 32° pitch and a yaw the student controls. Heights are scaled so the full range of \(f\) on the square spans 2.2 units, so every surface fits; the probe and slice use the same scale. The slice \(g(t) = f(\mathbf{p} + t\mathbf{u})\), \(t \in [-2, 2]\), is drawn on the surface and graphed beside it, both clipped to the square, with its tangent at \(t = 0\) (slope \(D_{\mathbf{u}}f\)). The graph's vertical range covers the slices in every direction at the probe, plus the steepest tangent, so it changes with the probe and surface but not with \(\mathbf{u}\). A small axis triad turns with the view.

## Controls, ranges and defaults

| Control | Screen | Range | Default | Step (with Shift) |
|---|---|---|---|---|
| Surface | both | 7 surfaces | `bowl` | — |
| Probe \(x\), \(y\) | both | \([-2.3, 2.3]\) | \((1, 1)\) | 0.05 (0.01) |
| Direction \(\theta\) | both | \([0°, 360°]\) | 0° | 5° (1°) |
| Reveal \(\nabla f\) and \(D_{\mathbf{u}}f\) | Explore | on/off, after a check | off | — |
| Show critical points | Explore | on/off | off | — |
| View angle (yaw) | Surface | \([-90°, 90°]\) | −35° | 5° (1°) |

## Numerical methods

- **Marching squares:** each grid cell's level crossings are placed by linear interpolation along its edges; where all four edges cross (a saddle cell), crossings are paired in order around the cell, with no further disambiguation.
- **Critical points:** Newton's method on \(\nabla f = \mathbf{0}\) from a 13 × 13 grid of seeds, at most 40 steps, with the Hessian from central differences (\(h = 10^{-5}\)) of the analytic gradient. A point is kept if \(|\nabla f| < 10^{-8}\) inside the square, merged with any found within \(10^{-4}\). Newton stalls where \(\det H = 0\), so the origin is also tested directly (the monkey saddle).
- **Classification:** \(|\det H| < 10^{-6}\) is degenerate; otherwise \(\det H < 0\) is a saddle, \(f_{xx} > 0\) a minimum, \(f_{xx} < 0\) a maximum.

## Simplifications and assumptions

- Contour levels span the 1st–90th percentile of the sampled values, so steep rims (valley, monkey saddle) do not crowd the middle out; the highest parts of a surface may have no contour.
- Contours, the colour map and the 3D mesh come from a finite grid, so a level curve is a polyline accurate to the grid spacing (0.047 units on the map).
- Only critical points inside the square are found and listed.
- The vertical scale of the 3D view is normalised per surface, so heights are not comparable between surfaces.

## References

- No external data. The topics are the standard partial-derivatives material of multivariable calculus, e.g. OpenStax *Calculus Volume 3*, chapter *Differentiation of Functions of Several Variables*.
