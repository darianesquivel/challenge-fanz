"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Download, Upload, FileText, AlertCircle, CheckCircle, History, Trash2 } from "lucide-react"
import { useSeatMapStore } from "@/hooks/use-seat-map-store"

interface ImportExportDialogProps {
  children: React.ReactNode
  mode: "import" | "export"
}

interface MapHistory {
  name: string
  timestamp: string
  rowCount: number
  seatCount: number
  data: any
}

export function ImportExportDialog({ children, mode }: ImportExportDialogProps) {
  const [open, setOpen] = useState(false)
  const [exportName, setExportName] = useState("")
  const [exportDescription, setExportDescription] = useState("")
  const [importText, setImportText] = useState("")
  const [validationResult, setValidationResult] = useState<{
    valid: boolean
    errors: string[]
    warnings: string[]
    data?: any
  } | null>(null)
  const [history, setHistory] = useState<MapHistory[]>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("seat-map-history")
      return saved ? JSON.parse(saved) : []
    }
    return []
  })

  const fileInputRef = useRef<HTMLInputElement>(null)
  const { rows, exportMap, importMap, clearMap } = useSeatMapStore()

  const saveToHistory = (data: any) => {
    const newEntry: MapHistory = {
      name: data.name || "Mapa sin nombre",
      timestamp: new Date().toISOString(),
      rowCount: data.rows?.length || 0,
      seatCount: data.rows?.reduce((total: number, row: any) => total + (row.seats?.length || 0), 0) || 0,
      data,
    }

    const updatedHistory = [newEntry, ...history.slice(0, 9)] // Keep last 10
    setHistory(updatedHistory)
    localStorage.setItem("seat-map-history", JSON.stringify(updatedHistory))
  }

  const removeFromHistory = (index: number) => {
    const updatedHistory = history.filter((_, i) => i !== index)
    setHistory(updatedHistory)
    localStorage.setItem("seat-map-history", JSON.stringify(updatedHistory))
  }

  const validateMapData = (data: any) => {
    const errors: string[] = []
    const warnings: string[] = []

    // Basic structure validation
    if (!data || typeof data !== "object") {
      errors.push("El archivo no contiene un objeto JSON válido")
      return { valid: false, errors, warnings }
    }

    // Version check
    if (!data.version) {
      warnings.push("No se especifica versión del formato")
    } else if (data.version !== "1.0") {
      warnings.push(`Versión ${data.version} puede no ser compatible`)
    }

    // Required fields
    if (!data.rows || !Array.isArray(data.rows)) {
      errors.push('Falta el campo "rows" o no es un array')
      return { valid: false, errors, warnings }
    }

    // Validate rows
    data.rows.forEach((row: any, rowIndex: number) => {
      if (!row.id) {
        errors.push(`Fila ${rowIndex + 1}: Falta ID`)
      }
      if (typeof row.x !== "number" || typeof row.y !== "number") {
        errors.push(`Fila ${rowIndex + 1}: Coordenadas inválidas`)
      }
      if (!row.label) {
        warnings.push(`Fila ${rowIndex + 1}: Sin etiqueta`)
      }
      if (!row.seats || !Array.isArray(row.seats)) {
        errors.push(`Fila ${rowIndex + 1}: Falta campo "seats" o no es un array`)
      } else {
        row.seats.forEach((seat: any, seatIndex: number) => {
          if (!seat.id) {
            errors.push(`Fila ${rowIndex + 1}, Asiento ${seatIndex + 1}: Falta ID`)
          }
          if (typeof seat.x !== "number" || typeof seat.y !== "number") {
            errors.push(`Fila ${rowIndex + 1}, Asiento ${seatIndex + 1}: Coordenadas inválidas`)
          }
          if (!seat.label) {
            warnings.push(`Fila ${rowIndex + 1}, Asiento ${seatIndex + 1}: Sin etiqueta`)
          }
        })
      }
    })

    // Statistics
    const totalSeats = data.rows.reduce((total: number, row: any) => total + (row.seats?.length || 0), 0)

    if (totalSeats === 0) {
      warnings.push("El mapa no contiene asientos")
    }

    if (data.rows.length === 0) {
      warnings.push("El mapa no contiene filas")
    }

    return {
      valid: errors.length === 0,
      errors,
      warnings,
      data: errors.length === 0 ? data : undefined,
    }
  }

  const handleExport = () => {
    if (!exportName.trim()) {
      alert("Por favor ingrese un nombre para el mapa")
      return
    }

    const data = {
      name: exportName.trim(),
      description: exportDescription.trim(),
      version: "1.0",
      created: new Date().toISOString(),
      rows,
      metadata: {
        totalRows: rows.length,
        totalSeats: rows.reduce((total, row) => total + row.seats.length, 0),
        creator: "Seat Map Editor v1.0",
      },
    }

    saveToHistory(data)
    exportMap(exportName.trim())
    setOpen(false)
    setExportName("")
    setExportDescription("")
  }

  const handleFileImport = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onload = (e) => {
        const text = e.target?.result as string
        setImportText(text)
        try {
          const data = JSON.parse(text)
          const result = validateMapData(data)
          setValidationResult(result)
        } catch (error) {
          setValidationResult({
            valid: false,
            errors: ["Error al parsear JSON: " + (error as Error).message],
            warnings: [],
          })
        }
      }
      reader.readAsText(file)
    }
  }

  const handleTextImport = () => {
    if (!importText.trim()) {
      setValidationResult({
        valid: false,
        errors: ["Por favor ingrese o seleccione datos JSON"],
        warnings: [],
      })
      return
    }

    try {
      const data = JSON.parse(importText)
      const result = validateMapData(data)
      setValidationResult(result)
    } catch (error) {
      setValidationResult({
        valid: false,
        errors: ["Error al parsear JSON: " + (error as Error).message],
        warnings: [],
      })
    }
  }

  const handleImportConfirm = () => {
    if (validationResult?.valid && validationResult.data) {
      const confirmMessage =
        rows.length > 0
          ? "¿Está seguro de reemplazar el mapa actual? Se perderán todos los cambios no guardados."
          : "¿Está seguro de importar este mapa?"

      if (window.confirm(confirmMessage)) {
        importMap(validationResult.data)
        saveToHistory(validationResult.data)
        setOpen(false)
        setImportText("")
        setValidationResult(null)
      }
    }
  }

  const loadFromHistory = (historyItem: MapHistory) => {
    const confirmMessage =
      rows.length > 0 ? "¿Está seguro de reemplazar el mapa actual?" : "¿Está seguro de cargar este mapa?"

    if (window.confirm(confirmMessage)) {
      importMap(historyItem.data)
      setOpen(false)
    }
  }

  const formatDate = (isoString: string) => {
    return new Date(isoString).toLocaleString("es-ES", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {mode === "export" ? (
              <>
                <Download className="w-5 h-5" />
                Exportar Mapa
              </>
            ) : (
              <>
                <Upload className="w-5 h-5" />
                Importar Mapa
              </>
            )}
          </DialogTitle>
        </DialogHeader>

        {mode === "export" ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Estadísticas del Mapa</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Filas:</span>
                    <Badge variant="outline">{rows.length}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Asientos:</span>
                    <Badge variant="outline">{rows.reduce((total, row) => total + row.seats.length, 0)}</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Promedio por fila:</span>
                    <Badge variant="outline">
                      {rows.length > 0
                        ? Math.round(rows.reduce((total, row) => total + row.seats.length, 0) / rows.length)
                        : 0}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm">Información de Exportación</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="export-name">Nombre del mapa *</Label>
                    <Input
                      id="export-name"
                      value={exportName}
                      onChange={(e) => setExportName(e.target.value)}
                      placeholder="Mi mapa de asientos"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="export-description">Descripción (opcional)</Label>
                    <Textarea
                      id="export-description"
                      value={exportDescription}
                      onChange={(e) => setExportDescription(e.target.value)}
                      placeholder="Descripción del mapa..."
                      rows={3}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <Button onClick={handleExport} className="w-full" disabled={!exportName.trim()}>
              <Download className="w-4 h-4 mr-2" />
              Exportar Mapa JSON
            </Button>
          </div>
        ) : (
          <Tabs defaultValue="file" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="file">Archivo</TabsTrigger>
              <TabsTrigger value="text">Texto JSON</TabsTrigger>
              <TabsTrigger value="history">Historial</TabsTrigger>
            </TabsList>

            <TabsContent value="file" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Seleccionar Archivo JSON</CardTitle>
                </CardHeader>
                <CardContent>
                  <Button variant="outline" onClick={() => fileInputRef.current?.click()} className="w-full">
                    <FileText className="w-4 h-4 mr-2" />
                    Seleccionar archivo JSON
                  </Button>
                  <input ref={fileInputRef} type="file" accept=".json" onChange={handleFileImport} className="hidden" />
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="text" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Pegar JSON</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Textarea
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                    placeholder="Pegue aquí el contenido JSON del mapa..."
                    rows={10}
                    className="font-mono text-sm"
                  />
                  <Button onClick={handleTextImport} variant="outline" className="w-full bg-transparent">
                    Validar JSON
                  </Button>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    <History className="w-4 h-4" />
                    Mapas Recientes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {history.length === 0 ? (
                    <div className="text-center text-muted-foreground py-8">No hay mapas en el historial</div>
                  ) : (
                    <div className="space-y-2">
                      {history.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 border border-border rounded-lg hover:bg-accent/50 transition-colors"
                        >
                          <div className="flex-1">
                            <div className="font-medium">{item.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {formatDate(item.timestamp)} • {item.rowCount} filas • {item.seatCount} asientos
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm" onClick={() => loadFromHistory(item)}>
                              Cargar
                            </Button>
                            <Button variant="outline" size="sm" onClick={() => removeFromHistory(index)}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Validation Results */}
            {validationResult && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm flex items-center gap-2">
                    {validationResult.valid ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-500" />
                    )}
                    Resultado de Validación
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {validationResult.errors.length > 0 && (
                    <Alert variant="destructive">
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <div className="font-medium mb-2">Errores encontrados:</div>
                        <ul className="list-disc list-inside space-y-1">
                          {validationResult.errors.map((error, index) => (
                            <li key={index} className="text-sm">
                              {error}
                            </li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  {validationResult.warnings.length > 0 && (
                    <Alert>
                      <AlertCircle className="h-4 w-4" />
                      <AlertDescription>
                        <div className="font-medium mb-2">Advertencias:</div>
                        <ul className="list-disc list-inside space-y-1">
                          {validationResult.warnings.map((warning, index) => (
                            <li key={index} className="text-sm">
                              {warning}
                            </li>
                          ))}
                        </ul>
                      </AlertDescription>
                    </Alert>
                  )}

                  {validationResult.valid && validationResult.data && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <div className="text-sm font-medium">Nombre:</div>
                        <div className="text-sm text-muted-foreground">
                          {validationResult.data.name || "Sin nombre"}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-medium">Versión:</div>
                        <div className="text-sm text-muted-foreground">
                          {validationResult.data.version || "No especificada"}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm font-medium">Filas:</div>
                        <div className="text-sm text-muted-foreground">{validationResult.data.rows?.length || 0}</div>
                      </div>
                      <div>
                        <div className="text-sm font-medium">Asientos:</div>
                        <div className="text-sm text-muted-foreground">
                          {validationResult.data.rows?.reduce(
                            (total: number, row: any) => total + (row.seats?.length || 0),
                            0,
                          ) || 0}
                        </div>
                      </div>
                    </div>
                  )}

                  {validationResult.valid && (
                    <Button onClick={handleImportConfirm} className="w-full">
                      <Upload className="w-4 h-4 mr-2" />
                      Importar Mapa
                    </Button>
                  )}
                </CardContent>
              </Card>
            )}
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  )
}
