/**
 * PDF Processing Service for VisAI
 * Extracts text page-by-page while preserving exact page numbers, cleaning whitespace, and preparing for chunking.
 */

const pdfParse = require('pdf-parse');

/**
 * Extracts text from a PDF buffer page by page
 * @param {Buffer} dataBuffer - Uploaded PDF file buffer
 * @returns {Promise<{ numPages: number, pages: Array<{ pageNumber: number, text: string }> }>}
 */
async function extractTextFromPDF(dataBuffer) {
  const pages = [];

  const options = {
    pagerender: async function (pageData) {
      const textContent = await pageData.getTextContent({
        normalizeWhitespace: true,
        disableCombineTextItems: false
      });

      let pageText = '';
      for (const item of textContent.items) {
        pageText += item.str + ' ';
      }

      // Clean excessive whitespace while keeping readable text
      const cleaned = cleanText(pageText);

      pages.push({
        pageNumber: pageData.pageIndex + 1,
        text: cleaned
      });

      return pageText;
    }
  };

  try {
    const data = await pdfParse(dataBuffer, options);

    // If pages were captured in order
    // Ensure sorted by pageNumber
    pages.sort((a, b) => a.pageNumber - b.pageNumber);

    // Fallback if pagerender didn't populate for any reason
    if (pages.length === 0 && data.text) {
      const parts = data.text.split(/\f|\n{4,}/);
      parts.forEach((pText, idx) => {
        if (pText.trim()) {
          pages.push({
            pageNumber: idx + 1,
            text: cleanText(pText)
          });
        }
      });
    }

    return {
      numPages: data.numpages || pages.length || 1,
      info: data.info || {},
      pages
    };
  } catch (error) {
    console.error('Error parsing PDF:', error);
    throw new Error(`Failed to extract text from PDF: ${error.message}`);
  }
}

/**
 * Normalizes and cleans extracted text
 * @param {string} raw - Raw text
 * @returns {string} Cleaned text
 */
function cleanText(raw) {
  if (!raw) return '';
  return raw
    .replace(/[\r\t]/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

module.exports = {
  extractTextFromPDF,
  cleanText
};

