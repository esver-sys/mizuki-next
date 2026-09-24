# image-to-desmos-workbench Specification

## Purpose

该能力让访问者在浏览器本地从 PNG、JPEG 或 WebP 图片提取轮廓，并将轮廓拟合成可核查、可编辑、可复制到 Desmos 的数学曲线，同时用项目文件完整保存处理结果。

## Requirements

### Requirement: Workbench availability

The system SHALL expose `/other/image-curve/` with an entry under the site's “其他” menu when the image-curve feature is enabled, and SHALL remove the page and sitemap entry when disabled.

#### Scenario: Enabled page

- **WHEN** the feature switch is enabled
- **THEN** the workbench page, menu entry, and sitemap URL are available

#### Scenario: Disabled page

- **WHEN** the feature switch is disabled
- **THEN** the page responds as not found and the menu and sitemap omit it

### Requirement: Local image extraction

The system SHALL accept one PNG, JPEG, or WebP image of at most 30 MB and 40 million pixels, process it locally, and show a clear error for invalid, unreadable, oversized, or contourless input.

#### Scenario: Transparent foreground

- **WHEN** the user opens a valid image with a transparent background
- **THEN** the system extracts visible foreground boundaries, including holes, and displays them in the coordinate plot

#### Scenario: Opaque foreground

- **WHEN** the user opens an opaque image with a distinguishable background
- **THEN** the system extracts boundaries from brightness and allows threshold, invert, and smoothing controls to refine them

#### Scenario: Rejected image

- **WHEN** the image has an unsupported format, exceeds a limit, cannot be decoded, or produces no usable contours
- **THEN** the system reports the reason without presenting fabricated curves

### Requirement: Curve fitting

The system SHALL split complex contours into selectable curves and SHALL support line, quadratic polynomial, cubic polynomial, cubic Bézier, cubic B-spline, and closed-contour Fourier fits where applicable.

#### Scenario: Automatic fit

- **WHEN** extraction yields usable curves
- **THEN** each curve receives an applicable fit with its sample count, parameters, root mean square error, and maximum error

#### Scenario: Manual refit

- **WHEN** the user selects an applicable model and refits a curve
- **THEN** only that curve's model, metrics, plot, and expression update

#### Scenario: Inapplicable model

- **WHEN** a selected curve cannot be represented by a requested model, including Fourier on an open curve
- **THEN** the system explains the incompatibility and preserves the previous fit

### Requirement: Interactive plot

The system SHALL display an aligned Cartesian plot and SHALL support curve selection, image overlay, model coloring, node visibility, pan, zoom, view reset, and pointer or touch redraw of a selected curve.

#### Scenario: Redraw

- **WHEN** the user draws a replacement path for the selected curve
- **THEN** the curve is refitted from the new points and the other curves remain unchanged

#### Scenario: Extraction after redraw

- **WHEN** extraction settings would replace manually redrawn curves
- **THEN** the system asks for confirmation before discarding those edits

### Requirement: Desmos output and project recovery

The system SHALL provide independently pasteable, domain-limited Desmos expressions for every fitted curve, SHALL copy one or all curves, and SHALL export plain text and a versioned JSON project that can be imported to restore the image and edits.

#### Scenario: Expression export

- **WHEN** the user copies or downloads expressions
- **THEN** every expression uses the displayed image-centered, upward-y coordinate system and reproduces its plotted curve in Desmos

#### Scenario: Project round trip

- **WHEN** the user imports a JSON file exported from the workbench
- **THEN** the source image, extraction settings, curves, fits, edits, and view state are restored

#### Scenario: Invalid project

- **WHEN** an imported JSON project has an unsupported version or invalid data
- **THEN** import fails with a clear error and the existing project remains unchanged
