import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import InvoicePDF from '@/components/InvoicePDF';
import { pdf } from '@react-pdf/renderer';
import { Button } from '@/components/ui/button';
import { Download, ArrowLeft } from 'lucide-react';
import { Document, Page, pdfjs } from 'react-pdf';
import 'react-pdf/dist/esm/Page/AnnotationLayer.css';
import 'react-pdf/dist/esm/Page/TextLayer.css';

// Configure PDF.js worker
pdfjs.GlobalWorkerOptions.workerSrc = `//unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;

const InvoicePreview = () => {
  const navigate = useNavigate();
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [invoiceData, setInvoiceData] = useState<any>(null);
  const [error, setError] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [numPages, setNumPages] = useState<number>(0);

  useEffect(() => {
    const loadInvoiceData = async () => {
      try {
        const data = sessionStorage.getItem('invoiceData');
        const autoDownload = sessionStorage.getItem('autoDownload') === 'true';
        
        if (!data) {
          setError('ไม่พบข้อมูลใบกำกับภาษี');
          setLoading(false);
          return;
        }

        const parsed = JSON.parse(data);
        
        // Validate required data
        if (!parsed.invoice || !parsed.store || !parsed.buyer || !parsed.items || !parsed.summary) {
          setError('ข้อมูลใบกำกับภาษีไม่ครบถ้วน');
          setLoading(false);
          return;
        }

        setInvoiceData(parsed);

        // Generate PDF blob for preview
        const blob = await pdf(<InvoicePDF data={parsed} />).toBlob();
        const url = URL.createObjectURL(blob);
        setPdfUrl(url);
        setLoading(false);
        
        // If autoDownload is set, trigger download automatically
        if (autoDownload) {
          const link = document.createElement('a');
          link.href = url;
          link.download = `invoice-${parsed.invoice.short_invoice_no}.pdf`;
          link.click();
          sessionStorage.removeItem('autoDownload');
        }
      } catch (err: any) {
        console.error('Error loading invoice:', err);
        setError(`เกิดข้อผิดพลาด: ${err.message}`);
        setLoading(false);
      }
    };

    loadInvoiceData();

    return () => {
      if (pdfUrl) {
        URL.revokeObjectURL(pdfUrl);
      }
    };
  }, []);

  const handleDownload = async () => {
    if (!invoiceData) return;

    const blob = await pdf(<InvoicePDF data={invoiceData} />).toBlob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `invoice-${invoiceData.invoice.short_invoice_no}.pdf`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card sticky top-0 z-10">
        <div className="container mx-auto px-4 py-4 flex justify-between items-center">
          <Button variant="ghost" onClick={() => navigate('/admin')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            กลับ
          </Button>
          <Button onClick={handleDownload}>
            <Download className="mr-2 h-4 w-4" />
            ดาวน์โหลด PDF
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {error ? (
          <div className="flex flex-col items-center justify-center h-[calc(100vh-140px)] gap-4">
            <p className="text-destructive text-lg">{error}</p>
            <Button onClick={() => navigate('/admin')}>กลับหน้าหลัก</Button>
          </div>
        ) : loading ? (
          <div className="flex items-center justify-center h-[calc(100vh-140px)]">
            <p className="text-muted-foreground">กำลังโหลดใบกำกับภาษี...</p>
          </div>
        ) : pdfUrl ? (
          <div className="w-full max-w-4xl mx-auto space-y-4">
            <Document
              file={pdfUrl}
              onLoadSuccess={({ numPages }) => {
                setNumPages(numPages);
              }}
              onLoadError={(error) => {
                console.error('Error loading PDF:', error);
                setError('ไม่สามารถโหลด PDF ได้');
              }}
              loading={
                <div className="flex items-center justify-center p-8">
                  <p className="text-muted-foreground">กำลังโหลด PDF...</p>
                </div>
              }
            >
              {Array.from(new Array(numPages), (_, index) => (
                <div key={`page_${index + 1}`} className="mb-4 border rounded-lg overflow-hidden bg-white shadow-sm">
                  <Page
                    pageNumber={index + 1}
                    renderTextLayer={true}
                    renderAnnotationLayer={true}
                    className="mx-auto"
                    width={Math.min(window.innerWidth - 64, 800)}
                  />
                </div>
              ))}
            </Document>
          </div>
        ) : (
          <div className="flex items-center justify-center h-[calc(100vh-140px)]">
            <p className="text-muted-foreground">ไม่มีข้อมูล PDF</p>
          </div>
        )}
      </main>
    </div>
  );
};

export default InvoicePreview;
