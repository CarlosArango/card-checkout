# Spec Delta

## ADDED Requirements

### Requirement: Product images fall back to a placeholder

ProductImage SHALL show a product photo at a fixed aspect ratio with the photo radius, with explicit `width` and `height`, and with the product name as its alternative text. The main image of a page SHALL load with high fetch priority and the others lazily.

When the photo cannot be loaded, ProductImage SHALL show a placeholder tile in the canvas color with a decorative line icon, keeping the same size and the same accessible name.

#### Scenario: Photo loads

- **WHEN** ProductImage is rendered for "Canvas weekender bag" with a photo URL
- **THEN** an image with the alternative text "Canvas weekender bag" is shown

#### Scenario: Photo missing

- **WHEN** the photo fails to load
- **THEN** a placeholder with the accessible name "Canvas weekender bag" replaces it, and its icon is hidden from assistive technology

#### Scenario: Lazy images below the fold

- **WHEN** ProductImage is rendered without priority
- **THEN** the image loads lazily; with priority, it has `fetchpriority="high"` and no lazy loading
