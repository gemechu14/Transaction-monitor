import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";

import { formatCell, type ReportSpec } from "./report-spec";

/** An on-screen look at what a report will contain: key figures, tables and notes. */
export function ReportPreview({
  spec,
  maxRows = 12,
}: {
  spec: ReportSpec;
  /** Rows shown per table; the download has them all. */
  maxRows?: number;
}) {
  return (
    <div className="space-y-5">
      <div>
        <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
          {spec.eyebrow}
        </p>
        <p className="text-sm text-muted-foreground">{spec.scope}</p>
      </div>

      {spec.keyFigures.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {spec.keyFigures.map((figure) => (
            <div key={figure.label} className="rounded-lg border border-border p-3">
              <p className="text-xs text-muted-foreground">{figure.label}</p>
              <p className="text-base font-semibold text-foreground tabular-nums">{figure.value}</p>
              {figure.detail && <p className="text-xs text-muted-foreground">{figure.detail}</p>}
            </div>
          ))}
        </div>
      )}

      {spec.tables.map((table) => (
        <section key={table.title} className="space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-sm font-semibold text-foreground">{table.title}</h4>
            {table.note && <p className="text-xs text-muted-foreground">{table.note}</p>}
          </div>
          <div className="overflow-hidden rounded-lg border border-border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  {table.columns.map((column) => (
                    <TableHead
                      key={column.header}
                      className={cn(column.kind !== "text" && "text-right")}
                    >
                      {column.header}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {table.rows.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={table.columns.length} className="text-center text-muted-foreground">
                      No rows for this period
                    </TableCell>
                  </TableRow>
                ) : (
                  table.rows.slice(0, maxRows).map((row, rowIndex) => (
                    <TableRow key={rowIndex}>
                      {table.columns.map((column, columnIndex) => (
                        <TableCell
                          key={column.header}
                          className={cn("tabular-nums", column.kind !== "text" && "text-right")}
                        >
                          {formatCell(row[columnIndex] ?? null, column)}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
          {table.rows.length > maxRows && (
            <p className="text-xs text-muted-foreground">
              Showing {maxRows} of {table.rows.length} rows. The download has them all.
            </p>
          )}
        </section>
      ))}

      {spec.notes.length > 0 && (
        <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
          {spec.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
