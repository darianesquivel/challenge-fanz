"use client"

import { create } from "zustand"

export interface Seat {
  id: string
  x: number
  y: number
  label: string
}

export interface Row {
  id: string
  x: number
  y: number
  label: string
  seats: Seat[]
  angle: number
}

export interface SeatSelection {
  rowId: string
  seatId: string
}

export interface SeatMapState {
  rows: Row[]
  selectedSeats: SeatSelection[]
  selectedRows: string[]
  tool: "select" | "draw" | "multiple" | "area-select" | "move"
  zoom: number
  pan: { x: number; y: number }
  mapName: string
}

export interface SeatMapActions {
  setTool: (tool: SeatMapState["tool"]) => void
  setZoom: (zoom: number) => void
  setPan: (pan: { x: number; y: number }) => void
  resetView: () => void
  addRow: (start: { x: number; y: number }, end: { x: number; y: number }, seatCount: number) => void
  addMultipleRows: (
    start: { x: number; y: number },
    end: { x: number; y: number },
    rowCount: number,
    downward: boolean,
  ) => void
  addSeatToRow: (rowId: string, position?: number) => void
  removeSeatFromRow: (rowId: string, seatId: string) => void
  duplicateRow: (rowId: string) => void
  rotateRow: (rowId: string, angle: number) => void
  deleteRows: (rowIds: string[]) => void
  deleteSeats: (selections: SeatSelection[]) => void
  selectSeat: (rowId: string, seatId: string, multi?: boolean) => void
  selectRow: (rowId: string, multi?: boolean) => void
  selectSeatsInArea: (minX: number, minY: number, maxX: number, maxY: number, multi?: boolean) => void
  clearSelection: () => void
  updateRowLabel: (rowId: string, label: string) => void
  updateSeatLabel: (rowId: string, seatId: string, label: string) => void
  batchLabelRows: (rowIds: string[], prefix: string, startNumber: number) => void
  batchLabelSeats: (selections: SeatSelection[], prefix: string, startNumber: number) => void
  alignElements: (alignment: "left" | "center-horizontal" | "right" | "top" | "center-vertical" | "bottom") => void
  distributeElements: (direction: "horizontal" | "vertical") => void
  moveElements: (deltaX: number, deltaY: number) => void
  clearMap: () => void
  exportMap: (name: string) => void
  importMap: (data: any) => void
}

const generateId = () => Math.random().toString(36).substr(2, 9)

