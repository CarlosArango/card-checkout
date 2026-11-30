# Tasks

## 1. Guidance

- [x] 1.1 Add the introduction, the three sections, the card note, the hints and the city and postal code row, with tests for the sections, the guidance and axe. Update `docs/architecture.md`. Verify: the first invalid field on Continue is the first on screen.

## 2. Errors

- [x] 2.1 Skip blank fields on blur and tell missing from wrong values, with tests. Verify: the validators accept and reject the same values as before.
- [x] 2.2 Show the number of fields to fix above Continue, with tests for the count, its update and its announcement.

## 3. Closing

- [x] 3.1 Add `closeOnOutsidePress` to `Modal` and turn it off for the checkout form, with tests.

## 4. Review

- [x] 4.1 Check the form in a browser at 320, 375 and 1280 px, empty, with errors and filled. Verify: nothing overflows sideways, every control is at least 44 px high, and coverage, lint, format, types, build and strict OpenSpec validation pass.
