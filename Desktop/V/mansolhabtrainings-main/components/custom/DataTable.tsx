"use client";

import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  SortingState,
  getSortedRowModel,
  ColumnFiltersState,
  getFilteredRowModel,
  useReactTable,
} from "@tanstack/react-table";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, ChevronLeft, ChevronRight, Database, Filter } from "lucide-react";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface DataTableProps<TData, TValue> {
  columns: ColumnDef<TData, TValue>[];
  data: TData[];
  searchPlaceholder?: string;
  searchColumn?: string;
}

export function DataTable<TData, TValue>({
  columns,
  data,
  searchColumn = "title",
}: DataTableProps<TData, TValue>) {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [columnFilters, setColumnFilters] = useState<ColumnFiltersState>([]);

  const table = useReactTable({
    data,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onSortingChange: setSorting,
    getSortedRowModel: getSortedRowModel(),
    onColumnFiltersChange: setColumnFilters,
    getFilteredRowModel: getFilteredRowModel(),
    state: {
      sorting,
      columnFilters,
    },
  });

  const totalRows = table.getFilteredRowModel().rows.length;
  const currentPage = table.getState().pagination.pageIndex + 1;
  const totalPages = table.getPageCount();
  const pageSize = table.getState().pagination.pageSize;
  const startRow = table.getState().pagination.pageIndex * pageSize + 1;
  const endRow = Math.min(startRow + pageSize - 1, totalRows);

  return (
    <div className="space-y-2 xs:space-y-4 sm:space-y-6">
      {/* Header Section */}
      <div className="flex flex-col gap-1.5 xs:gap-2 sm:gap-3 md:gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2 md:gap-3">
          <div className="w-5 h-5 xs:w-6 xs:h-6 sm:w-8 sm:h-8 md:w-10 md:h-10 rounded xs:rounded-md sm:rounded-lg md:rounded-xl bg-gradient-to-r from-blue-500 to-indigo-500 flex items-center justify-center shadow-lg">
            <Database className="h-2.5 w-2.5 xs:h-3 xs:w-3 sm:h-4 sm:w-4 md:h-5 md:w-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-xs xs:text-sm sm:text-base md:text-lg font-semibold text-slate-800 leading-tight">Data Management</h3>
            <p className="text-xs text-slate-500 leading-tight">
              {totalRows} {totalRows === 1 ? 'record' : 'records'} found
            </p>
          </div>
        </div>

        {/* Search Section */}
        <div className="relative w-full sm:w-auto">
          <Search className="absolute left-1 xs:left-1.5 sm:left-2 top-1/2 transform -translate-y-1/2 h-2 w-2 xs:h-2.5 xs:w-2.5 sm:h-3 sm:w-3 md:h-4 md:w-4 text-slate-400" />
          <Input
            placeholder="Filter..."
            value={(table.getColumn(searchColumn)?.getFilterValue() as string) ?? ""}
            onChange={(event) =>
              table.getColumn(searchColumn)?.setFilterValue(event.target.value)
            }
            className={cn(
              "pl-5 xs:pl-6 sm:pl-7 md:pl-8 pr-1 xs:pr-1.5 sm:pr-2 md:pr-3 h-6 xs:h-7 sm:h-8 md:h-9 w-full sm:w-48 md:w-56 text-xs leading-tight",
              "bg-gradient-to-r from-slate-50 to-blue-50/30",
              "border border-slate-200/60",
              "hover:border-blue-300/60 hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-indigo-50/30",
              "focus:border-blue-500/60 focus:ring-1 focus:ring-blue-100/50",
              "transition-all duration-200 ease-in-out",
              "shadow-sm hover:shadow-md",
              "rounded xs:rounded-md sm:rounded-lg"
            )}
          />
          {(table.getColumn(searchColumn)?.getFilterValue() as string) && (
            <div className="absolute right-1 xs:right-1.5 sm:right-2 top-1/2 transform -translate-y-1/2">
              <div className="w-0.5 h-0.5 xs:w-1 xs:h-1 sm:w-1.5 sm:h-1.5 rounded-full bg-gradient-to-r from-blue-500 to-indigo-500" />
            </div>
          )}
        </div>
      </div>

      {/* Table Section */}
      <div className={cn(
        "rounded-lg xs:rounded-xl sm:rounded-2xl border border-slate-200/60 overflow-hidden",
        "bg-white/80 backdrop-blur-sm shadow-md xs:shadow-lg sm:shadow-xl",
        "transition-all duration-300 hover:shadow-lg xs:hover:shadow-xl sm:hover:shadow-2xl"
      )}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              {table.getHeaderGroups().map((headerGroup) => (
                <TableRow
                  key={headerGroup.id}
                  className="bg-gradient-to-r from-slate-50 to-blue-50/30 border-b border-slate-100 hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-indigo-50/30"
                >
                  {headerGroup.headers.map((header) => {
                    return (
                      <TableHead
                        key={header.id}
                        className="text-slate-700 font-semibold py-1.5 px-2 xs:py-2 xs:px-3 sm:py-3 sm:px-4 md:py-4 md:px-6 text-xs tracking-wide whitespace-nowrap"
                      >
                        {header.isPlaceholder
                          ? null
                          : flexRender(
                            header.column.columnDef.header,
                            header.getContext()
                          )}
                      </TableHead>
                    );
                  })}
                </TableRow>
              ))}
            </TableHeader>
            <TableBody>
              {table.getRowModel().rows?.length ? (
                table.getRowModel().rows.map((row, index) => (
                  <TableRow
                    key={row.id}
                    data-state={row.getIsSelected() && "selected"}
                    className={cn(
                      "border-b border-slate-100/60 transition-all duration-200",
                      "hover:bg-gradient-to-r hover:from-blue-50/30 hover:to-indigo-50/20",
                      "hover:border-blue-200/40",
                      index % 2 === 0 ? "bg-white" : "bg-slate-50/30"
                    )}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        className="py-1 px-1.5 xs:py-1.5 xs:px-2 sm:py-2 sm:px-3 md:py-3 md:px-4 lg:py-4 lg:px-6 text-xs font-medium text-slate-700 leading-tight"
                      >
                        <div className="max-w-[80px] xs:max-w-[120px] sm:max-w-[200px] md:max-w-none">
                          {flexRender(
                            cell.column.columnDef.cell,
                            cell.getContext()
                          )}
                        </div>
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-20 xs:h-24 sm:h-32 text-center"
                  >
                    <div className="flex flex-col items-center gap-1.5 xs:gap-2 sm:gap-3">
                      <div className="w-10 h-10 xs:w-12 xs:h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-r from-slate-100 to-blue-100 flex items-center justify-center">
                        <Database className="h-4 w-4 xs:h-5 xs:w-5 sm:h-7 sm:w-7 text-slate-400" />
                      </div>
                      <div>
                        <p className="text-slate-600 font-medium text-sm xs:text-base sm:text-lg">No results found</p>
                        <p className="text-slate-400 text-xs mt-1">Try adjusting your search criteria</p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination Section */}
      <div className="flex flex-col gap-2 xs:gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between pt-1 xs:pt-2">
        {/* Results Info */}
        <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2 text-xs text-slate-600 order-2 sm:order-1">
          <Filter className="h-2.5 w-2.5 xs:h-3 xs:w-3 sm:h-4 sm:w-4" />
          <span className="leading-tight">
            <span className="hidden sm:inline">Showing </span>
            {totalRows > 0 ? startRow : 0} to {totalRows > 0 ? endRow : 0} of {totalRows}
            <span className="hidden sm:inline"> results</span>
          </span>
        </div>

        {/* Pagination Controls */}
        <div className="flex flex-col xs:flex-row items-center gap-1.5 xs:gap-2 sm:gap-3 order-1 sm:order-2">
          <div className="flex items-center gap-1 text-xs text-slate-600">
            <span>Page {totalPages > 0 ? currentPage : 0} of {totalPages}</span>
          </div>

          <div className="flex items-center gap-1 xs:gap-1.5 sm:gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              className={cn(
                "h-6 px-1.5 xs:h-7 xs:px-2 sm:h-8 sm:px-2.5 md:h-9 md:px-3 rounded xs:rounded-md sm:rounded-lg border border-slate-200/60 text-xs",
                "bg-gradient-to-r from-slate-50 to-blue-50/30",
                "hover:border-blue-300/60 hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-indigo-50/30",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                "transition-all duration-200 shadow-sm hover:shadow-md",
                "text-slate-700 font-medium"
              )}
            >
              <ChevronLeft className="h-2.5 w-2.5 xs:h-3 xs:w-3 sm:h-4 sm:w-4 mr-0.5" />
              <span className="hidden sm:inline">Previous</span>
              <span className="sm:hidden">Prev</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              className={cn(
                "h-6 px-1.5 xs:h-7 xs:px-2 sm:h-8 sm:px-2.5 md:h-9 md:px-3 rounded xs:rounded-md sm:rounded-lg border border-slate-200/60 text-xs",
                "bg-gradient-to-r from-slate-50 to-blue-50/30",
                "hover:border-blue-300/60 hover:bg-gradient-to-r hover:from-blue-50/40 hover:to-indigo-50/30",
                "disabled:opacity-50 disabled:cursor-not-allowed",
                "transition-all duration-200 shadow-sm hover:shadow-md",
                "text-slate-700 font-medium"
              )}
            >
              <span className="hidden sm:inline">Next</span>
              <span className="sm:hidden">Next</span>
              <ChevronRight className="h-2.5 w-2.5 xs:h-3 xs:w-3 sm:h-4 sm:w-4 ml-0.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
