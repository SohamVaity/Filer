import React, { useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf';
import { PDFDocument } from 'pdf-lib';
import FeatureLayout from './FeatureLayout';
import FileUpload from './FileUpload';
import DownloadButton from './DownloadButton';

pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

const levelToScale = (level) => {
  switch (level) {
    case 'low': return 0.9;
    case 'high': return 0.5;
    case 'medium':
    default: return 0.7;
  }
};

export default function CompressPDF() {
  const [files, setFiles] = useState([]);
  const [compressionLevel, setCompressionLevel] = useState('medium');
  const [compressedPdfUrl, setCompressedPdfUrl] = useState(null);
  const [error, setError] = useState(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [originalSize, setOriginalSize] = useState(0);
  const [compressedSize, setCompressedSize] = useState(0);

  const handleFilesChange = (selectedFiles) => {
    const file = selectedFiles[0];
    if (!file || file.type !== 'application/pdf') {
      setError('Please select a valid PDF file');
      setFiles([]);
      setCompressedPdfUrl(null);
      setOriginalSize(0);
      setCompressedSize(0);
      return;
    }
    setError(null);
    setFiles(selectedFiles);
    setOriginalSize(file.size);
    setCompressedPdfUrl(null);
    setCompressedSize(0);
  };

  const removeFile = (fileName) => {
    setFiles((prevFiles) => prevFiles.filter((f) => f.name !== fileName));
    setCompressedPdfUrl(null);
    setOriginalSize(0);
    setCompressedSize(0);
  };

  const compressPdf = async () => {
    if (files.length === 0) {
      setError('Please select a PDF file');
      return;
    }
    setError(null);
    setIsCompressing(true);
    try {
      const file = files[0];
      const fileBytes = await file.arrayBuffer();
      const loadingTask = pdfjsLib.getDocument({ data: fileBytes });
      const pdf = await loadingTask.promise;
      const numPages = pdf.numPages;

      const scale = levelToScale(compressionLevel);

      const newPdf = await PDFDocument.create();
      for (let i = 1; i <= numPages; i++) {
        const page = await pdf.getPage(i);
        const viewport = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport }).promise;
        const dataUrl = canvas.toDataURL('image/jpeg', scale === 0.9 ? 0.92 : 0.75);
        const base64 = dataUrl.split(',')[1];

        const image = await newPdf.embedJpg(base64);
        const newPage = newPdf.addPage([image.width, image.height]);
        newPage.drawImage(image, { x: 0, y: 0, width: image.width, height: image.height });
      }

      const compressedBytes = await newPdf.save({ objectStreams: true });
      const blob = new Blob([compressedBytes], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      setCompressedPdfUrl(url);
      setCompressedSize(compressedBytes.length);
    } catch (e) {
      console.error(e);
      setError('Compression failed. Please try a different file.');
      setCompressedPdfUrl(null);
    } finally {
      setIsCompressing(false);
    }
  };

  const savings = originalSize > 0 && compressedSize > 0
    ? Math.round(((originalSize - compressedSize) / originalSize) * 100)
    : 0;

  return (
    <FeatureLayout title="Compress PDF">
      {files.length > 0 && (
        <ul className="uploaded-files-list">
          {files.map((file) => (
            <li key={file.name}>
              {file.name}{' '}
              <button className="file-remove-btn" onClick={() => removeFile(file.name)} aria-label={`Remove file ${file.name}`}>
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      <FileUpload accept="application/pdf" multiple={false} onFilesChange={handleFilesChange} />

      <label htmlFor="compressionLevel" style={{ display: 'block', marginBottom: 8 }}>Compression Level:</label>
      <select
        id="compressionLevel"
        value={compressionLevel}
        onChange={(e) => setCompressionLevel(e.target.value)}
        disabled={isCompressing}
        className="compression-select"
      >
        <option value="low">Low (Little size reduction)</option>
        <option value="medium">Medium (Balanced)</option>
        <option value="high">High (Maximum size reduction)</option>
      </select>

      {error && <div className="error-message">{error}</div>}

      <button className="convert-button" onClick={compressPdf} disabled={isCompressing}>
        {isCompressing ? 'Compressing...' : 'Compress PDF'}
      </button>

      {compressedPdfUrl && (
        <div className="success-section">
          <div className="success-icon">✅</div>
          <h3>Compression Complete!</h3>
          <p>
            Original size: {(originalSize / 1024).toFixed(2)} KB &rarr;
            Compressed size: {(compressedSize / 1024).toFixed(2)} KB
            {originalSize > 0 && compressedSize > 0 && ` (${savings}% smaller)`}
          </p>
          <DownloadButton url={compressedPdfUrl} filename="compressed.pdf">
            Download Compressed PDF
          </DownloadButton>
        </div>
      )}
    </FeatureLayout>
  );
}
