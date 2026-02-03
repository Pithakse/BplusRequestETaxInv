import { Document, Page, Text, View, StyleSheet, Font, Image } from '@react-pdf/renderer';
import type { PosStore, BuyerData } from '@/types/invoice';

// ลงทะเบียนฟอนต์ไทย
Font.register({
  family: 'THSarabunNew',
  fonts: [
    {
      src: '/fonts/THSarabunNew-Regular.ttf',
      fontWeight: 'normal',
    },
    {
      src: '/fonts/THSarabunNew-Bold.ttf',
      fontWeight: 'bold',
    },
  ],
});

// Styles สำหรับ PDF
const styles = StyleSheet.create({
  page: {
    padding: 30,
    fontSize: 12,
    fontFamily: 'THSarabunNew',
    backgroundColor: '#ffffff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#2563eb',
    paddingBottom: 10,
  },
  logoSection: {
    flexDirection: 'column',
    width: '50%',
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 10,
  },
  companyName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#1e40af',
  },
  invoiceSection: {
    width: '45%',
    textAlign: 'right',
  },
  invoiceTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#1e40af',
  },
  invoiceInfo: {
    fontSize: 12,
    marginBottom: 3,
    color: '#374151',
  },
  section: {
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    backgroundColor: '#f3f4f6',
    padding: 6,
    color: '#1f2937',
  },
  text: {
    fontSize: 11,
    marginBottom: 3,
    color: '#374151',
    lineHeight: 1.4,
  },
  addressBox: {
    backgroundColor: '#f9fafb',
    padding: 10,
    borderRadius: 4,
    marginBottom: 10,
  },
  table: {
    marginTop: 10,
    marginBottom: 15,
  },
  tableRow: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
    minHeight: 30,
    alignItems: 'center',
  },
  tableHeader: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    minHeight: 35,
    alignItems: 'center',
  },
  tableHeaderText: {
    color: '#ffffff',
    fontWeight: 'bold',
    fontSize: 12,
    padding: 8,
  },
  tableCell: {
    padding: 8,
    fontSize: 12,
    color: '#374151',
  },
  col1: { width: '10%' },
  col2: { width: '30%' },
  col3: { width: '10%', textAlign: 'center' },
  col4: { width: '12%', textAlign: 'right' },
  col5: { width: '10%', textAlign: 'right' },
  col6: { width: '15%', textAlign: 'right' },
  col7: { width: '13%', textAlign: 'center' },
  summarySection: {
    marginTop: 15,
    marginLeft: 'auto',
    width: '50%',
    borderWidth: 2,
    borderColor: '#e5e7eb',
    borderRadius: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#d1d5db',
    minHeight: 32,
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#374151',
    fontWeight: 'bold',
  },
  summaryValue: {
    fontSize: 12,
    color: '#1f2937',
    textAlign: 'right',
    fontWeight: 'bold',
  },
  totalRow: {
    backgroundColor: '#3b82f6',
    flexDirection: 'row',
    justifyContent: 'space-between',
    padding: 12,
    minHeight: 40,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  totalValue: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'right',
  },
  footer: {
    marginTop: 30,
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: '#e5e7eb',
  },
  footerText: {
    fontSize: 10,
    color: '#6b7280',
    textAlign: 'center',
    marginBottom: 5,
  },
  termsSection: {
    marginTop: 20,
    padding: 12,
    backgroundColor: '#fef3c7',
    borderRadius: 4,
  },
  termsTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 5,
    color: '#92400e',
  },
  termsText: {
    fontSize: 10,
    color: '#78350f',
    lineHeight: 1.5,
  },
});

