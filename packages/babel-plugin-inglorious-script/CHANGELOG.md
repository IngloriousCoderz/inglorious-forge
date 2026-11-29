# @inglorious/babel-plugin-inglorious-script

## 1.4.5

### Patch Changes

- No more "Cannot subtract a vector and a non-vector" on plain numbers: an operation on a function call, such as `const fraction = x - Math.floor(x)`, was taken for a certain vector once transformed, so `1 - fraction` failed to compile. A transformed operation now counts as a vector only when its operands certainly are.

## 1.4.4

### Patch Changes

- f864aa1: Fix repository metadata and enable trusted publishing with provenance

## 1.4.3

### Patch Changes

- Import vector operators from `@inglorious/utils/vector.js`, so IngloriousScript compiles against the current `@inglorious/utils`.

## 1.4.2

### Patch Changes

- Provide shortcut paths to common utils functions

## 1.4.1

### Patch Changes

- Decrease bundles size

## 1.4.0

### Minor Changes

- Add TSX web todomvc example

## 1.3.2

### Patch Changes

- Add eager mode by default on store

## 1.3.1

### Patch Changes

- Create react-store package

## 1.3.0

### Minor Changes

- Add infinite scroll and more vector operations

## 1.2.1

### Patch Changes

- Add an example of IngloriousScript with TypeScript
