import '@testing-library/jest-dom/vitest'
import 'fake-indexeddb/auto'
import { IDBFactory } from 'fake-indexeddb'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

// Cada prueba arranca con un IndexedDB vacío.
beforeEach(() => {
  globalThis.indexedDB = new IDBFactory()
})

afterEach(() => cleanup())
