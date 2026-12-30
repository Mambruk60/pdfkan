import { useState } from "react";
import { Table2 } from "lucide-react";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Segmented } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { extractTables, tablesToCsv, type TableBlock } from "../lib/tables";
import { tablesToXlsx } from "../lib/xlsx";
import { cx, formatBytes } from "../lib/utils";

type Fmt = "csv" | "xlsx";

export default function ExtractTablesTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [tables, setTables] = useState<TableBlock[]>([]);
  const [fmt, setFmt] = useState<Fmt>("csv");
  const [name, setName] = useState("tabel");
  const { busy, result, run, reset } = useProcessor({ id: "extract-tables", name: "Ekstrak Tabel" });

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const found = await extractTables(file.bytes);
      if (found.length === 0) throw new Error("Tidak ada tabel yang terdeteksi di PDF ini");
      setTables(found);
      const outBase = name.trim() || "tabel";
      if (fmt === "xlsx") {
        return {
          name: `${outBase}.xlsx`,
          mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
          bytes: tablesToXlsx(found),
        };
      }
      return {
        name: `${outBase}.csv`,
        mime: "text/csv",
        bytes: new TextEncoder().encode(tablesToCsv(found)),
      };
    });

  const first = tables[0];
  const totalRows = tables.reduce((n, t) => n + t.rows.length, 0);

  return (
    <ToolPage
      title="Ekstrak Tabel"
      description="Tarik baris dan kolom tabel dari PDF teks menjadi CSV. Paling akurat untuk tabel dengan kolom yang rapi."
      action={
        result ? undefined : (
          <Button className="w-full" disabled={!file} loading={busy} onClick={process}>
            Ekstrak tabel
          </Button>
        )
      }
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            meta={`${formatBytes(file.bytes.byteLength)} · deteksi dari posisi teks`}
            onRemove={() => {
              resetFile();
              reset();
              setTables([]);
            }}
          />
          <Segmented<Fmt>
            label="Format keluaran"
            value={fmt}
            onChange={setFmt}
            options={[
              { value: "csv", label: "CSV", sub: "Teks polos" },
              { value: "xlsx", label: "Excel (XLSX)", sub: "Satu sheet per tabel" },
            ]}
          />
          <Field label="Nama berkas keluaran" htmlFor="tables-name">
            <Input id="tables-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {first ? (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                {tables.length} tabel · {totalRows} baris · pratinjau tabel pertama (halaman {first.page})
              </p>
              <div className="max-h-72 overflow-auto rounded-md border border-border bg-surface">
                <table className="w-full text-left text-xs">
                  <tbody className="divide-y divide-border">
                    {first.rows.slice(0, 12).map((row, ri) => (
                      <tr key={ri}>
                        {row.map((cell, ci) => (
                          <td key={ci} className={cx("px-2.5 py-1.5 align-top", ri === 0 && "font-semibold")}>
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : null}
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
                setTables([]);
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<Table2 className="h-6 w-6" />}
          title="Pilih PDF berisi tabel"
          hint="Ketuk untuk memilih berkas lokal"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
