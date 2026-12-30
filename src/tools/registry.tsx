import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import {
  BookOpen,
  Contrast,
  Crop,
  FileImage,
  FileDiff,
  FileMinus,
  FilePlus2,
  FileText,
  FileType,
  Hash,
  Image,
  Images,
  Layers,
  LayoutGrid,
  LockOpen,
  Moon,
  PanelTop,
  PencilLine,
  PenTool,
  RotateCw,
  Scaling,
  Scan,
  ScanLine,
  Scissors,
  Shield,
  ShieldAlert,
  ShieldCheck,
  SquareDashed,
  Stamp,
  Table2,
  TextCursorInput,
  Type,
  Wrench,
  Zap,
} from "lucide-react";
import MergeTool from "./MergeTool";
import SplitTool from "./SplitTool";
import CompressTool from "./CompressTool";
import RotateTool from "./RotateTool";
import RearrangeTool from "./RearrangeTool";
import PageNumbersTool from "./PageNumbersTool";
import WatermarkTool from "./WatermarkTool";
import MetadataTool from "./MetadataTool";
import GrayscaleTool from "./GrayscaleTool";
import PdfToImageTool from "./PdfToImageTool";
import ImageToPdfTool from "./ImageToPdfTool";
import PdfToTextTool from "./PdfToTextTool";
import RepairTool from "./RepairTool";
import SignatureTool from "./SignatureTool";
import ExtractImagesTool from "./ExtractImagesTool";
import ProtectTool from "./ProtectTool";
import UnlockTool from "./UnlockTool";
import DeletePagesTool from "./DeletePagesTool";
import InsertPdfTool from "./InsertPdfTool";
import CropTool from "./CropTool";
import ResizeTool from "./ResizeTool";
import NUpTool from "./NUpTool";
import BookletTool from "./BookletTool";
import HeaderFooterTool from "./HeaderFooterTool";
import FillFormTool from "./FillFormTool";
import StampTool from "./StampTool";
import RedactTool from "./RedactTool";
import RestrictTool from "./RestrictPdfTool";
import PdfToWordTool from "./PdfToWordTool";
import InvertTool from "./InvertTool";
import OcrPdfTool from "./OcrPdfTool";
import CompareTool from "./CompareTool";
import SanitizeTool from "./SanitizeTool";
import ExtractTablesTool from "./ExtractTablesTool";
import ScanTool from "./ScanTool";

export type Category = "EDIT" | "SECURE" | "CONVERT" | "OPTIMIZE";
export const CATEGORIES = ["ALL", "EDIT", "SECURE", "CONVERT", "OPTIMIZE"] as const;

export type ToolMeta = {
  id: string;
  name: string;
  description: string;
  category: Category;
  icon: LucideIcon;
  route: string;
  component: ComponentType;
};

