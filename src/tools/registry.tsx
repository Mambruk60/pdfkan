import type { ComponentType } from "react";
import type { LucideIcon } from "lucide-react";
import {
  Contrast,
  FileImage,
  FileText,
  Hash,
  Image,
  Images,
  Layers,
  LayoutGrid,
  LockOpen,
  PencilLine,
  PenTool,
  RotateCw,
  Scissors,
  Shield,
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

