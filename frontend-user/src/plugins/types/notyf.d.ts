// src/types/notyf.d.ts
import type { Notyf } from 'notyf'

declare module '@vue/runtime-core' {
  interface ComponentCustomProperties {
    $notyf: Notyf
  }
}

export {}
