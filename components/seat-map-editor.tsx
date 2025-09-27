"use client"
import { Button } from "@/components/ui/button"
import { Download, Upload, FileText } from "lucide-react"
import { SeatCanvas } from "./seat-canvas"
import { Toolbar } from "./toolbar"
import { PropertiesPanel } from "./properties-panel"
import { ImportExportDialog } from "./import-export-dialog"
import { useSeatMapStore } from "@/hooks/use-seat-map-store"

export function SeatMapEditor() {
  const { rows, selectedSeats, selectedRows, tool, setTool, addRow, deleteRows, clearMap, exportMap, importMap } =
    useSeatMapStore()

  const handleNewMap = () => {
    if (rows.length > 0) {
      const confirm = window.confirm("¿Está seguro de que desea crear un nuevo mapa? Se perderán todos los cambios.")
      if (confirm) {
        clearMap()
      }
    } else {
      clearMap()
    }
  }

  return (
    <div className="flex h-screen bg-background">
      {/* Toolbar */}
      <div className="w-16 bg-card border-r border-border flex flex-col items-center py-4 gap-2">
        <Toolbar />
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 flex flex-col">
        {/* Top Menu Bar */}
        <div className="h-14 bg-card border-b border-border flex items-center justify-between px-4">
          <div className="flex items-center gap-2">
            <h1 className="text-lg font-semibold">Editor de Mapas de Asientos</h1>
          </div>

          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handleNewMap}>
              <FileText className="w-4 h-4 mr-2" />
              Nuevo Mapa
            </Button>

            <ImportExportDialog mode="import">
              <Button variant="outline" size="sm">
                <Upload className="w-4 h-4 mr-2" />
                Importar
              </Button>
            </ImportExportDialog>

            <ImportExportDialog mode="export">
              <Button variant="outline" size="sm" disabled={rows.length === 0}>
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </ImportExportDialog>
          </div>
        </div>

        {/* Canvas */}
        <div className="flex-1 relative overflow-hidden">
          <SeatCanvas />
        </div>

        {/* Status Bar */}
        <div className="h-8 bg-muted border-t border-border flex items-center justify-between px-4 text-sm text-muted-foreground">
          <div className="flex items-center gap-4">
            <span>Filas: {rows.length}</span>
            <span>Asientos: {rows.reduce((total, row) => total + row.seats.length, 0)}</span>
            <span>Seleccionados: {selectedSeats.length + selectedRows.length}</span>
          </div>
          <div>
            Herramienta:{" "}
            {tool === "select"
              ? "Seleccionar"
              : tool === "draw"
                ? "Dibujar"
                : tool === "multiple"
                  ? "Múltiple"
                  : tool === "area-select"
                    ? "Selección por área"
                    : tool === "move"
                      ? "Mover"
                      : tool}
          </div>
        </div>
      </div>

      {/* Properties Panel */}
      <div className="w-80 bg-card border-l border-border">
        <PropertiesPanel />
      </div>
    </div>
  )
}
