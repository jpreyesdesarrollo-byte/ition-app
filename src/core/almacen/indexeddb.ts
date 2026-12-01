/**
 * Acceso mínimo a IndexedDB con promesas. Es el almacenamiento local de los
 * datos de entrenamiento (nunca localStorage): sobrevive a recargas, cierres
 * y falta de conexión.
 */

export interface DefinicionAlmacen {
  nombre: string
  clave: string
  indices?: { nombre: string; clave: string | string[] }[]
}

export interface BaseLocal {
  obtener<T>(almacen: string, clave: IDBValidKey): Promise<T | null>
  guardar<T>(almacen: string, valor: T): Promise<void>
  /** Todos los registros de un índice para un valor (o rango) dado. */
  porIndice<T>(almacen: string, indice: string, consulta: IDBValidKey | IDBKeyRange): Promise<T[]>
  borrar(almacen: string, clave: IDBValidKey): Promise<void>
}

function promesa<T>(pedido: IDBRequest<T>): Promise<T> {
  return new Promise((ok, mal) => {
    pedido.onsuccess = () => ok(pedido.result)
    pedido.onerror = () => mal(pedido.error)
  })
}

function fin(tx: IDBTransaction): Promise<void> {
  return new Promise((ok, mal) => {
    tx.oncomplete = () => ok()
    tx.onabort = () => mal(tx.error)
    tx.onerror = () => mal(tx.error)
  })
}

export function abrirBaseLocal(nombre: string, version: number, almacenes: DefinicionAlmacen[]): BaseLocal {
  let base: Promise<IDBDatabase> | null = null

  const abrir = () => {
    if (!base) {
      base = new Promise((ok, mal) => {
        if (typeof indexedDB === 'undefined') return mal(new Error('Este navegador no permite guardar datos en el dispositivo.'))
        const pedido = indexedDB.open(nombre, version)
        pedido.onupgradeneeded = () => {
          const db = pedido.result
          for (const a of almacenes) {
            const store = db.objectStoreNames.contains(a.nombre)
              ? pedido.transaction!.objectStore(a.nombre)
              : db.createObjectStore(a.nombre, { keyPath: a.clave })
            for (const i of a.indices ?? []) if (!store.indexNames.contains(i.nombre)) store.createIndex(i.nombre, i.clave)
          }
        }
        pedido.onsuccess = () => ok(pedido.result)
        pedido.onerror = () => {
          base = null
          mal(pedido.error)
        }
      })
    }
    return base
  }

  return {
    async obtener<T>(almacen: string, clave: IDBValidKey) {
      const db = await abrir()
      const r = await promesa(db.transaction(almacen, 'readonly').objectStore(almacen).get(clave))
      return (r as T | undefined) ?? null
    },
    async guardar<T>(almacen: string, valor: T) {
      const db = await abrir()
      const tx = db.transaction(almacen, 'readwrite')
      tx.objectStore(almacen).put(valor)
      await fin(tx)
    },
    async porIndice<T>(almacen: string, indice: string, consulta: IDBValidKey | IDBKeyRange) {
      const db = await abrir()
      return (await promesa(db.transaction(almacen, 'readonly').objectStore(almacen).index(indice).getAll(consulta))) as T[]
    },
    async borrar(almacen: string, clave: IDBValidKey) {
      const db = await abrir()
      const tx = db.transaction(almacen, 'readwrite')
      tx.objectStore(almacen).delete(clave)
      await fin(tx)
    },
  }
}
