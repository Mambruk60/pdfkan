import { useEffect, useState } from "react";
import { TextCursorInput } from "lucide-react";
import {
  PDFButton,
  PDFCheckBox,
  PDFDropdown,
  PDFOptionList,
  PDFRadioGroup,
  PDFSignature,
  PDFTextField,
} from "@cantoo/pdf-lib";
import { Dropzone } from "../components/Dropzone";
import { Button, Field, Input, Select, Skeleton } from "../components/ui";
import { FileCard, ResultCard, ToolPage, useSingleFile } from "./shared";
import { useProcessor } from "./useProcessor";
import { loadPdf } from "../lib/pdf";
import { baseName, cx } from "../lib/utils";

type Descriptor =
  | { name: string; kind: "text"; multiline: boolean; maxLength?: number; readOnly: boolean }
  | { name: string; kind: "checkbox"; readOnly: boolean }
  | { name: string; kind: "dropdown"; options: string[]; multi: boolean; readOnly: boolean }
  | { name: string; kind: "radio"; options: string[]; readOnly: boolean }
  | { name: string; kind: "optionlist"; options: string[]; multi: boolean; readOnly: boolean }
  | { name: string; kind: "unsupported"; note: string; readOnly: true };

type FieldValue = string | boolean | string[];

const multiSelectClass =
  "w-full rounded-md border border-border bg-surface px-2 py-2 text-sm text-text focus:outline-2 focus:outline-focus";

