//*****************************************************************************
//
// DOCX to plain text
//
//*****************************************************************************

import mammoth from "mammoth"

export async function docxToText(buffer) {
  const result = await mammoth.extractRawText({ arrayBuffer: buffer })
  return result.value
}
