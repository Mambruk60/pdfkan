import { TriangleAlert } from "lucide-react";
import { EmptyState } from "../components/ui";
import { ToolPage } from "./shared";

/**
 * Honest placeholder for tools whose engine is not wired yet.
 * They keep their route and screen so the inventory stays complete,
 * and features.csv marks them as not cloned.
 */
function StubTool({ title, description, needs }: { title: string; description: string; needs: string }) {
  return (
    <ToolPage title={title} description={description}>
      <EmptyState
        icon={<TriangleAlert className="h-6 w-6" />}
        title="Not built yet"
        body={`This tool needs ${needs}. It is next on the roadmap - everything you already see here runs locally on your device.`}
      />
    </ToolPage>
  );
}

export function ProtectTool() {
  return (
    <StubTool
      title="Protect PDF"
      description="Lock a document with a password, entirely on your device."
      needs="the local encryption engine"
    />
  );
}

export function UnlockTool() {
  return (
    <StubTool
      title="Unlock PDF"
      description="Remove a password you know from your own file."
      needs="the local decryption engine"
    />
  );
}

export function SignatureTool() {
  return (
    <StubTool
      title="Signature"
      description="Draw or upload a signature and place it on the page."
      needs="the signature pad and placement layer"
    />
  );
}

export function ExtractImagesTool() {
  return (
    <StubTool
      title="Extract Images"
      description="Pull the original images embedded inside a PDF."
      needs="the image-object scanner"
    />
  );
}
