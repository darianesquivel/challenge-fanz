"use client";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  MousePointer,
  Square,
  Grid3X3,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  RectangleVertical as RectangleSelect,
  Move,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignLeft as AlignTop,
  AlignRight as AlignMiddle,
  PanelsRightBottom as AlignBottom,
  DiscAlbum as Distribute,
} from "lucide-react";
import { useSeatMapStore } from "@/hooks/use-seat-map-store";

export function Toolbar() {
  const {
    tool,
    setTool,
    zoom,
    setZoom,
    resetView,
    selectedSeats,
    selectedRows,
    alignElements,
    distributeElements,
  } = useSeatMapStore();

  const hasSelection = selectedSeats.length > 0 || selectedRows.length > 0;

  return (
    <div className="flex flex-col gap-1">
      {/* Selection Tools */}
      <Button
        variant={tool === "select" ? "default" : "ghost"}
        size="icon"
        onClick={() => setTool("select")}
        title="Seleccionar"
      >
        <MousePointer className="w-4 h-4 border-yellow-400" />
      </Button>

      <Button
        variant={tool === "area-select" ? "default" : "ghost"}
        size="icon"
        onClick={() => setTool("area-select")}
        title="Selección por área"
      >
        <RectangleSelect className="w-4 h-4" />
      </Button>

      <Button
        variant={tool === "move" ? "default" : "ghost"}
        size="icon"
        onClick={() => setTool("move")}
        title="Mover elementos"
        disabled={!hasSelection}
      >
        <Move className="w-4 h-4" />
      </Button>

      <Separator className="my-2" />

      {/* Drawing Tools */}
      <Button
        variant={tool === "draw" ? "default" : "ghost"}
        size="icon"
        onClick={() => setTool("draw")}
        title="Dibujar fila"
      >
        <Square className="w-4 h-4" />
      </Button>

      <Button
        variant={tool === "multiple" ? "default" : "ghost"}
        size="icon"
        onClick={() => setTool("multiple")}
        title="Múltiples filas"
      >
        <Grid3X3 className="w-4 h-4" />
      </Button>

      <Separator className="my-2" />

      {/* Alignment Tools */}
      {hasSelection && (
        <>
          <div className="text-xs text-muted-foreground px-1 mb-1">Alinear</div>

          <div className="grid grid-cols-3 gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => alignElements("left")}
              title="Alinear izquierda"
              className="h-8 w-8 p-0"
            >
              <AlignLeft className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => alignElements("center-horizontal")}
              title="Centrar horizontal"
              className="h-8 w-8 p-0"
            >
              <AlignCenter className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => alignElements("right")}
              title="Alinear derecha"
              className="h-8 w-8 p-0"
            >
              <AlignRight className="w-3 h-3" />
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => alignElements("top")}
              title="Alinear arriba"
              className="h-8 w-8 p-0"
            >
              <AlignTop className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => alignElements("center-vertical")}
              title="Centrar vertical"
              className="h-8 w-8 p-0"
            >
              <AlignMiddle className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => alignElements("bottom")}
              title="Alinear abajo"
              className="h-8 w-8 p-0"
            >
              <AlignBottom className="w-3 h-3" />
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => distributeElements("horizontal")}
            title="Distribuir horizontalmente"
            className="h-8 text-xs"
          >
            <Distribute className="w-3 h-3 mr-1" />H
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => distributeElements("vertical")}
            title="Distribuir verticalmente"
            className="h-8 text-xs"
          >
            <Distribute className="w-3 h-3 mr-1" />V
          </Button>

          <Separator className="my-2" />
        </>
      )}

      {/* View Tools */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setZoom(Math.min(3, zoom * 1.2))}
        title="Acercar"
      >
        <ZoomIn className="w-4 h-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={() => setZoom(Math.max(0.1, zoom * 0.8))}
        title="Alejar"
      >
        <ZoomOut className="w-4 h-4" />
      </Button>

      <Button
        variant="ghost"
        size="icon"
        onClick={resetView}
        title="Resetear vista"
      >
        <RotateCcw className="w-4 h-4" />
      </Button>
    </div>
  );
}
