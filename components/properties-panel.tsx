"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Trash2, Tag, Copy, Plus, Minus, Wand2 } from "lucide-react"
import { useSeatMapStore } from "@/hooks/use-seat-map-store"
import { LabelingDialog } from "./labeling-dialog"

export function PropertiesPanel() {
  const {
    rows,
    selectedSeats,
    selectedRows,
    updateRowLabel,
    updateSeatLabel,
    deleteRows,
    deleteSeats,
    clearSelection,
    batchLabelRows,
    batchLabelSeats,
    addSeatToRow,
    removeSeatFromRow,
    duplicateRow,
    rotateRow,
  } = useSeatMapStore()

  const [batchRowPrefix, setBatchRowPrefix] = useState("Fila")
  const [batchRowStart, setBatchRowStart] = useState(1)
  const [batchSeatPrefix, setBatchSeatPrefix] = useState("A")
  const [batchSeatStart, setBatchSeatStart] = useState(1)

  const selectedRowsData = rows.filter((row) => selectedRows.includes(row.id))
  const selectedSeatsData = selectedSeats
    .map((sel) => {
      const row = rows.find((r) => r.id === sel.rowId)
      const seat = row?.seats.find((s) => s.id === sel.seatId)
      return { row, seat, selection: sel }
    })
    .filter((item) => item.row && item.seat)

  const handleBatchLabelRows = () => {
    if (selectedRows.length === 0) return
    batchLabelRows(selectedRows, batchRowPrefix, batchRowStart)
  }

  const handleBatchLabelSeats = () => {
    if (selectedSeats.length === 0) return
    batchLabelSeats(selectedSeats, batchSeatPrefix, batchSeatStart)
  }

  const handleDeleteSelected = () => {
    const confirmMessage = `¿Está seguro de eliminar ${selectedRows.length} filas y ${selectedSeats.length} asientos?`
    if (window.confirm(confirmMessage)) {
      if (selectedRows.length > 0) {
        deleteRows(selectedRows)
      }
      if (selectedSeats.length > 0) {
        deleteSeats(selectedSeats)
      }
    }
  }

  const handleDuplicateRows = () => {
    selectedRows.forEach((rowId) => duplicateRow(rowId))
  }

  const handleRotateRows = (angle: number) => {
    selectedRows.forEach((rowId) => rotateRow(rowId, angle))
  }

  const handleAddSeat = (rowId: string) => {
    addSeatToRow(rowId)
  }

  const handleRemoveSeat = (rowId: string, seatId: string) => {
    if (window.confirm("¿Está seguro de eliminar este asiento?")) {
      removeSeatFromRow(rowId, seatId)
    }
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h2 className="text-lg font-semibold">Propiedades</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Selection Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Selección</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="text-sm text-muted-foreground">Filas: {selectedRows.length}</div>
            <div className="text-sm text-muted-foreground">Asientos: {selectedSeats.length}</div>
            {(selectedRows.length > 0 || selectedSeats.length > 0) && (
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={clearSelection} className="flex-1 bg-transparent">
                  Limpiar
                </Button>
                <Button variant="destructive" size="sm" onClick={handleDeleteSelected}>
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {(selectedRows.length > 0 || selectedSeats.length > 0) && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Etiquetado Avanzado</CardTitle>
            </CardHeader>
            <CardContent>
              <LabelingDialog>
                <Button className="w-full bg-transparent" variant="outline">
                  <Wand2 className="w-4 h-4 mr-2" />
                  Abrir Etiquetado Avanzado
                </Button>
              </LabelingDialog>
            </CardContent>
          </Card>
        )}

        {selectedRowsData.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Gestión de Filas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={handleDuplicateRows}>
                  <Copy className="w-4 h-4 mr-2" />
                  Duplicar
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleRotateRows(Math.PI / 4)}>
                  Rotar 45°
                </Button>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Button variant="outline" size="sm" onClick={() => handleRotateRows(-Math.PI / 4)}>
                  Rotar -45°
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleRotateRows(Math.PI / 2)}>
                  Rotar 90°
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Batch Labeling - Simple version for quick access */}
        {selectedRows.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Etiquetado Rápido - Filas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="row-prefix">Prefijo</Label>
                <Input
                  id="row-prefix"
                  value={batchRowPrefix}
                  onChange={(e) => setBatchRowPrefix(e.target.value)}
                  placeholder="Fila"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="row-start">Número inicial</Label>
                <Input
                  id="row-start"
                  type="number"
                  value={batchRowStart}
                  onChange={(e) => setBatchRowStart(Number.parseInt(e.target.value) || 1)}
                />
              </div>
              <Button onClick={handleBatchLabelRows} className="w-full" size="sm">
                <Tag className="w-4 h-4 mr-2" />
                Aplicar Etiquetas
              </Button>
            </CardContent>
          </Card>
        )}

        {selectedSeats.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Etiquetado Rápido - Asientos</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="seat-prefix">Prefijo</Label>
                <Input
                  id="seat-prefix"
                  value={batchSeatPrefix}
                  onChange={(e) => setBatchSeatPrefix(e.target.value)}
                  placeholder="A"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="seat-start">Número inicial</Label>
                <Input
                  id="seat-start"
                  type="number"
                  value={batchSeatStart}
                  onChange={(e) => setBatchSeatStart(Number.parseInt(e.target.value) || 1)}
                />
              </div>
              <Button onClick={handleBatchLabelSeats} className="w-full" size="sm">
                <Tag className="w-4 h-4 mr-2" />
                Aplicar Etiquetas
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Individual Row Editing */}
        {selectedRowsData.length > 0 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Filas Seleccionadas</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {selectedRowsData.map((row) => (
                <div key={row.id} className="space-y-2 p-3 border border-border rounded-lg">
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">Fila {row.label}</Label>
                    <div className="flex gap-1">
                      <Button variant="outline" size="sm" onClick={() => handleAddSeat(row.id)}>
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                  </div>
                  <Input
                    value={row.label}
                    onChange={(e) => updateRowLabel(row.id, e.target.value)}
                    placeholder="Etiqueta de fila"
                  />
                  <div className="text-xs text-muted-foreground">{row.seats.length} asientos</div>
                </div>
              ))}
            </CardContent>
          </Card>
        )}

        {/* Individual Seat Editing */}
        {selectedSeatsData.length > 0 && selectedSeatsData.length <= 10 && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Asientos Seleccionados</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {selectedSeatsData.map(({ row, seat, selection }) => (
                <div
                  key={`${selection.rowId}-${selection.seatId}`}
                  className="space-y-2 p-3 border border-border rounded-lg"
                >
                  <div className="flex items-center justify-between">
                    <Label className="font-medium">
                      {row!.label} - {seat!.label}
                    </Label>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleRemoveSeat(selection.rowId, selection.seatId)}
                    >
                      <Minus className="w-3 h-3" />
                    </Button>
                  </div>
                  <Input
                    value={seat!.label}
                    onChange={(e) => updateSeatLabel(selection.rowId, selection.seatId, e.target.value)}
                    placeholder="Etiqueta de asiento"
                  />
                </div>
              ))}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
