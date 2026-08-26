import { getDocumentProxy, extractText } from "unpdf";
import mammoth from "mammoth";

export async function extractResumeText(
  buffer: Buffer,
  fileName: string
): Promise<string> {
  const lower = fileName.toLowerCase();

  if (lower.endsWith(".pdf")) {
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    return text;
  }

  if (lower.endsWith(".docx")) {
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  }

  if (lower.endsWith(".doc")) {
    throw new Error(
      "Legacy .doc files aren't supported — save the resume as .docx or .pdf and try again"
    );
  }

  throw new Error("Unsupported resume file type — upload a .pdf or .docx file");
}