// Format ตัวเลขเป็นไทย
const formatNumber = (num: number) => {
  return parseFloat(num.toString()).toLocaleString('th-TH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
};

// Format วันที่เป็นไทย
const formatDate = (date: string) => {
  const d = new Date(date);
  return d.toLocaleDateString('th-TH', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

// Types สำหรับ PDF data
interface InvoiceItem {
  item_code: string;
  item_name: string;
  quantity: number;
  unit_price: number;
  free_quantity: number;
  item_discount: number;
  line_total: number;
  has_vat: boolean;
}

interface InvoiceSummary {
  subtotal: number;
  total_discount: number;
  net_amount: number;
  vatable_amount: number;
  vat_amount: number;
  non_vatable_amount: number;
}

interface InvoicePDFData {
  invoice: {
    short_invoice_no: string;
    invoice_date: string;
    amount: number;
  };
  store: PosStore;
  buyer: BuyerData;
  items: InvoiceItem[];
  summary: InvoiceSummary;
}

interface InvoicePDFProps {
  data: InvoicePDFData;
}

const InvoicePDF = ({ data }: InvoicePDFProps) => {
  const { invoice, store, buyer, items, summary } = data;

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.logoSection}>
            {store.logoUrl && (
              <Image style={styles.logo} src={store.logoUrl} />
            )}
            <Text style={styles.companyName}>{store.storeName}</Text>
            <Text style={styles.text}>
              เลขประจำตัวผู้เสียภาษี: {store.posTaxId}
            </Text>
            <Text style={styles.text}>
              สาขา: {store.branchNumber} - {store.branchName}
            </Text>
          </View>
          <View style={styles.invoiceSection}>
            <Text style={styles.invoiceTitle}>ใบกำกับภาษี / Invoice</Text>
            <Text style={styles.invoiceInfo}>
              เลขที่: {invoice.short_invoice_no}
            </Text>
            <Text style={styles.invoiceInfo}>
              วันที่: {formatDate(invoice.invoice_date)}
            </Text>
          </View>
        </View>

        {/* ที่อยู่ผู้ขาย */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ที่อยู่ผู้ขาย</Text>
          <View style={styles.addressBox}>
            <Text style={styles.text}>{store.addressLine}</Text>
            {store.villageNo && (
              <Text style={styles.text}>หมู่ที่ {store.villageNo}</Text>
            )}
            {store.road && <Text style={styles.text}>ถนน {store.road}</Text>}
            <Text style={styles.text}>
              ตำบล/แขวง {store.subDistrict} อำเภอ/เขต {store.district}
            </Text>
            <Text style={styles.text}>
              จังหวัด {store.province} {store.zipCode}
            </Text>
            <Text style={styles.text}>โทร: {store.phone}</Text>
            <Text style={styles.text}>อีเมล: {store.email}</Text>
          </View>
        </View>

        {/* ข้อมูลผู้ซื้อ */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>ผู้ซื้อ</Text>
          <View style={styles.addressBox}>
            {buyer.entityType === 'individual' ? (
              <>
                <Text style={styles.text}>ชื่อ-นามสกุล: {buyer.fullName}</Text>
                <Text style={styles.text}>
                  เลขประจำตัวประชาชน: {buyer.citizenId}
                </Text>
              </>
            ) : (
              <>
                <Text style={styles.text}>
                  {buyer.companyType}: {buyer.companyName}
                </Text>
                <Text style={styles.text}>
                  เลขประจำตัวผู้เสียภาษี: {buyer.companyTaxId}
                </Text>
                <Text style={styles.text}>
                  สาขา: {buyer.branchNumber} - {buyer.branchName}
                </Text>
              </>
            )}
            <Text style={styles.text}>{buyer.addressLine}</Text>
            {buyer.villageNo && (
              <Text style={styles.text}>หมู่ที่ {buyer.villageNo}</Text>
            )}
            {buyer.road && <Text style={styles.text}>ถนน {buyer.road}</Text>}
            <Text style={styles.text}>
              ตำบล/แขวง {buyer.subDistrict} อำเภอ/เขต {buyer.district}
            </Text>
            <Text style={styles.text}>
              จังหวัด {buyer.province} {buyer.zipCode}
            </Text>
            <Text style={styles.text}>โทร: {buyer.phone}</Text>
            <Text style={styles.text}>อีเมล: {buyer.email}</Text>
          </View>
        </View>

        {/* ตารางสินค้า */}
        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={[styles.tableHeaderText, styles.col1]}>รหัส</Text>
            <Text style={[styles.tableHeaderText, styles.col2]}>รายการ</Text>
            <Text style={[styles.tableHeaderText, styles.col3]}>จำนวน</Text>
            <Text style={[styles.tableHeaderText, styles.col4]}>ราคา/หน่วย</Text>
            <Text style={[styles.tableHeaderText, styles.col5]}>ส่วนลด</Text>
            <Text style={[styles.tableHeaderText, styles.col6]}>ยอดเงิน</Text>
            <Text style={[styles.tableHeaderText, styles.col7]}>VAT</Text>
          </View>
          {items.map((item, index) => (
            <View key={index} style={styles.tableRow}>
              <Text style={[styles.tableCell, styles.col1]}>
                {item.item_code}
              </Text>
              <Text style={[styles.tableCell, styles.col2]}>
                {item.item_name}
              </Text>
              <Text style={[styles.tableCell, styles.col3]}>
                {item.quantity}
                {item.free_quantity > 0 && ` (+${item.free_quantity})`}
              </Text>
              <Text style={[styles.tableCell, styles.col4]}>
                {formatNumber(item.unit_price)}
              </Text>
              <Text style={[styles.tableCell, styles.col5]}>
                {formatNumber(item.item_discount)}
              </Text>
              <Text style={[styles.tableCell, styles.col6]}>
                {formatNumber(item.line_total)}
              </Text>
              <Text style={[styles.tableCell, styles.col7, { fontWeight: 'bold' }]}>
                {item.has_vat ? 'V' : 'N'}
              </Text>
            </View>
          ))}
        </View>

        {/* สรุปยอด */}
        <View style={styles.summarySection}>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>ยอดรวมสินค้า</Text>
            <Text style={styles.summaryValue}>
              {formatNumber(summary.subtotal)}
            </Text>
          </View>
          {summary.total_discount > 0 && (
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>หักส่วนลด</Text>
              <Text style={[styles.summaryValue, { color: '#dc2626' }]}>
                {formatNumber(summary.total_discount)}
              </Text>
            </View>
          )}
          <View style={[styles.summaryRow, { borderBottomWidth: 2, borderBottomColor: '#9ca3af' }]}>
            <Text style={styles.summaryLabel}>ยอดหลังหักส่วนลด</Text>
            <Text style={styles.summaryValue}>
              {formatNumber(summary.subtotal - summary.total_discount)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>มูลค่าสินค้าที่มี VAT (ก่อน VAT)</Text>
            <Text style={styles.summaryValue}>
              {formatNumber(summary.vatable_amount)}
            </Text>
          </View>
          <View style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>ภาษีมูลค่าเพิ่ม 7%</Text>
            <Text style={[styles.summaryValue, { color: '#059669' }]}>
              {formatNumber(summary.vat_amount)}
            </Text>
          </View>
          <View style={[styles.summaryRow, { borderBottomWidth: 0 }]}>
            <Text style={styles.summaryLabel}>มูลค่าสินค้าที่ไม่มี VAT</Text>
            <Text style={styles.summaryValue}>
              {formatNumber(summary.non_vatable_amount)}
            </Text>
          </View>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>ยอดเงินรวมทั้งสิ้น</Text>
            <Text style={styles.totalValue}>
              {formatNumber(summary.net_amount)} บาท
            </Text>
          </View>
        </View>

        {/* เงื่อนไขและนโยบาย */}
        {(store.termsAndConditions || store.warrantyPolicy) && (
          <View style={styles.termsSection}>
            {store.warrantyPolicy && (
              <>
                <Text style={styles.termsTitle}>นโยบายการรับประกัน:</Text>
                <Text style={styles.termsText}>{store.warrantyPolicy}</Text>
              </>
            )}
            {store.termsAndConditions && (
              <>
                <Text style={[styles.termsTitle, { marginTop: 8 }]}>
                  เงื่อนไขการให้บริการ:
                </Text>
                <Text style={styles.termsText}>
                  {store.termsAndConditions}
                </Text>
              </>
            )}
          </View>
        )}

        {/* Footer */}
        <View style={styles.footer}>
          {store.supportMessage && (
            <Text style={styles.footerText}>{store.supportMessage}</Text>
          )}
          <Text style={styles.footerText}>
            ขอบคุณที่ใช้บริการ - Thank you for your business
          </Text>
        </View>
      </Page>
    </Document>
  );
};

export default InvoicePDF;
