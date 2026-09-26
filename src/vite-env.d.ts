/// <reference types="vite/client" />

// Bootstrap Modal type declaration
declare namespace bootstrap {
  class Modal {
    constructor(element: string | Element)
    static getInstance(element: string | Element): Modal | null
    show(): void
    hide(): void
  }
}
