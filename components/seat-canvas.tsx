"use client";

import type React from "react";

import { useRef, useEffect, useState, useCallback } from "react";
import { useSeatMapStore } from "@/hooks/use-seat-map-store";

interface Point {
  x: number;
  y: number;
}

interface SelectionBox {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export function SeatCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [drawingState, setDrawingState] = useState<
    "idle" | "drawing" | "multiple-step1" | "multiple-step2"
  >("idle");
  const [startPoint, setStartPoint] = useState<Point | null>(null);
  const [currentPoint, setCurrentPoint] = useState<Point | null>(null);
  const [multipleStartPoint, setMultipleStartPoint] = useState<Point | null>(
    null
  );
  const [multipleDirection, setMultipleDirection] = useState<Point | null>(
    null
  );
  const [isDragging, setIsDragging] = useState(false);
  const [lastMousePos, setLastMousePos] = useState<Point | null>(null);
  const [isAreaSelecting, setIsAreaSelecting] = useState(false);
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null);
  const [isMoving, setIsMoving] = useState(false);
  const [moveStartPos, setMoveStartPos] = useState<Point | null>(null);
  const [originalPositions, setOriginalPositions] = useState<
    Map<string, Point>
  >(new Map());

  const {
    rows,
    selectedSeats,
    selectedRows,
    tool,
    zoom,
    pan,
    addRow,
    addMultipleRows,
    addSeatToRow,
    removeSeatFromRow,
    selectSeat,
    selectRow,
    selectSeatsInArea,
    clearSelection,
    moveElements,
    setZoom,
    setPan,
  } = useSeatMapStore();

  const SEAT_SIZE = 10;
  const SEAT_SPACING = 32;

  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Apply zoom and pan
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(pan.x, pan.y);

    // Draw grid
    ctx.strokeStyle = "#f0f0f0";
    ctx.lineWidth = 1 / zoom;
    const gridSize = 20;
    const startX = Math.floor(-pan.x / gridSize) * gridSize;
    const startY = Math.floor(-pan.y / gridSize) * gridSize;
    const endX = startX + canvas.width / zoom + gridSize;
    const endY = startY + canvas.height / zoom + gridSize;

    for (let x = startX; x < endX; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, startY);
      ctx.lineTo(x, endY);
      ctx.stroke();
    }
    for (let y = startY; y < endY; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(startX, y);
      ctx.lineTo(endX, y);
      ctx.stroke();
    }

    // Draw rows and seats
    rows.forEach((row, rowIndex) => {
      console.log(rowIndex);
      // Draw row background if selected
      if (selectedRows.includes(row.id) && row.seats.length > 0) {
        ctx.fillStyle = "rgba(59, 130, 246, 0.1)";
        const padding = 8;
        const minX =
          Math.min(...row.seats.map((s) => s.x)) - SEAT_SIZE / 2 - padding;
        const maxX =
          Math.max(...row.seats.map((s) => s.x)) + SEAT_SIZE / 2 + padding;
        const minY =
          Math.min(...row.seats.map((s) => s.y)) - SEAT_SIZE / 2 - padding;
        const maxY =
          Math.max(...row.seats.map((s) => s.y)) + SEAT_SIZE / 2 + padding;

        ctx.fillRect(minX, minY, maxX - minX, maxY - minY);
      }

      // Draw connection line between seats
      if (row.seats.length > 1) {
        ctx.strokeStyle = selectedRows.includes(row.id) ? "#3b82f6" : "#d1d5db";
        ctx.lineWidth = 2 / zoom;
        ctx.beginPath();
        ctx.moveTo(row.seats[0].x, row.seats[0].y);
        for (let i = 1; i < row.seats.length; i++) {
          ctx.lineTo(row.seats[i].x, row.seats[i].y);
        }
        ctx.stroke();
      }

      row.seats.forEach((seat, seatIndex) => {
        const isSelected = selectedSeats.some(
          (s) => s.rowId === row.id && s.seatId === seat.id
        );
        const isRowSelected = selectedRows.includes(row.id);

        // Seat background
        if (isSelected) {
          ctx.fillStyle = "#3b82f6";
        } else if (isRowSelected) {
          ctx.fillStyle = "#93c5fd";
        } else {
          ctx.fillStyle = "#f9fafb";
        }

        ctx.strokeStyle = isSelected ? "#1d4ed8" : "#d1d5db";
        ctx.lineWidth = isSelected ? 2 / zoom : 1 / zoom;

        // Draw seat as circle
        ctx.beginPath();
        ctx.arc(seat.x, seat.y, SEAT_SIZE / 2, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();

        // Draw seat label
        ctx.fillStyle = isSelected || isRowSelected ? "#ffffff" : "#374151";
        ctx.font = `${8 / zoom}px var(--font-sans)`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(seat.label, seat.x, seat.y);
      });

      // (El nombre de fila ahora solo se verá al seleccionar la fila)
    });

    if (
      drawingState === "drawing" &&
      startPoint &&
      currentPoint &&
      tool === "draw"
    ) {
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([5 / zoom, 5 / zoom]);
      ctx.beginPath();
      ctx.moveTo(startPoint.x, startPoint.y);
      ctx.lineTo(currentPoint.x, currentPoint.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Show seat count and distance preview
      const distance = Math.sqrt(
        Math.pow(currentPoint.x - startPoint.x, 2) +
          Math.pow(currentPoint.y - startPoint.y, 2)
      );
      const seatCount = Math.max(1, Math.floor(distance / SEAT_SPACING));

      // Preview seats as circles
      ctx.fillStyle = "rgba(59, 130, 246, 0.5)";
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1 / zoom;

      for (let i = 0; i < seatCount; i++) {
        const progress = seatCount === 1 ? 0 : i / (seatCount - 1);
        const x = startPoint.x + (currentPoint.x - startPoint.x) * progress;
        const y = startPoint.y + (currentPoint.y - startPoint.y) * progress;

        ctx.beginPath();
        ctx.arc(x, y, SEAT_SIZE / 2, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }

      // Info text
      ctx.fillStyle = "#1d4ed8";
      ctx.font = `${12 / zoom}px var(--font-sans)`;
      ctx.textAlign = "center";
      ctx.fillText(
        `${seatCount} asientos (${Math.round(distance)}px)`,
        (startPoint.x + currentPoint.x) / 2,
        (startPoint.y + currentPoint.y) / 2 - 30
      );
    }

    if (
      drawingState === "multiple-step1" &&
      multipleStartPoint &&
      currentPoint &&
      tool === "multiple"
    ) {
      // Mostrar vista previa de la primera fila
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([5 / zoom, 5 / zoom]);
      ctx.beginPath();
      ctx.moveTo(multipleStartPoint.x, multipleStartPoint.y);
      ctx.lineTo(currentPoint.x, currentPoint.y);
      ctx.stroke();
      ctx.setLineDash([]);

      const distance = Math.sqrt(
        Math.pow(currentPoint.x - multipleStartPoint.x, 2) +
          Math.pow(currentPoint.y - multipleStartPoint.y, 2)
      );
      const seatCount = Math.max(1, Math.floor(distance / SEAT_SPACING));

      // Preview seats for first row
      ctx.fillStyle = "rgba(16, 185, 129, 0.5)";
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 1 / zoom;

      for (let i = 0; i < seatCount; i++) {
        const progress = seatCount === 1 ? 0 : i / (seatCount - 1);
        const x =
          multipleStartPoint.x +
          (currentPoint.x - multipleStartPoint.x) * progress;
        const y =
          multipleStartPoint.y +
          (currentPoint.y - multipleStartPoint.y) * progress;

        ctx.beginPath();
        ctx.arc(x, y, SEAT_SIZE / 2, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }

      // Info text
      ctx.fillStyle = "#059669";
      ctx.font = `${12 / zoom}px var(--font-sans)`;
      ctx.textAlign = "center";
      ctx.fillText(
        `${seatCount} asientos - Click para fijar fila`,
        multipleStartPoint.x + 80,
        multipleStartPoint.y - 20
      );
    }

    if (
      drawingState === "multiple-step2" &&
      multipleStartPoint &&
      multipleDirection &&
      currentPoint &&
      tool === "multiple"
    ) {
      const rowVector = {
        x: multipleDirection.x - multipleStartPoint.x,
        y: multipleDirection.y - multipleStartPoint.y,
      };

      // Vector perpendicular (rotado 90 grados)
      const perpVector = {
        x: -rowVector.y,
        y: rowVector.x,
      };

      // Normalizar el vector perpendicular
      const perpLength = Math.sqrt(
        perpVector.x * perpVector.x + perpVector.y * perpVector.y
      );
      const normalizedPerp = {
        x: perpVector.x / perpLength,
        y: perpVector.y / perpLength,
      };

      const rowSpacing = 40;
      const rowCount =
        Math.abs(
          Math.floor((currentPoint.y - multipleStartPoint.y) / rowSpacing)
        ) + 1;
      const distance = Math.sqrt(
        Math.pow(multipleDirection.x - multipleStartPoint.x, 2) +
          Math.pow(multipleDirection.y - multipleStartPoint.y, 2)
      );
      const seatCount = Math.max(1, Math.floor(distance / SEAT_SPACING));

      for (let r = 0; r < rowCount; r++) {
        const offset =
          r * rowSpacing * Math.sign(currentPoint.y - multipleStartPoint.y);
        const rowStartX = multipleStartPoint.x + normalizedPerp.x * offset;
        const rowStartY = multipleStartPoint.y + normalizedPerp.y * offset;
        const rowEndX = multipleDirection.x + normalizedPerp.x * offset;
        const rowEndY = multipleDirection.y + normalizedPerp.y * offset;

        // Draw row line
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 2 / zoom;
        ctx.setLineDash([3 / zoom, 3 / zoom]);
        ctx.beginPath();
        ctx.moveTo(rowStartX, rowStartY);
        ctx.lineTo(rowEndX, rowEndY);
        ctx.stroke();

        // Preview seats for each row as circles
        ctx.fillStyle = "rgba(16, 185, 129, 0.3)";
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 1 / zoom;

        for (let i = 0; i < seatCount; i++) {
          const progress = seatCount === 1 ? 0 : i / (seatCount - 1);
          const x = rowStartX + (rowEndX - rowStartX) * progress;
          const y = rowStartY + (rowEndY - rowStartY) * progress;

          ctx.beginPath();
          ctx.arc(x, y, SEAT_SIZE / 2, 0, 2 * Math.PI);
          ctx.fill();
          ctx.stroke();
        }
      }
      ctx.setLineDash([]);

      // Info text
      ctx.fillStyle = "#059669";
      ctx.font = `${12 / zoom}px var(--font-sans)`;
      ctx.textAlign = "center";
      ctx.fillText(
        `${rowCount} filas × ${seatCount} asientos - Click para crear`,
        multipleStartPoint.x + 80,
        multipleStartPoint.y - 20
      );
    }

    if (
      (tool === "draw" || tool === "multiple") &&
      currentPoint &&
      drawingState === "idle"
    ) {
      ctx.fillStyle = "rgba(59, 130, 246, 0.7)";
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 2 / zoom;

      ctx.beginPath();
      ctx.arc(currentPoint.x, currentPoint.y, SEAT_SIZE / 2, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }

    // Draw area selection box
    if (isAreaSelecting && selectionBox) {
      const { startX, startY, endX, endY } = selectionBox;
      const minX = Math.min(startX, endX);
      const minY = Math.min(startY, endY);
      const width = Math.abs(endX - startX);
      const height = Math.abs(endY - startY);

      // Selection box background
      ctx.fillStyle = "rgba(59, 130, 246, 0.1)";
      ctx.fillRect(minX, minY, width, height);

      // Selection box border
      ctx.strokeStyle = "#3b82f6";
      ctx.lineWidth = 1 / zoom;
      ctx.setLineDash([5 / zoom, 5 / zoom]);
      ctx.strokeRect(minX, minY, width, height);
      ctx.setLineDash([]);
    }

    // Draw move preview
    if (isMoving && moveStartPos && currentPoint) {
      const deltaX = currentPoint.x - moveStartPos.x;
      const deltaY = currentPoint.y - moveStartPos.y;

      // Draw preview of moved elements
      ctx.save();
      ctx.globalAlpha = 0.5;

      rows.forEach((row) => {
        if (selectedRows.includes(row.id)) {
          row.seats.forEach((seat) => {
            const previewX = seat.x + deltaX;
            const previewY = seat.y + deltaY;

            ctx.fillStyle = "#3b82f6";
            ctx.strokeStyle = "#1d4ed8";
            ctx.lineWidth = 1 / zoom;

            ctx.beginPath();
            ctx.arc(previewX, previewY, SEAT_SIZE / 2, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
          });
        } else {
          row.seats.forEach((seat) => {
            const isSelected = selectedSeats.some(
              (s) => s.rowId === row.id && s.seatId === seat.id
            );
            if (isSelected) {
              const previewX = seat.x + deltaX;
              const previewY = seat.y + deltaY;

              ctx.fillStyle = "#3b82f6";
              ctx.strokeStyle = "#1d4ed8";
              ctx.lineWidth = 1 / zoom;

              ctx.beginPath();
              ctx.arc(previewX, previewY, SEAT_SIZE / 2, 0, 2 * Math.PI);
              ctx.fill();
              ctx.stroke();
            }
          });
        }
      });

      ctx.restore();
    }

    ctx.restore();
  }, [
    rows,
    selectedSeats,
    selectedRows,
    zoom,
    pan,
    drawingState,
    startPoint,
    currentPoint,
    tool,
    multipleStartPoint,
    multipleDirection,
    isAreaSelecting,
    selectionBox,
    isMoving,
    moveStartPos,
  ]);

  const getCanvasPoint = (clientX: number, clientY: number): Point => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - pan.x * zoom) / zoom,
      y: (clientY - rect.top - pan.y * zoom) / zoom,
    };
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    const point = getCanvasPoint(e.clientX, e.clientY);

    if (e.button === 1 || (e.button === 0 && e.altKey)) {
      setIsDragging(true);
      setLastMousePos(point);
      return;
    }

    if (tool === "area-select") {
      setIsAreaSelecting(true);
      setSelectionBox({
        startX: point.x,
        startY: point.y,
        endX: point.x,
        endY: point.y,
      });
      return;
    }

    if (tool === "move") {
      const hasSelection = selectedSeats.length > 0 || selectedRows.length > 0;
      if (hasSelection) {
        setIsMoving(true);
        setMoveStartPos(point);

        // Store original positions
        const positions = new Map<string, Point>();
        rows.forEach((row) => {
          if (selectedRows.includes(row.id)) {
            row.seats.forEach((seat) => {
              positions.set(`${row.id}-${seat.id}`, { x: seat.x, y: seat.y });
            });
          } else {
            row.seats.forEach((seat) => {
              const isSelected = selectedSeats.some(
                (s) => s.rowId === row.id && s.seatId === seat.id
              );
              if (isSelected) {
                positions.set(`${row.id}-${seat.id}`, { x: seat.x, y: seat.y });
              }
            });
          }
        });
        setOriginalPositions(positions);
      }
      return;
    }

    if (tool === "select") {
      // Handle selection with improved hit detection
      let foundSeat = false;
      let foundRow = false;

      for (const row of rows) {
        for (const seat of row.seats) {
          const distance = Math.sqrt(
            Math.pow(point.x - seat.x, 2) + Math.pow(point.y - seat.y, 2)
          );
          if (distance <= SEAT_SIZE / 2 + 5) {
            // Slightly larger hit area
            selectSeat(row.id, seat.id, e.ctrlKey || e.metaKey);
            foundSeat = true;
            break;
          }
        }
        if (foundSeat) break;

        // Check row selection with improved hit detection
        if (row.seats.length > 0) {
          const minX =
            Math.min(...row.seats.map((s) => s.x)) - SEAT_SIZE / 2 - 10;
          const maxX =
            Math.max(...row.seats.map((s) => s.x)) + SEAT_SIZE / 2 + 10;
          const minY =
            Math.min(...row.seats.map((s) => s.y)) - SEAT_SIZE / 2 - 10;
          const maxY =
            Math.max(...row.seats.map((s) => s.y)) + SEAT_SIZE / 2 + 10;

          if (
            point.x >= minX &&
            point.x <= maxX &&
            point.y >= minY &&
            point.y <= maxY
          ) {
            selectRow(row.id, e.ctrlKey || e.metaKey);
            foundRow = true;
            break;
          }
        }
      }

      if (!foundSeat && !foundRow && !(e.ctrlKey || e.metaKey)) {
        clearSelection();
      }
    } else if (tool === "draw") {
      if (drawingState === "idle") {
        // Primer click: empezar a dibujar
        setDrawingState("drawing");
        setStartPoint(point);
        setCurrentPoint(point);
      } else if (drawingState === "drawing") {
        // Segundo click: terminar fila
        if (startPoint && currentPoint) {
          const distance = Math.sqrt(
            Math.pow(currentPoint.x - startPoint.x, 2) +
              Math.pow(currentPoint.y - startPoint.y, 2)
          );
          const seatCount = Math.max(1, Math.floor(distance / SEAT_SPACING));
          addRow(startPoint, currentPoint, seatCount);
        }
        setDrawingState("idle");
        setStartPoint(null);
        setCurrentPoint(null);
      }
    } else if (tool === "multiple") {
      if (drawingState === "idle") {
        // Primer click: empezar primera fila
        setDrawingState("multiple-step1");
        setMultipleStartPoint(point);
        setCurrentPoint(point);
      } else if (drawingState === "multiple-step1") {
        // Segundo click: fijar primera fila y empezar a definir múltiples filas
        setDrawingState("multiple-step2");
        setMultipleDirection(point);
        setCurrentPoint(point);
      } else if (drawingState === "multiple-step2") {
        // Tercer click: crear todas las filas
        if (multipleStartPoint && multipleDirection) {
          const rowCount =
            Math.abs(Math.floor((point.y - multipleStartPoint.y) / 40)) + 1;
          addMultipleRows(
            multipleStartPoint,
            multipleDirection,
            rowCount,
            point.y > multipleStartPoint.y
          );
        }
        setDrawingState("idle");
        setMultipleStartPoint(null);
        setMultipleDirection(null);
        setCurrentPoint(null);
      }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const point = getCanvasPoint(e.clientX, e.clientY);

    if (isDragging && lastMousePos) {
      const deltaX = point.x - lastMousePos.x;
      const deltaY = point.y - lastMousePos.y;
      setPan({ x: pan.x + deltaX, y: pan.y + deltaY });
      return;
    }

    if (isAreaSelecting && selectionBox) {
      setSelectionBox({
        ...selectionBox,
        endX: point.x,
        endY: point.y,
      });
      return;
    }

    if (isMoving && moveStartPos) {
      setCurrentPoint(point);
      return;
    }

    if (drawingState === "drawing" && tool === "draw") {
      setCurrentPoint(point);
    } else if (
      (drawingState === "multiple-step1" ||
        drawingState === "multiple-step2") &&
      tool === "multiple"
    ) {
      setCurrentPoint(point);
    } else if (
      (tool === "draw" || tool === "multiple") &&
      drawingState === "idle"
    ) {
      // Mostrar cursor de asiento
      setCurrentPoint(point);
    }
  };

  const handleMouseUp = (e: React.MouseEvent) => {
    if (isDragging) {
      setIsDragging(false);
      setLastMousePos(null);
      return;
    }

    if (isAreaSelecting && selectionBox) {
      const { startX, startY, endX, endY } = selectionBox;
      const minX = Math.min(startX, endX);
      const minY = Math.min(startY, endY);
      const maxX = Math.max(startX, endX);
      const maxY = Math.max(startY, endY);

      selectSeatsInArea(minX, minY, maxX, maxY, e.ctrlKey || e.metaKey);

      setIsAreaSelecting(false);
      setSelectionBox(null);
      return;
    }

    if (isMoving && moveStartPos && currentPoint) {
      const deltaX = currentPoint.x - moveStartPos.x;
      const deltaY = currentPoint.y - moveStartPos.y;

      if (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1) {
        moveElements(deltaX, deltaY);
      }

      setIsMoving(false);
      setMoveStartPos(null);
      setCurrentPoint(null);
      setOriginalPositions(new Map());
      return;
    }
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    const newZoom = Math.max(0.1, Math.min(3, zoom * delta));
    setZoom(newZoom);
  };

  const getCursor = () => {
    if (isDragging) return "cursor-grabbing";
    if (tool === "area-select") return "cursor-crosshair";
    if (tool === "move") return "cursor-move";
    if (tool === "draw" || tool === "multiple") return "cursor-none"; // Ocultar cursor para mostrar asiento personalizado
    return "cursor-default";
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const resizeCanvas = () => {
      canvas.width = container.clientWidth;
      canvas.height = container.clientHeight;
      drawCanvas();
    };

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    return () => window.removeEventListener("resize", resizeCanvas);
  }, [drawCanvas]);

  useEffect(() => {
    drawCanvas();
  }, [drawCanvas]);

  return (
    <div ref={containerRef} className="w-full h-full seat-canvas">
      <canvas
        ref={canvasRef}
        className={`w-full h-full ${getCursor()}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      />
    </div>
  );
}
