"use client"

import React from "react"
import { cn } from "@/lib/utils"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Card, CardContent } from "@/components/ui/card"

export interface Column<T = any> {
  key: string
  label: string
  render?: (item: T) => React.ReactNode
  className?: string
  mobileHidden?: boolean
  mobileLabel?: string
}

export interface ResponsiveTableProps<T = any> {
  data: T[]
  columns: Column<T>[]
  className?: string
  mobileCardRender?: (item: T, index: number) => React.ReactNode
  keyExtractor?: (item: T, index: number) => string
}

export function ResponsiveTable<T = any>({
  data,
  columns,
  className,
  mobileCardRender,
  keyExtractor = (_, index) => index.toString()
}: ResponsiveTableProps<T>) {
  
  const renderCell = (item: T, column: Column<T>) => {
    if (column.render) {
      return column.render(item)
    }
    return (item as any)[column.key]
  }

  if (mobileCardRender) {
    return (
      <>
        {/* Desktop Table */}
        <div className="hidden md:block">
          <Table className={className}>
            <TableHeader>
              <TableRow>
                {columns.map(column => (
                  <TableHead key={column.key} className={column.className}>
                    {column.label}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((item, index) => (
                <TableRow key={keyExtractor(item, index)}>
                  {columns.map(column => (
                    <TableCell key={column.key} className={column.className}>
                      {renderCell(item, column)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {/* Mobile Cards */}
        <div className="md:hidden space-y-3">
          {data.map((item, index) => (
            <Card key={keyExtractor(item, index)} className="touch-manipulation">
              <CardContent className="p-4">
                {mobileCardRender(item, index)}
              </CardContent>
            </Card>
          ))}
        </div>
      </>
    )
  }

  return (
    <>
      {/* Desktop Table */}
      <div className="hidden md:block overflow-x-auto">
        <Table className={className}>
          <TableHeader>
            <TableRow>
              {columns.map(column => (
                <TableHead key={column.key} className={column.className}>
                  {column.label}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((item, index) => (
              <TableRow key={keyExtractor(item, index)}>
                {columns.map(column => (
                  <TableCell key={column.key} className={column.className}>
                    {renderCell(item, column)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Mobile Card Layout */}
      <div className="md:hidden space-y-3">
        {data.map((item, index) => (
          <Card key={keyExtractor(item, index)} className="touch-manipulation">
            <CardContent className="p-4 space-y-3">
              {columns.filter(col => !col.mobileHidden).map(column => (
                <div key={column.key} className="flex justify-between items-start">
                  <span className="text-sm font-medium text-muted-foreground">
                    {column.mobileLabel || column.label}:
                  </span>
                  <span className={cn("text-sm font-medium text-right", column.className)}>
                    {renderCell(item, column)}
                  </span>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  )
}