export default function FillFormTool() {
  const { file, onFiles, reset: resetFile } = useSingleFile();
  const [descriptors, setDescriptors] = useState<Descriptor[]>([]);
  const [values, setValues] = useState<Record<string, FieldValue>>({});
  const [hasXfa, setHasXfa] = useState(false);
  const [formNote, setFormNote] = useState<string | null>(null);
  const [loadingForm, setLoadingForm] = useState(false);
  const [flatten, setFlatten] = useState(false);
  const [name, setName] = useState("filled");
  const { busy, result, run, reset } = useProcessor({ id: "fill-form", name: "Isi Formulir PDF" });

  useEffect(() => {
    let alive = true;
    if (!file) {
      setDescriptors([]);
      setValues({});
      setHasXfa(false);
      setFormNote(null);
      setLoadingForm(false);
      return;
    }
    setName(`${baseName(file.name)}-filled`);
    setLoadingForm(true);
    setFormNote(null);
    (async () => {
      const doc = await loadPdf(file.bytes);
      const form = doc.getForm();
      const descs: Descriptor[] = [];
      const init: Record<string, FieldValue> = {};
      for (const field of form.getFields()) {
        const fieldName = field.getName();
        const readOnly = field.isReadOnly();
        if (field instanceof PDFTextField) {
          descs.push({
            name: fieldName,
            kind: "text",
            multiline: field.isMultiline(),
            maxLength: field.getMaxLength(),
            readOnly,
          });
          init[fieldName] = field.getText() ?? "";
        } else if (field instanceof PDFCheckBox) {
          descs.push({ name: fieldName, kind: "checkbox", readOnly });
          init[fieldName] = field.isChecked();
        } else if (field instanceof PDFDropdown) {
          descs.push({
            name: fieldName,
            kind: "dropdown",
            options: field.getOptions(),
            multi: field.isMultiselect(),
            readOnly,
          });
          init[fieldName] = field.getSelected();
        } else if (field instanceof PDFRadioGroup) {
          descs.push({ name: fieldName, kind: "radio", options: field.getOptions(), readOnly });
          init[fieldName] = field.getSelected() ?? "";
        } else if (field instanceof PDFOptionList) {
          descs.push({
            name: fieldName,
            kind: "optionlist",
            options: field.getOptions(),
            multi: field.isMultiselect(),
            readOnly,
          });
          init[fieldName] = field.getSelected();
        } else if (field instanceof PDFSignature) {
          descs.push({
            name: fieldName,
            kind: "unsupported",
            note: "Tanda tangan - gunakan alat Tanda Tangan",
            readOnly: true,
          });
          init[fieldName] = "";
        } else if (field instanceof PDFButton) {
          descs.push({
            name: fieldName,
            kind: "unsupported",
            note: "Tombol - tidak dapat diisi di sini",
            readOnly: true,
          });
          init[fieldName] = "";
        } else {
          descs.push({
            name: fieldName,
            kind: "unsupported",
            note: "Jenis kolom tidak didukung",
            readOnly: true,
          });
          init[fieldName] = "";
        }
      }
      if (!alive) return;
      setDescriptors(descs);
      setValues(init);
      setHasXfa(form.hasXFA());
      setLoadingForm(false);
    })().catch((e) => {
      if (!alive) return;
      setFormNote(e instanceof Error ? e.message : "Gagal membaca formulir");
      setDescriptors([]);
      setValues({});
      setLoadingForm(false);
    });
    return () => {
      alive = false;
    };
  }, [file]);

  const setValue = (fieldName: string, value: FieldValue) =>
    setValues((prev) => ({ ...prev, [fieldName]: value }));

  const editable = descriptors.some((d) => d.kind !== "unsupported" && !d.readOnly);

  const process = () =>
    run(async () => {
      if (!file) throw new Error("Pilih PDF dulu");
      const doc = await loadPdf(file.bytes);
      const form = doc.getForm();
      for (const d of descriptors) {
        if (d.kind === "unsupported" || d.readOnly) continue;
        const field = form.getFieldMaybe(d.name);
        if (!field) continue;
        const v = values[d.name];
        try {
          if (d.kind === "text" && field instanceof PDFTextField) {
            const text = typeof v === "string" ? v : "";
            if (d.maxLength !== undefined && text.length > d.maxLength) {
              throw new Error(`maksimal ${d.maxLength} karakter`);
            }
            field.setText(text ? text : undefined);
          } else if (d.kind === "checkbox" && field instanceof PDFCheckBox) {
            if (v === true) field.check();
            else field.uncheck();
          } else if (d.kind === "dropdown" && field instanceof PDFDropdown) {
            field.clear();
            const sel = Array.isArray(v) ? v : [];
            if (sel.length > 0) field.select(d.multi ? sel : sel[0]);
          } else if (d.kind === "radio" && field instanceof PDFRadioGroup) {
            const sel = typeof v === "string" ? v : "";
            if (sel) field.select(sel);
            else field.clear();
          } else if (d.kind === "optionlist" && field instanceof PDFOptionList) {
            field.clear();
            const sel = Array.isArray(v) ? v : [];
            if (sel.length > 0) field.select(d.multi ? sel : sel[0]);
          }
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          throw new Error(`Gagal mengisi "${d.name}": ${msg}`);
        }
      }
      if (flatten) {
        try {
          form.flatten({ updateFieldAppearances: true });
        } catch (e) {
          throw new Error(
            e instanceof Error ? `Gagal meratakan formulir: ${e.message}` : "Gagal meratakan formulir"
          );
        }
      }
      return {
        name: `${name.trim() || `${baseName(file.name)}-filled`}.pdf`,
        mime: "application/pdf",
        bytes: await doc.save(),
      };
    });

  return (
    <ToolPage
      title="Isi Formulir PDF"
      description="Isi kolom formulir interaktif langsung di perangkatmu, lalu simpan tetap bisa diedit atau diratakan."
      action={result ? undefined : (
        <Button className="w-full" disabled={!file || loadingForm || !editable} loading={busy} onClick={process}>
          Simpan formulir
        </Button>
      )}
    >
      {file ? (
        <>
          <FileCard
            name={file.name}
            meta={!loadingForm && descriptors.length > 0 ? `${descriptors.length} kolom formulir` : undefined}
            onRemove={() => {
              resetFile();
              reset();
            }}
          />
          {loadingForm ? (
            <div className="space-y-3" role="status" aria-label="Membaca formulir">
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-full" />
              <Skeleton className="h-11 w-2/3" />
            </div>
          ) : descriptors.length === 0 ? (
            <div className="rounded-lg border border-border bg-surface px-4 py-6 text-center text-sm text-muted">
              {formNote ?? "PDF ini tidak punya formulir interaktif yang bisa diisi."}
            </div>
          ) : (
            <>
              {hasXfa ? (
                <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-xs text-warning">
                  PDF ini memakai formulir XFA. Kolom yang terbaca mungkin hanya sebagian.
                </p>
              ) : null}
              {descriptors.map((d, i) => {
                if (d.kind === "unsupported") {
                  return (
                    <p key={d.name} className="rounded-md border border-border bg-surface px-3.5 py-2.5 text-xs text-muted">
                      <strong className="text-text">{d.name}</strong> — {d.note}
                    </p>
                  );
                }
                if (d.kind === "text") {
                  const value = typeof values[d.name] === "string" ? (values[d.name] as string) : "";
                  return (
                    <Field key={d.name} label={d.name} htmlFor={`ff-${i}`} hint={d.readOnly ? "Kolom terkunci" : undefined}>
                      {d.multiline ? (
                        <textarea
                          id={`ff-${i}`}
                          rows={3}
                          value={value}
                          maxLength={d.maxLength}
                          disabled={d.readOnly}
                          onChange={(e) => setValue(d.name, e.target.value)}
                          className="w-full rounded-md border border-input bg-bg px-3.5 py-2 text-sm text-text placeholder:text-muted focus:border-transparent focus:outline-2 focus:outline-focus disabled:opacity-60"
                        />
                      ) : (
                        <Input
                          id={`ff-${i}`}
                          value={value}
                          maxLength={d.maxLength}
                          disabled={d.readOnly}
                          onChange={(e) => setValue(d.name, e.target.value)}
                        />
                      )}
                    </Field>
                  );
                }
                if (d.kind === "checkbox") {
                  return (
                    <label
                      key={d.name}
                      className="flex items-center gap-2 rounded-md border border-border bg-surface px-3.5 py-3 text-sm"
                    >
                      <input
                        type="checkbox"
                        checked={values[d.name] === true}
                        disabled={d.readOnly}
                        onChange={(e) => setValue(d.name, e.target.checked)}
                        className="accent-accent-strong"
                      />
                      <span>{d.name}</span>
                      {d.readOnly ? <span className="ml-auto text-xs text-muted">terkunci</span> : null}
                    </label>
                  );
                }
                if (d.kind === "radio") {
                  const value = typeof values[d.name] === "string" ? (values[d.name] as string) : "";
                  return (
                    <Field key={d.name} label={d.name} htmlFor={`ff-${i}`}>
                      <Select
                        id={`ff-${i}`}
                        value={value}
                        disabled={d.readOnly}
                        onChange={(e) => setValue(d.name, e.target.value)}
                      >
                        <option value="">— pilih —</option>
                        {d.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  );
                }
                if (d.kind === "dropdown" || d.kind === "optionlist") {
                  const selected = Array.isArray(values[d.name]) ? (values[d.name] as string[]) : [];
                  if (d.multi) {
                    return (
                      <Field
                        key={d.name}
                        label={d.name}
                        htmlFor={`ff-${i}`}
                        hint={d.readOnly ? "Kolom terkunci" : "Tahan Ctrl/Cmd untuk memilih lebih dari satu"}
                      >
                        <select
                          id={`ff-${i}`}
                          multiple
                          size={Math.min(Math.max(d.options.length, 2), 5)}
                          value={selected}
                          disabled={d.readOnly}
                          onChange={(e) =>
                            setValue(d.name, Array.from(e.target.selectedOptions).map((o) => o.value))
                          }
                          className={cx(multiSelectClass, d.readOnly && "opacity-60")}
                        >
                          {d.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </Field>
                    );
                  }
                  return (
                    <Field key={d.name} label={d.name} htmlFor={`ff-${i}`}>
                      <Select
                        id={`ff-${i}`}
                        value={selected[0] ?? ""}
                        disabled={d.readOnly}
                        onChange={(e) => setValue(d.name, e.target.value ? [e.target.value] : [])}
                      >
                        <option value="">— pilih —</option>
                        {d.options.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </Select>
                    </Field>
                  );
                }
                return null;
              })}
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={flatten}
                  onChange={(e) => setFlatten(e.target.checked)}
                  className="accent-accent-strong"
                />
                Ratakan formulir setelah diisi (tidak bisa diedit lagi)
              </label>
            </>
          )}
          <Field label="Nama berkas keluaran" htmlFor="ff-name">
            <Input id="ff-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          {result ? (
            <ResultCard
              result={result}
              onReset={() => {
                reset();
                resetFile();
              }}
            />
          ) : null}
        </>
      ) : (
        <Dropzone
          accept="application/pdf"
          icon={<TextCursorInput className="h-6 w-6" />}
          title="Pilih PDF berformulir"
          hint="Ketuk untuk membuka kolom yang bisa diisi"
          onFiles={onFiles}
        />
      )}
    </ToolPage>
  );
}
