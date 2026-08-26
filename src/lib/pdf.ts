import { renderToBuffer } from "@react-pdf/renderer";
import type { DocumentProps } from "@react-pdf/renderer";
import type { ReactElement } from "react";

export async function renderPdfBuffer(
  element: ReactElement<DocumentProps>
): Promise<Buffer> {
  return renderToBuffer(element);
}