export const useSeatMapStore = create<SeatMapState & SeatMapActions>((set, get) => ({
  // State
  rows: [],
  selectedSeats: [],
  selectedRows: [],
  tool: "select",
  zoom: 1,
  pan: { x: 0, y: 0 },
  mapName: "",

  // Actions
  setTool: (tool) => set({ tool }),

  setZoom: (zoom) => set({ zoom }),

  setPan: (pan) => set({ pan }),

  resetView: () => set({ zoom: 1, pan: { x: 0, y: 0 } }),

  addRow: (start, end, seatCount) => {
    const rowId = generateId()
    const angle = Math.atan2(end.y - start.y, end.x - start.x)
    const distance = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2))
    const seatSpacing = distance / (seatCount - 1)

    const seats: Seat[] = []
    for (let i = 0; i < seatCount; i++) {
      const progress = seatCount === 1 ? 0 : i / (seatCount - 1)
      const x = start.x + (end.x - start.x) * progress
      const y = start.y + (end.y - start.y) * progress

      seats.push({
        id: generateId(),
        x,
        y,
        label: `${i + 1}`,
      })
    }

    const newRow: Row = {
      id: rowId,
      x: start.x,
      y: start.y,
      label: `Fila ${get().rows.length + 1}`,
      seats,
      angle,
    }

    set((state) => ({
      rows: [...state.rows, newRow],
    }))
  },

  addMultipleRows: (start, end, rowCount, downward) => {
    const angle = Math.atan2(end.y - start.y, end.x - start.x)
    const rowDistance = Math.sqrt(Math.pow(end.x - start.x, 2) + Math.pow(end.y - start.y, 2))
    const seatCount = Math.max(1, Math.floor(rowDistance / 32))
    const rowSpacing = 40

    const perpAngle = angle + Math.PI / 2 // Ángulo perpendicular
    const perpX = Math.cos(perpAngle) * rowSpacing
    const perpY = Math.sin(perpAngle) * rowSpacing

    const newRows: Row[] = []

    for (let r = 0; r < rowCount; r++) {
      const rowId = generateId()
      const offsetMultiplier = r * (downward ? 1 : -1)
      const rowStartX = start.x + perpX * offsetMultiplier
      const rowStartY = start.y + perpY * offsetMultiplier
      const rowEndX = end.x + perpX * offsetMultiplier
      const rowEndY = end.y + perpY * offsetMultiplier

      const seats: Seat[] = []
      for (let i = 0; i < seatCount; i++) {
        const progress = seatCount === 1 ? 0 : i / (seatCount - 1)
        const x = rowStartX + (rowEndX - rowStartX) * progress
        const y = rowStartY + (rowEndY - rowStartY) * progress

        seats.push({
          id: generateId(),
          x,
          y,
          label: `${i + 1}`,
        })
      }

      newRows.push({
        id: rowId,
        x: rowStartX,
        y: rowStartY,
        label: `Fila ${get().rows.length + r + 1}`,
        seats,
        angle,
      })
    }

    set((state) => ({
      rows: [...state.rows, ...newRows],
    }))
  },

  addSeatToRow: (rowId, position) => {
    set((state) => ({
      rows: state.rows.map((row) => {
        if (row.id !== rowId) return row

        const newSeat: Seat = {
          id: generateId(),
          x: 0,
          y: 0,
          label: `${row.seats.length + 1}`,
        }

        // Calculate position for new seat
        if (row.seats.length === 0) {
          newSeat.x = row.x
          newSeat.y = row.y
        } else if (position === undefined || position >= row.seats.length) {
          // Add to end
          const lastSeat = row.seats[row.seats.length - 1]
          const secondLastSeat = row.seats.length > 1 ? row.seats[row.seats.length - 2] : null

          if (secondLastSeat) {
            const deltaX = lastSeat.x - secondLastSeat.x
            const deltaY = lastSeat.y - secondLastSeat.y
            newSeat.x = lastSeat.x + deltaX
            newSeat.y = lastSeat.y + deltaY
          } else {
            newSeat.x = lastSeat.x + SEAT_SPACING
            newSeat.y = lastSeat.y
          }
        } else {
          // Insert at position
          const targetSeat = row.seats[position]
          const prevSeat = position > 0 ? row.seats[position - 1] : null

          if (prevSeat) {
            newSeat.x = (prevSeat.x + targetSeat.x) / 2
            newSeat.y = (prevSeat.y + targetSeat.y) / 2
          } else {
            newSeat.x = targetSeat.x - SEAT_SPACING
            newSeat.y = targetSeat.y
          }
        }

        const newSeats = [...row.seats]
        if (position === undefined || position >= row.seats.length) {
          newSeats.push(newSeat)
        } else {
          newSeats.splice(position, 0, newSeat)
        }

        return { ...row, seats: newSeats }
      }),
    }))
  },

  removeSeatFromRow: (rowId, seatId) => {
    set((state) => ({
      rows: state.rows.map((row) =>
        row.id === rowId ? { ...row, seats: row.seats.filter((seat) => seat.id !== seatId) } : row,
      ),
      selectedSeats: state.selectedSeats.filter((sel) => !(sel.rowId === rowId && sel.seatId === seatId)),
    }))
  },

  duplicateRow: (rowId) => {
    set((state) => {
      const originalRow = state.rows.find((row) => row.id === rowId)
      if (!originalRow) return state

      const newRow: Row = {
        ...originalRow,
        id: generateId(),
        y: originalRow.y + 50, // Offset the duplicate
        label: `${originalRow.label} (Copia)`,
        seats: originalRow.seats.map((seat) => ({
          ...seat,
          id: generateId(),
          y: seat.y + 50,
        })),
      }

      return {
        rows: [...state.rows, newRow],
      }
    })
  },

  rotateRow: (rowId, angle) => {
    set((state) => ({
      rows: state.rows.map((row) => {
        if (row.id !== rowId) return row

        const centerX = row.seats.reduce((sum, seat) => sum + seat.x, 0) / row.seats.length
        const centerY = row.seats.reduce((sum, seat) => sum + seat.y, 0) / row.seats.length

        const rotatedSeats = row.seats.map((seat) => {
          const dx = seat.x - centerX
          const dy = seat.y - centerY
          const cos = Math.cos(angle)
          const sin = Math.sin(angle)

          return {
            ...seat,
            x: centerX + dx * cos - dy * sin,
            y: centerY + dx * sin + dy * cos,
          }
        })

        return {
          ...row,
          seats: rotatedSeats,
          angle: row.angle + angle,
        }
      }),
    }))
  },

  deleteRows: (rowIds) => {
    set((state) => ({
      rows: state.rows.filter((row) => !rowIds.includes(row.id)),
      selectedRows: state.selectedRows.filter((id) => !rowIds.includes(id)),
      selectedSeats: state.selectedSeats.filter((sel) => !rowIds.includes(sel.rowId)),
    }))
  },

  deleteSeats: (selections) => {
    set((state) => ({
      rows: state.rows.map((row) => ({
        ...row,
        seats: row.seats.filter((seat) => !selections.some((sel) => sel.rowId === row.id && sel.seatId === seat.id)),
      })),
      selectedSeats: state.selectedSeats.filter(
        (sel) => !selections.some((delSel) => delSel.rowId === sel.rowId && delSel.seatId === sel.seatId),
      ),
    }))
  },

  selectSeat: (rowId, seatId, multi = false) => {
    set((state) => {
      const existing = state.selectedSeats.find((s) => s.rowId === rowId && s.seatId === seatId)

      if (existing) {
        return {
          selectedSeats: state.selectedSeats.filter((s) => !(s.rowId === rowId && s.seatId === seatId)),
          selectedRows: multi ? state.selectedRows : [],
        }
      } else {
        return {
          selectedSeats: multi ? [...state.selectedSeats, { rowId, seatId }] : [{ rowId, seatId }],
          selectedRows: multi ? state.selectedRows : [],
        }
      }
    })
  },

  selectRow: (rowId, multi = false) => {
    set((state) => {
      const existing = state.selectedRows.includes(rowId)

      if (existing) {
        return {
          selectedRows: state.selectedRows.filter((id) => id !== rowId),
          selectedSeats: multi ? state.selectedSeats : [],
        }
      } else {
        return {
          selectedRows: multi ? [...state.selectedRows, rowId] : [rowId],
          selectedSeats: multi ? state.selectedSeats : [],
        }
      }
    })
  },

  selectSeatsInArea: (minX, minY, maxX, maxY, multi = false) => {
    const state = get()
    const seatsInArea: SeatSelection[] = []
    const rowsInArea: string[] = []

    state.rows.forEach((row) => {
      let allSeatsInArea = true
      let someSeatsInArea = false

      row.seats.forEach((seat) => {
        if (seat.x >= minX && seat.x <= maxX && seat.y >= minY && seat.y <= maxY) {
          seatsInArea.push({ rowId: row.id, seatId: seat.id })
          someSeatsInArea = true
        } else {
          allSeatsInArea = false
        }
      })

      // If all seats in row are in area, select the row instead
      if (allSeatsInArea && row.seats.length > 0) {
        rowsInArea.push(row.id)
      }
    })

    set({
      selectedSeats: multi ? [...state.selectedSeats, ...seatsInArea] : seatsInArea,
      selectedRows: multi ? [...state.selectedRows, ...rowsInArea] : rowsInArea,
    })
  },

  alignElements: (alignment) => {
    const state = get()
    const elementsToAlign: Array<{ rowId: string; seatId?: string; x: number; y: number }> = []

    // Collect all selected elements
    state.rows.forEach((row) => {
      if (state.selectedRows.includes(row.id)) {
        row.seats.forEach((seat) => {
          elementsToAlign.push({ rowId: row.id, seatId: seat.id, x: seat.x, y: seat.y })
        })
      } else {
        row.seats.forEach((seat) => {
          const isSelected = state.selectedSeats.some((s) => s.rowId === row.id && s.seatId === seat.id)
          if (isSelected) {
            elementsToAlign.push({ rowId: row.id, seatId: seat.id, x: seat.x, y: seat.y })
          }
        })
      }
    })

    if (elementsToAlign.length < 2) return

    let targetValue: number

    switch (alignment) {
      case "left":
        targetValue = Math.min(...elementsToAlign.map((e) => e.x))
        break
      case "right":
        targetValue = Math.max(...elementsToAlign.map((e) => e.x))
        break
      case "center-horizontal":
        const minX = Math.min(...elementsToAlign.map((e) => e.x))
        const maxX = Math.max(...elementsToAlign.map((e) => e.x))
        targetValue = (minX + maxX) / 2
        break
      case "top":
        targetValue = Math.min(...elementsToAlign.map((e) => e.y))
        break
      case "bottom":
        targetValue = Math.max(...elementsToAlign.map((e) => e.y))
        break
      case "center-vertical":
        const minY = Math.min(...elementsToAlign.map((e) => e.y))
        const maxY = Math.max(...elementsToAlign.map((e) => e.y))
        targetValue = (minY + maxY) / 2
        break
      default:
        return
    }

    set((state) => ({
      rows: state.rows.map((row) => ({
        ...row,
        seats: row.seats.map((seat) => {
          const element = elementsToAlign.find((e) => e.rowId === row.id && e.seatId === seat.id)
          if (element) {
            if (
              alignment.includes("horizontal") ||
              alignment === "left" ||
              alignment === "right" ||
              alignment === "center-horizontal"
            ) {
              return { ...seat, x: targetValue }
            } else {
              return { ...seat, y: targetValue }
            }
          }
          return seat
        }),
      })),
    }))
  },

  distributeElements: (direction) => {
    const state = get()
    const elementsToDistribute: Array<{ rowId: string; seatId: string; x: number; y: number }> = []

    // Collect all selected elements
    state.rows.forEach((row) => {
      if (state.selectedRows.includes(row.id)) {
        row.seats.forEach((seat) => {
          elementsToDistribute.push({ rowId: row.id, seatId: seat.id, x: seat.x, y: seat.y })
        })
      } else {
        row.seats.forEach((seat) => {
          const isSelected = state.selectedSeats.some((s) => s.rowId === row.id && s.seatId === seat.id)
          if (isSelected) {
            elementsToDistribute.push({ rowId: row.id, seatId: seat.id, x: seat.x, y: seat.y })
          }
        })
      }
    })

    if (elementsToDistribute.length < 3) return

    // Sort elements by position
    if (direction === "horizontal") {
      elementsToDistribute.sort((a, b) => a.x - b.x)
    } else {
      elementsToDistribute.sort((a, b) => a.y - b.y)
    }

    const first = elementsToDistribute[0]
    const last = elementsToDistribute[elementsToDistribute.length - 1]
    const totalDistance = direction === "horizontal" ? last.x - first.x : last.y - first.y
    const spacing = totalDistance / (elementsToDistribute.length - 1)

    set((state) => ({
      rows: state.rows.map((row) => ({
        ...row,
        seats: row.seats.map((seat) => {
          const elementIndex = elementsToDistribute.findIndex((e) => e.rowId === row.id && e.seatId === seat.id)
          if (elementIndex !== -1) {
            if (direction === "horizontal") {
              return { ...seat, x: first.x + spacing * elementIndex }
            } else {
              return { ...seat, y: first.y + spacing * elementIndex }
            }
          }
          return seat
        }),
      })),
    }))
  },

  moveElements: (deltaX, deltaY) => {
    const state = get()

    set({
      rows: state.rows.map((row) => {
        if (state.selectedRows.includes(row.id)) {
          return {
            ...row,
            x: row.x + deltaX,
            y: row.y + deltaY,
            seats: row.seats.map((seat) => ({
              ...seat,
              x: seat.x + deltaX,
              y: seat.y + deltaY,
            })),
          }
        } else {
          return {
            ...row,
            seats: row.seats.map((seat) => {
              const isSelected = state.selectedSeats.some((s) => s.rowId === row.id && s.seatId === seat.id)
              if (isSelected) {
                return {
                  ...seat,
                  x: seat.x + deltaX,
                  y: seat.y + deltaY,
                }
              }
              return seat
            }),
          }
        }
      }),
    })
  },

  clearSelection: () => set({ selectedSeats: [], selectedRows: [] }),

  updateRowLabel: (rowId, label) => {
    set((state) => ({
      rows: state.rows.map((row) => (row.id === rowId ? { ...row, label } : row)),
    }))
  },

  updateSeatLabel: (rowId, seatId, label) => {
    set((state) => ({
      rows: state.rows.map((row) =>
        row.id === rowId
          ? {
              ...row,
              seats: row.seats.map((seat) => (seat.id === seatId ? { ...seat, label } : seat)),
            }
          : row,
      ),
    }))
  },

  batchLabelRows: (rowIds, prefix, startNumber) => {
    set((state) => ({
      rows: state.rows.map((row, index) => {
        const rowIndex = rowIds.indexOf(row.id)
        if (rowIndex !== -1) {
          return { ...row, label: `${prefix} ${startNumber + rowIndex}` }
        }
        return row
      }),
    }))
  },

  batchLabelSeats: (selections, prefix, startNumber) => {
    set((state) => ({
      rows: state.rows.map((row) => ({
        ...row,
        seats: row.seats.map((seat) => {
          const selectionIndex = selections.findIndex((sel) => sel.rowId === row.id && sel.seatId === seat.id)
          if (selectionIndex !== -1) {
            return { ...seat, label: `${prefix}${startNumber + selectionIndex}` }
          }
          return seat
        }),
      })),
    }))
  },

  clearMap: () =>
    set({
      rows: [],
      selectedSeats: [],
      selectedRows: [],
      mapName: "",
      zoom: 1,
      pan: { x: 0, y: 0 },
    }),

  exportMap: (name) => {
    const state = get()
    const data = {
      name,
      version: "1.0",
      created: new Date().toISOString(),
      rows: state.rows,
      zoom: state.zoom,
      pan: state.pan,
    }

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `${name.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  },

  importMap: (data) => {
    if (data.rows && Array.isArray(data.rows)) {
      set({
        rows: data.rows,
        mapName: data.name || "",
        zoom: data.zoom || 1,
        pan: data.pan || { x: 0, y: 0 },
        selectedSeats: [],
        selectedRows: [],
      })
    }
  },
}))

const SEAT_SPACING = 32
