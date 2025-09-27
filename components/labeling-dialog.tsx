"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tag, Wand2 } from "lucide-react"
import { useSeatMapStore } from "@/hooks/use-seat-map-store"

interface LabelingDialogProps {
  children: React.ReactNode
}

export function LabelingDialog({ children }: LabelingDialogProps) {
  const [open, setOpen] = useState(false)
  const [activeTab, setActiveTab] = useState("rows")

  // Row labeling state
  const [rowPattern, setRowPattern] = useState("sequential")
  const [rowPrefix, setRowPrefix] = useState("Fila")
  const [rowStart, setRowStart] = useState(1)
  const [rowSuffix, setRowSuffix] = useState("")
  const [rowCustomPattern, setRowCustomPattern] = useState("")

  // Seat labeling state
  const [seatPattern, setSeatPattern] = useState("sequential")
  const [seatPrefix, setSeatPrefix] = useState("")
  const [seatStart, setSeatStart] = useState(1)
  const [seatSuffix, setSeatSuffix] = useState("")
  const [seatCustomPattern, setSeatCustomPattern] = useState("")
  const [seatDirection, setSeatDirection] = useState("left-to-right")

  const { rows, selectedSeats, selectedRows, batchLabelRows, batchLabelSeats, updateRowLabel, updateSeatLabel } =
    useSeatMapStore()

  const selectedRowsData = rows.filter((row) => selectedRows.includes(row.id))
  const selectedSeatsData = selectedSeats
    .map((sel) => {
      const row = rows.find((r) => r.id === sel.rowId)
      const seat = row?.seats.find((s) => s.id === sel.seatId)
      return { row, seat, selection: sel }
    })
    .filter((item) => item.row && item.seat)

  const generateRowLabels = () => {
    const labels: string[] = []

    switch (rowPattern) {
      case "sequential":
        for (let i = 0; i < selectedRows.length; i++) {
          labels.push(`${rowPrefix} ${rowStart + i}${rowSuffix}`)
        }
        break
      case "alphabetic":
        for (let i = 0; i < selectedRows.length; i++) {
          const letter = String.fromCharCode(65 + (i % 26))
          labels.push(`${rowPrefix}${letter}${rowSuffix}`)
        }
        break
      case "roman":
        for (let i = 0; i < selectedRows.length; i++) {
          const roman = toRoman(rowStart + i)
          labels.push(`${rowPrefix}${roman}${rowSuffix}`)
        }
        break
      case "custom":
        const parts = rowCustomPattern.split(",").map((p) => p.trim())
        for (let i = 0; i < selectedRows.length; i++) {
          labels.push(parts[i % parts.length] || `${rowPrefix} ${i + 1}`)
        }
        break
    }

    return labels
  }

  const generateSeatLabels = () => {
    const labels: string[] = []

    switch (seatPattern) {
      case "sequential":
        for (let i = 0; i < selectedSeats.length; i++) {
          labels.push(`${seatPrefix}${seatStart + i}${seatSuffix}`)
        }
        break
      case "alphabetic":
        for (let i = 0; i < selectedSeats.length; i++) {
          const letter = String.fromCharCode(65 + (i % 26))
          labels.push(`${seatPrefix}${letter}${seatSuffix}`)
        }
        break
      case "per-row":
        // Group seats by row and label within each row
        const seatsByRow = new Map<string, typeof selectedSeatsData>()
        selectedSeatsData.forEach((item) => {
          const rowId = item.selection.rowId
          if (!seatsByRow.has(rowId)) {
            seatsByRow.set(rowId, [])
          }
          seatsByRow.get(rowId)!.push(item)
        })

        seatsByRow.forEach((rowSeats) => {
          // Sort seats by position within row
          rowSeats.sort((a, b) => {
            if (seatDirection === "left-to-right") {
              return a.seat!.x - b.seat!.x
            } else {
              return b.seat!.x - a.seat!.x
            }
          })

          rowSeats.forEach((item, index) => {
            if (seatPattern === "per-row") {
              const letter = String.fromCharCode(65 + index)
              labels.push(`${seatPrefix}${letter}${seatSuffix}`)
            }
          })
        })
        break
      case "custom":
        const parts = seatCustomPattern.split(",").map((p) => p.trim())
        for (let i = 0; i < selectedSeats.length; i++) {
          labels.push(parts[i % parts.length] || `${seatPrefix}${i + 1}`)
        }
        break
    }

    return labels
  }

  const applyRowLabeling = () => {
    const labels = generateRowLabels()
    selectedRows.forEach((rowId, index) => {
      if (labels[index]) {
        updateRowLabel(rowId, labels[index])
      }
    })
    setOpen(false)
  }

  const applySeatLabeling = () => {
    const labels = generateSeatLabels()

    if (seatPattern === "per-row") {
      // Special handling for per-row labeling
      const seatsByRow = new Map<string, typeof selectedSeatsData>()
      selectedSeatsData.forEach((item) => {
        const rowId = item.selection.rowId
        if (!seatsByRow.has(rowId)) {
          seatsByRow.set(rowId, [])
        }
        seatsByRow.get(rowId)!.push(item)
      })

      seatsByRow.forEach((rowSeats) => {
        rowSeats.sort((a, b) => {
          if (seatDirection === "left-to-right") {
            return a.seat!.x - b.seat!.x
          } else {
            return b.seat!.x - a.seat!.x
          }
        })

        rowSeats.forEach((item, index) => {
          const letter = String.fromCharCode(65 + index)
          updateSeatLabel(item.selection.rowId, item.selection.seatId, `${seatPrefix}${letter}${seatSuffix}`)
        })
      })
    } else {
      selectedSeats.forEach((selection, index) => {
        if (labels[index]) {
          updateSeatLabel(selection.rowId, selection.seatId, labels[index])
        }
      })
    }

    setOpen(false)
  }

  const toRoman = (num: number): string => {
    const values = [1000, 900, 500, 400, 100, 90, 50, 40, 10, 9, 5, 4, 1]
    const symbols = ["M", "CM", "D", "CD", "C", "XC", "L", "XL", "X", "IX", "V", "IV", "I"]
    let result = ""

    for (let i = 0; i < values.length; i++) {
      while (num >= values[i]) {
        result += symbols[i]
        num -= values[i]
      }
    }

    return result
  }

  const presetTemplates = [
    {
      name: "Teatro Clásico",
      rowPattern: "alphabetic",
      rowPrefix: "Fila ",
      seatPattern: "sequential",
      seatPrefix: "",
      seatStart: 1,
    },
    {
      name: "Cine Moderno",
      rowPattern: "alphabetic",
      rowPrefix: "",
      seatPattern: "sequential",
      seatPrefix: "",
      seatStart: 1,
    },
    {
      name: "Auditorio",
      rowPattern: "sequential",
      rowPrefix: "Fila ",
      seatPattern: "per-row",
      seatPrefix: "",
      seatStart: 1,
    },
    {
      name: "Estadio",
      rowPattern: "sequential",
      rowPrefix: "Sección ",
      seatPattern: "sequential",
      seatPrefix: "A",
      seatStart: 1,
    },
  ]

  const applyTemplate = (template: (typeof presetTemplates)[0]) => {
    setRowPattern(template.rowPattern)
    setRowPrefix(template.rowPrefix)
    setSeatPattern(template.seatPattern)
    setSeatPrefix(template.seatPrefix)
    setSeatStart(template.seatStart)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Wand2 className="w-5 h-5" />
            Etiquetado Avanzado
          </DialogTitle>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="templates">Plantillas</TabsTrigger>
            <TabsTrigger value="rows">Filas ({selectedRows.length})</TabsTrigger>
            <TabsTrigger value="seats">Asientos ({selectedSeats.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="templates" className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              {presetTemplates.map((template, index) => (
                <Card
                  key={index}
                  className="cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => applyTemplate(template)}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm">{template.name}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-1">
                    <div className="text-xs text-muted-foreground">
                      Filas: {template.rowPattern} ({template.rowPrefix})
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Asientos: {template.seatPattern} ({template.seatPrefix})
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="rows" className="space-y-4">
            {selectedRows.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">Seleccione filas para etiquetar</div>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Patrón de Etiquetado</Label>
                    <Select value={rowPattern} onValueChange={setRowPattern}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sequential">Secuencial (1, 2, 3...)</SelectItem>
                        <SelectItem value="alphabetic">Alfabético (A, B, C...)</SelectItem>
                        <SelectItem value="roman">Romano (I, II, III...)</SelectItem>
                        <SelectItem value="custom">Personalizado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Prefijo</Label>
                      <Input value={rowPrefix} onChange={(e) => setRowPrefix(e.target.value)} placeholder="Fila" />
                    </div>
                    <div className="space-y-2">
                      <Label>Sufijo</Label>
                      <Input value={rowSuffix} onChange={(e) => setRowSuffix(e.target.value)} placeholder="Opcional" />
                    </div>
                  </div>

                  {rowPattern === "sequential" && (
                    <div className="space-y-2">
                      <Label>Número inicial</Label>
                      <Input
                        type="number"
                        value={rowStart}
                        onChange={(e) => setRowStart(Number.parseInt(e.target.value) || 1)}
                      />
                    </div>
                  )}

                  {rowPattern === "custom" && (
                    <div className="space-y-2">
                      <Label>Etiquetas personalizadas (separadas por comas)</Label>
                      <Input
                        value={rowCustomPattern}
                        onChange={(e) => setRowCustomPattern(e.target.value)}
                        placeholder="VIP, Premium, General"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Vista previa</Label>
                    <div className="flex flex-wrap gap-1">
                      {generateRowLabels()
                        .slice(0, 10)
                        .map((label, index) => (
                          <Badge key={index} variant="outline">
                            {label}
                          </Badge>
                        ))}
                      {selectedRows.length > 10 && <Badge variant="outline">+{selectedRows.length - 10} más</Badge>}
                    </div>
                  </div>
                </div>

                <Button onClick={applyRowLabeling} className="w-full">
                  <Tag className="w-4 h-4 mr-2" />
                  Aplicar Etiquetas a Filas
                </Button>
              </>
            )}
          </TabsContent>

          <TabsContent value="seats" className="space-y-4">
            {selectedSeats.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">Seleccione asientos para etiquetar</div>
            ) : (
              <>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Patrón de Etiquetado</Label>
                    <Select value={seatPattern} onValueChange={setSeatPattern}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sequential">Secuencial (1, 2, 3...)</SelectItem>
                        <SelectItem value="alphabetic">Alfabético (A, B, C...)</SelectItem>
                        <SelectItem value="per-row">Por fila (A, B, C... en cada fila)</SelectItem>
                        <SelectItem value="custom">Personalizado</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Prefijo</Label>
                      <Input
                        value={seatPrefix}
                        onChange={(e) => setSeatPrefix(e.target.value)}
                        placeholder="Opcional"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Sufijo</Label>
                      <Input
                        value={seatSuffix}
                        onChange={(e) => setSeatSuffix(e.target.value)}
                        placeholder="Opcional"
                      />
                    </div>
                  </div>

                  {(seatPattern === "sequential" || seatPattern === "per-row") && (
                    <div className="space-y-2">
                      <Label>Número inicial</Label>
                      <Input
                        type="number"
                        value={seatStart}
                        onChange={(e) => setSeatStart(Number.parseInt(e.target.value) || 1)}
                      />
                    </div>
                  )}

                  {seatPattern === "per-row" && (
                    <div className="space-y-2">
                      <Label>Dirección</Label>
                      <Select value={seatDirection} onValueChange={setSeatDirection}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="left-to-right">Izquierda a derecha</SelectItem>
                          <SelectItem value="right-to-left">Derecha a izquierda</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {seatPattern === "custom" && (
                    <div className="space-y-2">
                      <Label>Etiquetas personalizadas (separadas por comas)</Label>
                      <Input
                        value={seatCustomPattern}
                        onChange={(e) => setSeatCustomPattern(e.target.value)}
                        placeholder="VIP1, VIP2, Premium1"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Vista previa</Label>
                    <div className="flex flex-wrap gap-1">
                      {generateSeatLabels()
                        .slice(0, 15)
                        .map((label, index) => (
                          <Badge key={index} variant="outline">
                            {label}
                          </Badge>
                        ))}
                      {selectedSeats.length > 15 && <Badge variant="outline">+{selectedSeats.length - 15} más</Badge>}
                    </div>
                  </div>
                </div>

                <Button onClick={applySeatLabeling} className="w-full">
                  <Tag className="w-4 h-4 mr-2" />
                  Aplicar Etiquetas a Asientos
                </Button>
              </>
            )}
          </TabsContent>
        </Tabs>
      </DialogContent>
    </Dialog>
  )
}
