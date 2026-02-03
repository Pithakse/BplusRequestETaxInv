import React, { createContext, useContext, useState, ReactNode } from 'react';

export type Language = 'th' | 'en' | 'zh' | 'lo' | 'my';

interface LanguageContextType {
  language: Language;
  setLanguage: (lang: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextType | undefined>(undefined);

const translations: Record<Language, Record<string, string>> = {
  th: {
    // Form titles
    'form.title.e_tax_invoice': 'ขอใบกำกับภาษีอิเล็กทรอนิกส์',
    'form.title.full_tax_invoice': 'ขอใบกำกับภาษีเต็มรูป',
    
    // Step 1
    'step1.title': 'ข้อมูลใบกำกับภาษีย่อ',
    'step1.shortInvoiceNo': 'เลขที่ใบกำกับภาษีย่อ',
    'step1.invoiceDate': 'วันที่ใบกำกับภาษี',
    'step1.amount': 'ยอดเงินตามใบกำกับภาษี',
    'step1.posTaxId': 'เลขผู้เสียภาษีของร้าน',
    'step1.continue': 'ถัดไป',
    
    // Progress Bar Steps
    'progress.step1': 'ข้อมูลใบกำกับภาษี',
    'progress.step2': 'ข้อมูลผู้ซื้อ',
    'progress.step3': 'ตรวจสอบและยืนยัน',
    
    // Step 2
    'step2.title': 'ข้อมูลผู้ซื้อสินค้า',
    'step2.description': 'กรุณากรอกข้อมูลเพื่อออกใบกำกับภาษีเต็มรูป',
    'step2.qrData': 'ข้อมูลจาก QR Code',
    'step2.individual': 'บุคคลธรรมดา',
    'step2.company': 'นิติบุคคล',
    'step2.searchExisting': 'ค้นหาข้อมูลเดิม (ถ้ามี)',
    'step2.search': 'ค้นหา',
    'step2.searching': 'กำลังค้นหา...',
    'step2.citizenId': 'เลขบัตรประชาชน',
    'step2.fullName': 'ชื่อ-นามสกุล',
    'step2.companyType': 'ประเภทนิติบุคคล',
    'step2.companyName': 'ชื่อนิติบุคคล',
    'step2.companyTaxId': 'เลขผู้เสียภาษี',
    'step2.branchNumber': 'ลำดับที่สาขา',
    'step2.branchName': 'ชื่อสาขา',
    'step2.address': 'ที่อยู่',
    'step2.addressLine': 'บ้านเลขที่',
    'step2.villageNo': 'หมู่ที่',
    'step2.road': 'ถนน',
    'step2.province': 'จังหวัด',
    'step2.district': 'อำเภอ/เขต',
    'step2.subDistrict': 'ตำบล/แขวง',
    'step2.zipCode': 'รหัสไปรษณีย์',
    'step2.contact': 'ข้อมูลติดต่อ',
    'step2.phone': 'เบอร์โทรศัพท์',
    'step2.email': 'อีเมล',
    'step2.back': 'ย้อนกลับ',
    'step2.continue': 'ถัดไป',
    
    // Step 3
    'step3.title': 'ตรวจสอบและยืนยันข้อมูล',
    'step3.description': 'กรุณาตรวจสอบความถูกต้องของข้อมูล เมื่อยืนยันแล้วจะไม่สามารถแก้ไขได้',
    'step3.shortInvoiceInfo': 'ข้อมูลใบกำกับภาษีอย่างย่อ',
    'step3.buyerInfo': 'ข้อมูลผู้ซื้อ',
    'step3.invoiceNo': 'เลขที่ใบกำกับภาษี:',
    'step3.date': 'วันที่:',
    'step3.amount': 'ยอดเงิน:',
    'step3.storeTaxId': 'เลขผู้เสียภาษีของร้าน:',
    'step3.type': 'ประเภท:',
    'step3.individual': 'บุคคลธรรมดา',
    'step3.company': 'นิติบุคคล',
    'step3.fullName': 'ชื่อ-นามสกุล:',
    'step3.citizenId': 'เลขบัตรประชาชน:',
    'step3.companyName': 'ชื่อกิจการ:',
    'step3.taxId': 'เลขผู้เสียภาษี:',
    'step3.address': 'ที่อยู่:',
    'step3.phone': 'เบอร์โทรศัพท์:',
    'step3.email': 'อีเมล:',
    'step3.note': 'หมายเหตุ:',
    'step3.noteText': 'เมื่อกด "ยืนยันและบันทึก" แล้ว ท่านจะไม่สามารถแก้ไขข้อมูลได้อีก ระบบจะดำเนินการสร้างใบกำกับภาษีเต็มรูป (PDF) และส่งลิงก์ดาวน์โหลดไปยังอีเมลหรือ LINE ของท่าน',
    'step3.backBtn': 'ย้อนกลับแก้ไข',
    'step3.confirmBtn': 'ยืนยันและบันทึก',
    'step3.savingBtn': 'กำลังบันทึก...',
    'step3.saveSuccess': 'บันทึกข้อมูลเรียบร้อย',
    'step3.saveError': 'เกิดข้อผิดพลาดในการบันทึกข้อมูล',
    
    // Placeholders
    'placeholder.citizenId': 'ระบุเลขบัตรประชาชน 13 หลัก',
    'placeholder.fullName': 'ระบุชื่อ-นามสกุล',
    'placeholder.companyTaxId': 'ระบุเลขผู้เสียภาษี 13 หลัก',
    'placeholder.companyName': 'ระบุชื่อนิติบุคคล',
    'placeholder.branchNumber': '00000',
    'placeholder.branchName': 'สำนักงานใหญ่',
    'placeholder.email': 'example@email.com',
    
    // Validation messages
    'validation.required': 'กรุณากรอกข้อมูลนี้',
    'validation.citizenId': 'เลขบัตรประชาชนต้องเป็นตัวเลข 13 หลัก',
    'validation.taxId': 'เลขผู้เสียภาษีต้องเป็นตัวเลข 13 หลัก',
    'validation.phone': 'เบอร์โทรศัพท์ไม่ถูกต้อง (ต้องเป็นตัวเลข 9-10 หลัก)',
    'validation.zipCode': 'รหัสไปรษณีย์ไม่ถูกต้อง (ต้องเป็นตัวเลข 5 หลัก)',
    'validation.email': 'อีเมลไม่ถูกต้อง',
    'validation.branchNumber': 'ลำดับที่สาขาต้องเป็นตัวเลข 5 หลัก',
    
    // Toast messages
    'toast.searchNotFound': 'ไม่พบข้อมูล',
    'toast.searchFound': 'พบข้อมูลและนำมาใส่ในฟอร์มแล้ว',
    'toast.searchError': 'เกิดข้อผิดพลาดในการค้นหา',
    'toast.rdLoading': 'กำลังค้นหาข้อมูลจากกรมสรรพากร...',
    'toast.rdFound': 'พบข้อมูลจากกรมสรรพากร',
    'toast.rdNotFound': 'ไม่พบข้อมูลจากกรมสรรพากร',
    
    // Success Page
    'success.title': 'ส่งคำขอสำเร็จ!',
    'success.description': 'เราได้รับคำขอใบกำกับภาษีของคุณแล้ว',
    'success.message1': 'เอกสารจะถูกจัดส่งไปยังอีเมล์ที่ท่านได้กรอกข้อมูลไว้',
    'success.message2': 'ท่านสามารถปิดจอภาพนี้ได้ทันที',
    'success.message3': 'กรณีที่ไม่ได้รับเอกสารใน 24 ชั่วโมง',
    'success.message4': 'กรุณาติดต่อฝ่ายลูกค้าสัมพันธ์',
    'success.phone': 'โทร 02-880-8800',
    'success.email': 'E-mail : crmetax@businessplus.co.th',
    'success.hours': 'ทุกวันทำการ เวลา 09:00 น - 17:00 น',
    'success.newRequest': 'ขอใบกำกับภาษีใหม่',

    // ==================== Admin & Dashboard ====================
    // Admin layout
    'admin.title': 'ระบบจัดการใบกำกับภาษี',
    'admin.role.admin': 'ผู้ดูแลระบบ',
    'admin.role.storeOwner': 'เจ้าของร้าน',
    'admin.button.logout': 'ออกจากระบบ',

    // Admin pending approval
    'admin.pending.title': 'รอการอนุมัติ',
    'admin.pending.message.line1': 'บัญชีของคุณยังไม่ได้รับการอนุมัติจากผู้ดูแลระบบ',
    'admin.pending.message.line2': 'กรุณารอการอนุมัติหรือติดต่อผู้ดูแลระบบ',

    // Admin tabs
    'admin.tab.dashboard': 'Dashboard',
    'admin.tab.users': 'จัดการผู้ใช้',
    'admin.tab.stores': 'จัดการร้านค้า',
    'admin.tab.invoices': 'รายการใบกำกับภาษี',
    'admin.tab.tourist': 'e-VRT (Tourist)',
    'admin.tab.reports': 'รายงานสรุป',
    'admin.tab.editData': 'แก้ไขข้อมูลสินค้า/สรุปยอด',

    // Admin - Users tab
    'admin.users.title': 'จัดการผู้ใช้และสิทธิ์',
    'admin.users.description': 'ทั้งหมด {count} คน',
    'admin.users.email': 'อีเมล',
    'admin.users.name': 'ชื่อ',
    'admin.users.role': 'สิทธิ์',
    'admin.users.actions': 'การจัดการ',
    'admin.users.noRole': 'ไม่มีสิทธิ์',
    'admin.users.role.admin': 'ผู้ดูแลระบบ',
    'admin.users.role.storeOwnerWithTaxId': 'เจ้าของร้าน ({posTaxId})',
    'admin.users.changeRole': 'เปลี่ยนสิทธิ์',

    // Admin - Stores tab
    'admin.stores.title': 'จัดการร้านค้า',
    'admin.stores.description': 'ทั้งหมด {count} ร้าน',
    'admin.stores.addStore': 'เพิ่มร้านค้า',
    'admin.stores.taxId': 'เลขผู้เสียภาษี',
    'admin.stores.name': 'ชื่อร้าน',
    'admin.stores.branch': 'สาขา',
    'admin.stores.phone': 'เบอร์โทร',
    'admin.stores.email': 'อีเมล',
    'admin.stores.actions': 'การจัดการ',
    'admin.stores.edit': 'แก้ไข',

    // Admin - Tourist VAT refunds tab
    'admin.tourist.title': 'รายการ e-VAT Refund for Tourist',
    'admin.tourist.total': 'ทั้งหมด {count} รายการ',
    'admin.tourist.export.success': 'ส่งออก {count} รายการเรียบร้อยแล้ว',
    'admin.tourist.export.noData.title': 'ไม่มีข้อมูล',
    'admin.tourist.export.noData.description': 'ไม่พบข้อมูลที่ตรงตามเงื่อนไข กรุณาปรับตัวกรองแล้วลองใหม่',
    'admin.tourist.filter.store': 'เลือกร้านค้า',
    'admin.tourist.filter.allStores': 'ทุกร้านค้า',
    'admin.tourist.table.invoiceNo': 'เลขที่ใบกำกับ',
    'admin.tourist.table.invoiceDate': 'วันที่',
    'admin.tourist.table.storeName': 'ชื่อร้านค้า',
    'admin.tourist.table.touristName': 'ชื่อนักท่องเที่ยว',
    'admin.tourist.table.passportNo': 'Passport',
    'admin.tourist.table.country': 'ประเทศ',
    'admin.tourist.table.totalAmount': 'ยอดรวม',
    'admin.tourist.table.status': 'สถานะ',
    'admin.tourist.table.requestDate': 'วันที่ขอ',
    'admin.tourist.table.actions': 'การจัดการ',
    'admin.tourist.table.view': 'ดู',
    'admin.tourist.empty': 'ยังไม่มีคำขอ e-VAT Refund for Tourist',

    // Admin - generic toasts
    'admin.toast.error.title': 'เกิดข้อผิดพลาด',

    // Dashboard
    'dashboard.filter.selectStore': 'เลือกร้านค้า:',
    'dashboard.filter.allStores': 'ทุกร้านค้า',
    'dashboard.metric.todayRequests': 'คำขอวันนี้',
    'dashboard.metric.thisMonthRequests': 'คำขอเดือนนี้',
    'dashboard.metric.pending': 'รอดำเนินการ',
    'dashboard.metric.thisMonthTotal': 'ยอดรวมเดือนนี้',
    'dashboard.metric.requestsUnit': 'รายการ',
    'dashboard.metric.currencyUnit': 'บาท',
    'dashboard.metric.thisMonth.breakdown': 'รายการ (Tax: {taxCount}, e-VRT: {touristCount})',
    'dashboard.metric.today.breakdown': 'รายการ (Tax: {taxCount}, e-VRT: {touristCount})',

    'dashboard.chart.last7Days.title': 'คำขอ 7 วันล่าสุด',
    'dashboard.chart.last7Days.subtitle': 'จำนวนคำขอใบกำกับภาษีต่อวัน',
    'dashboard.chart.last7Days.tooltipLabel': 'คำขอ',

    'dashboard.chart.statusDistribution.title': 'สัดส่วนสถานะ',
    'dashboard.chart.statusDistribution.subtitle': 'การกระจายตามสถานะคำขอ',
    'dashboard.chart.statusDistribution.noData': 'ไม่มีข้อมูล',

    'dashboard.chart.trend30Days.title': 'แนวโน้มยอดเงิน 30 วัน',
    'dashboard.chart.trend30Days.subtitle': 'ยอดเงินรวมต่อวัน (บาท)',
    'dashboard.chart.trend30Days.tooltipAmount': 'ยอดเงิน',
  },
  en: {
    // Form titles
    'form.title.e_tax_invoice': 'Request e-Tax Invoice',
    'form.title.full_tax_invoice': 'Request Full Tax Invoice',
    
    // Step 1
    'step1.title': 'Short Invoice Information',
    'step1.shortInvoiceNo': 'Short Invoice No.',
    'step1.invoiceDate': 'Invoice Date',
    'step1.amount': 'Invoice Amount',
    'step1.posTaxId': 'Store Tax ID',
    'step1.continue': 'Continue',
    
    // Progress Bar Steps
    'progress.step1': 'Invoice Information',
    'progress.step2': 'Buyer Information',
    'progress.step3': 'Review & Confirm',
    
    // Step 2
    'step2.title': 'Buyer Information',
    'step2.description': 'Please fill in the information to issue a full tax invoice',
    'step2.qrData': 'Data from QR Code',
    'step2.individual': 'Individual',
    'step2.company': 'Company',
    'step2.searchExisting': 'Search Existing Data',
    'step2.search': 'Search',
    'step2.searching': 'Searching...',
    'step2.citizenId': 'Citizen ID',
    'step2.fullName': 'Full Name',
    'step2.companyType': 'Company Type',
    'step2.companyName': 'Company Name',
    'step2.companyTaxId': 'Tax ID',
    'step2.branchNumber': 'Branch Number',
    'step2.branchName': 'Branch Name',
    'step2.address': 'Address',
    'step2.addressLine': 'House No.',
    'step2.villageNo': 'Village No.',
    'step2.road': 'Road',
    'step2.province': 'Province',
    'step2.district': 'District',
    'step2.subDistrict': 'Sub-district',
    'step2.zipCode': 'Postal Code',
    'step2.contact': 'Contact Information',
    'step2.phone': 'Phone Number',
    'step2.email': 'Email',
    'step2.back': 'Back',
    'step2.continue': 'Continue',
    
    // Step 3
    'step3.title': 'Review and Confirm Information',
    'step3.description': 'Please review the information carefully. Once confirmed, it cannot be edited',
    'step3.shortInvoiceInfo': 'Short Invoice Information',
    'step3.buyerInfo': 'Buyer Information',
    'step3.invoiceNo': 'Invoice No.:',
    'step3.date': 'Date:',
    'step3.amount': 'Amount:',
    'step3.storeTaxId': 'Store Tax ID:',
    'step3.type': 'Type:',
    'step3.individual': 'Individual',
    'step3.company': 'Company',
    'step3.fullName': 'Full Name:',
    'step3.citizenId': 'Citizen ID:',
    'step3.companyName': 'Company Name:',
    'step3.taxId': 'Tax ID:',
    'step3.address': 'Address:',
    'step3.phone': 'Phone:',
    'step3.email': 'Email:',
    'step3.note': 'Note:',
    'step3.noteText': 'Once you click "Confirm and Save", you will not be able to edit the information. The system will generate a full tax invoice (PDF) and send the download link to your email or LINE',
    'step3.backBtn': 'Back to Edit',
    'step3.confirmBtn': 'Confirm and Save',
    'step3.savingBtn': 'Saving...',
    'step3.saveSuccess': 'Data saved successfully',
    'step3.saveError': 'An error occurred while saving data',
    
    // Placeholders
    'placeholder.citizenId': 'Enter 13-digit Citizen ID',
    'placeholder.fullName': 'Enter Full Name',
    'placeholder.companyTaxId': 'Enter 13-digit Tax ID',
    'placeholder.companyName': 'Enter Company Name',
    'placeholder.branchNumber': '00000',
    'placeholder.branchName': 'Head Office',
    'placeholder.email': 'example@email.com',
    
    // Validation messages
    'validation.required': 'This field is required',
    'validation.citizenId': 'Citizen ID must be 13 digits',
    'validation.taxId': 'Tax ID must be 13 digits',
    'validation.phone': 'Invalid phone number (must be 9-10 digits)',
    'validation.zipCode': 'Invalid postal code (must be 5 digits)',
    'validation.email': 'Invalid email',
    'validation.branchNumber': 'Branch number must be 5 digits',
    
    // Toast messages
    'toast.searchNotFound': 'Data not found',
    'toast.searchFound': 'Data found and filled in the form',
    'toast.searchError': 'Search error occurred',
    'toast.rdLoading': 'Searching data from Revenue Department...',
    'toast.rdFound': 'Data found from Revenue Department',
    'toast.rdNotFound': 'Data not found from Revenue Department',
    
    // Success Page
    'success.title': 'Request Submitted Successfully!',
    'success.description': 'We have received your tax invoice request',
    'success.message1': 'The document will be sent to the email address you provided',
    'success.message2': 'You can close this screen now',
    'success.message3': 'If you do not receive the document within 24 hours',
    'success.message4': 'Please contact Customer Relations',
    'success.phone': 'Tel: 02-880-8800',
    'success.email': 'E-mail: crmetax@businessplus.co.th',
    'success.hours': 'Business days: 09:00 AM - 05:00 PM',
    'success.newRequest': 'Request New Tax Invoice',

    // ==================== Admin & Dashboard ====================
    // Admin layout
    'admin.title': 'Tax Invoice Management System',
    'admin.role.admin': 'Administrator',
    'admin.role.storeOwner': 'Store Owner',
    'admin.button.logout': 'Sign out',

    // Admin pending approval
    'admin.pending.title': 'Pending Approval',
    'admin.pending.message.line1': 'Your account has not yet been approved by the administrator.',
    'admin.pending.message.line2': 'Please wait for approval or contact your system administrator.',

    // Admin tabs
    'admin.tab.dashboard': 'Dashboard',
    'admin.tab.users': 'User Management',
    'admin.tab.stores': 'Store Management',
    'admin.tab.invoices': 'Tax Invoices',
    'admin.tab.tourist': 'e-VRT (Tourist)',
    'admin.tab.reports': 'Summary Reports',
    'admin.tab.editData': 'Edit Items / Summary',

    // Admin - Users tab
    'admin.users.title': 'User & Role Management',
    'admin.users.description': 'Total {count} users',
    'admin.users.email': 'Email',
    'admin.users.name': 'Name',
    'admin.users.role': 'Role',
    'admin.users.actions': 'Actions',
    'admin.users.noRole': 'No role',
    'admin.users.role.admin': 'Administrator',
    'admin.users.role.storeOwnerWithTaxId': 'Store Owner ({posTaxId})',
    'admin.users.changeRole': 'Change Role',

    // Admin - Stores tab
    'admin.stores.title': 'Store Management',
    'admin.stores.description': 'Total {count} stores',
    'admin.stores.addStore': 'Add Store',
    'admin.stores.taxId': 'Tax ID',
    'admin.stores.name': 'Store Name',
    'admin.stores.branch': 'Branch',
    'admin.stores.phone': 'Phone',
    'admin.stores.email': 'Email',
    'admin.stores.actions': 'Actions',
    'admin.stores.edit': 'Edit',

    // Admin - Tourist VAT refunds tab
    'admin.tourist.title': 'e-VAT Refund for Tourist Requests',
    'admin.tourist.total': 'Total {count} requests',
    'admin.tourist.export.success': 'Exported {count} requests successfully',
    'admin.tourist.export.noData.title': 'No data',
    'admin.tourist.export.noData.description': 'No data matched the current filters. Please adjust filters and try again.',
    'admin.tourist.filter.store': 'Select Store',
    'admin.tourist.filter.allStores': 'All Stores',
    'admin.tourist.table.invoiceNo': 'Invoice No.',
    'admin.tourist.table.invoiceDate': 'Date',
    'admin.tourist.table.storeName': 'Store Name',
    'admin.tourist.table.touristName': 'Tourist Name',
    'admin.tourist.table.passportNo': 'Passport No.',
    'admin.tourist.table.country': 'Country',
    'admin.tourist.table.totalAmount': 'Total Amount',
    'admin.tourist.table.status': 'Status',
    'admin.tourist.table.requestDate': 'Request Date',
    'admin.tourist.table.actions': 'Actions',
    'admin.tourist.table.view': 'View',
    'admin.tourist.empty': 'No e-VAT Refund for Tourist requests yet',

    // Admin - generic toasts
    'admin.toast.error.title': 'Error',

    // Dashboard
    'dashboard.filter.selectStore': 'Select Store:',
    'dashboard.filter.allStores': 'All Stores',
    'dashboard.metric.todayRequests': "Today's Requests",
    'dashboard.metric.thisMonthRequests': 'This Month',
    'dashboard.metric.pending': 'Pending',
    'dashboard.metric.thisMonthTotal': 'This Month Total',
    'dashboard.metric.requestsUnit': 'requests',
    'dashboard.metric.currencyUnit': 'THB',
    'dashboard.metric.thisMonth.breakdown': 'Requests (Tax: {taxCount}, e-VRT: {touristCount})',
    'dashboard.metric.today.breakdown': 'Requests (Tax: {taxCount}, e-VRT: {touristCount})',

    'dashboard.chart.last7Days.title': 'Last 7 Days Requests',
    'dashboard.chart.last7Days.subtitle': 'Daily invoice request count',
    'dashboard.chart.last7Days.tooltipLabel': 'Requests',

    'dashboard.chart.statusDistribution.title': 'Status Distribution',
    'dashboard.chart.statusDistribution.subtitle': 'Distribution by request status',
    'dashboard.chart.statusDistribution.noData': 'No data available',

    'dashboard.chart.trend30Days.title': '30-Day Amount Trend',
    'dashboard.chart.trend30Days.subtitle': 'Daily total amount (THB)',
    'dashboard.chart.trend30Days.tooltipAmount': 'Amount',
  },
  // For now, other languages fallback to English.
  // Keys can be gradually translated while keeping type-safety.
  zh: {},
  lo: {},
  my: {},
};

export const LanguageProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [language, setLanguage] = useState<Language>('th');

  const t = (key: string): string => {
    const current = translations[language] || {};
    // Try current language → EN → TH → key
    return (
      current[key] ||
      translations.en[key] ||
      translations.th[key] ||
      key
    );
  };

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider');
  }
  return context;
};