export const TOOLS: ToolMeta[] = [
  { id: "merge", name: "Gabung PDF", description: "Satukan beberapa dokumen jadi satu berkas.", category: "EDIT", icon: Layers, route: "/merge", component: MergeTool },
  { id: "split", name: "Pisah PDF", description: "Ambil halaman yang kamu butuhkan.", category: "EDIT", icon: Scissors, route: "/split", component: SplitTool },
  { id: "compress", name: "Kompres PDF", description: "Perkecil berkas tanpa merusaknya.", category: "OPTIMIZE", icon: Zap, route: "/compress", component: CompressTool },
  { id: "protect", name: "Kunci PDF", description: "Kunci dokumen dengan kata sandi.", category: "SECURE", icon: Shield, route: "/protect", component: ProtectTool },
  { id: "unlock", name: "Buka kunci PDF", description: "Hapus kata sandi dari berkasmu sendiri.", category: "SECURE", icon: LockOpen, route: "/unlock", component: UnlockTool },
  { id: "rotate", name: "Putar PDF", description: "Balik halaman ke posisi yang benar.", category: "EDIT", icon: RotateCw, route: "/rotate-pdf", component: RotateTool },
  { id: "rearrange", name: "Susun Ulang PDF", description: "Taruh halaman dalam urutan baru.", category: "EDIT", icon: LayoutGrid, route: "/rearrange-pdf", component: RearrangeTool },
  { id: "page-numbers", name: "Nomor Halaman", description: "Beri nomor di setiap halaman.", category: "EDIT", icon: Hash, route: "/page-numbers", component: PageNumbersTool },
  { id: "watermark", name: "Tanda Air", description: "Tempel teks di seluruh halaman.", category: "EDIT", icon: Type, route: "/watermark", component: WatermarkTool },
  { id: "metadata", name: "Metadata", description: "Lihat dan ubah data pribadi di berkas.", category: "SECURE", icon: PencilLine, route: "/metadata", component: MetadataTool },
  { id: "signature", name: "Tanda Tangan", description: "Tandatangani dokumen di perangkatmu.", category: "EDIT", icon: PenTool, route: "/signature", component: SignatureTool },
  { id: "grayscale", name: "Hitam Putih", description: "Ubah semua halaman jadi hitam putih.", category: "OPTIMIZE", icon: Contrast, route: "/grayscale", component: GrayscaleTool },
  { id: "pdf-to-image", name: "PDF ke Gambar", description: "Ekspor halaman sebagai gambar.", category: "CONVERT", icon: FileImage, route: "/pdf-to-image", component: PdfToImageTool },
  { id: "image-to-pdf", name: "Gambar ke PDF", description: "Jadikan kumpulan gambar satu PDF.", category: "CONVERT", icon: Images, route: "/image-to-pdf", component: ImageToPdfTool },
  { id: "extract-images", name: "Ekstrak Gambar", description: "Ambil gambar yang ada di dalam PDF.", category: "CONVERT", icon: Image, route: "/extract-images", component: ExtractImagesTool },
  { id: "pdf-to-text", name: "PDF ke Teks", description: "Ambil teks dari dokumen.", category: "CONVERT", icon: FileText, route: "/pdf-to-text", component: PdfToTextTool },
  { id: "repair", name: "Perbaiki PDF", description: "Bangun ulang berkas yang rusak.", category: "OPTIMIZE", icon: Wrench, route: "/repair", component: RepairTool },
  { id: "delete-pages", name: "Hapus Halaman", description: "Buang halaman yang tidak diperlukan, atau cari halaman kosong.", category: "EDIT", icon: FileMinus, route: "/delete-pages", component: DeletePagesTool },
  { id: "insert-pdf", name: "Sisipkan PDF", description: "Sisipkan PDF lain atau halaman kosong di posisi mana pun.", category: "EDIT", icon: FilePlus2, route: "/insert-pdf", component: InsertPdfTool },
  { id: "crop-pdf", name: "Potong PDF", description: "Crop margin manual atau buang margin putih otomatis.", category: "EDIT", icon: Crop, route: "/crop-pdf", component: CropTool },
  { id: "resize-pdf", name: "Ubah Ukuran PDF", description: "Sesuaikan halaman ke A4, Letter, Legal, A3, atau A5.", category: "EDIT", icon: Scaling, route: "/resize-pdf", component: ResizeTool },
  { id: "n-up", name: "N-Up", description: "Cetak 2, 4, 6, atau 9 halaman dalam satu lembar.", category: "EDIT", icon: LayoutGrid, route: "/n-up", component: NUpTool },
  { id: "booklet", name: "Booklet PDF", description: "Susun halaman untuk dicetak dan dilipat jadi buku.", category: "EDIT", icon: BookOpen, route: "/booklet", component: BookletTool },
  { id: "header-footer", name: "Header & Footer", description: "Tambahkan teks header dan footer dengan nomor halaman.", category: "EDIT", icon: PanelTop, route: "/header-footer", component: HeaderFooterTool },
  { id: "fill-form", name: "Isi Formulir PDF", description: "Isi kolom formulir interaktif lalu simpan atau ratakan.", category: "EDIT", icon: TextCursorInput, route: "/fill-form", component: FillFormTool },
  { id: "stamp-pdf", name: "Stempel Gambar", description: "Tempel logo atau gambar ke halaman PDF.", category: "EDIT", icon: Stamp, route: "/stamp-pdf", component: StampTool },
  { id: "redact-pdf", name: "Sensor PDF", description: "Tutup data sensitif secara permanen dengan kotak hitam.", category: "SECURE", icon: SquareDashed, route: "/redact-pdf", component: RedactTool },
  { id: "restrict-pdf", name: "Batasi PDF", description: "Atur izin cetak, salin, dan ubah dengan kata sandi pemilik.", category: "SECURE", icon: ShieldCheck, route: "/restrict-pdf", component: RestrictTool },
  { id: "pdf-to-word", name: "PDF ke Word", description: "Ubah teks PDF menjadi dokumen Word (.docx).", category: "CONVERT", icon: FileType, route: "/pdf-to-word", component: PdfToWordTool },
  { id: "invert-pdf", name: "Mode Gelap PDF", description: "Balik warna halaman agar nyaman dibaca malam hari.", category: "OPTIMIZE", icon: Moon, route: "/invert-pdf", component: InvertTool },
  { id: "ocr-pdf", name: "OCR Searchable PDF", description: "Tambahkan lapisan teks ke PDF pindaian agar bisa dicari.", category: "CONVERT", icon: ScanLine, route: "/ocr-pdf", component: OcrPdfTool },
  { id: "compare-pdf", name: "Bandingkan PDF", description: "Bandingkan teks dua PDF halaman demi halaman.", category: "EDIT", icon: FileDiff, route: "/compare-pdf", component: CompareTool },
  { id: "sanitize-pdf", name: "Bersihkan PDF", description: "Hapus metadata, lampiran, skrip, anotasi, dan thumbnail.", category: "SECURE", icon: ShieldAlert, route: "/sanitize-pdf", component: SanitizeTool },
  { id: "extract-tables", name: "Ekstrak Tabel", description: "Tarik baris dan kolom tabel dari PDF jadi CSV.", category: "CONVERT", icon: Table2, route: "/extract-tables", component: ExtractTablesTool },
  { id: "scan", name: "Pemindai", description: "Pindai dokumen jadi PDF rapi yang bisa dicari.", category: "CONVERT", icon: Scan, route: "/scan", component: ScanTool },
];

export function toolForRoute(route: string): ToolMeta | undefined {
  return TOOLS.find((t) => t.route === route);
}

export const CATEGORY_LABEL: Record<string, string> = {
  ALL: "SEMUA",
  EDIT: "EDIT",
  SECURE: "AMAN",
  CONVERT: "KONVERSI",
  OPTIMIZE: "OPTIMASI",
};

