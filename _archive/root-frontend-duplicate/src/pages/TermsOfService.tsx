import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, FileText, Scale, Shield, AlertTriangle, Clock, Edit, XCircle, Link2, Ban, Power, RefreshCw, AlertOctagon, Lock, Gavel, Mail, Phone } from "lucide-react";

const TermsOfService = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <Button
            variant="ghost"
            onClick={() => navigate(-1)}
            className="mb-4 hover:bg-muted"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            ย้อนกลับ
          </Button>
          
          <Card className="border-primary/20 bg-gradient-to-r from-primary/5 to-primary/10">
            <CardHeader className="text-center pb-4">
              <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <Scale className="h-8 w-8 text-primary" />
              </div>
              <CardTitle className="text-2xl md:text-3xl text-primary">
                Terms of Service
              </CardTitle>
              <p className="text-lg text-muted-foreground">
                ข้อกำหนดและเงื่อนไขการให้บริการ
              </p>
            </CardHeader>
            <CardContent className="text-center space-y-2">
              <p className="text-sm text-muted-foreground">
                อัปเดตล่าสุด: 7 มกราคม 2569
              </p>
              <p className="text-sm">
                ยินดีต้อนรับสู่บริการ{" "}
                <a href="https://requestetax.bplus.co.th" className="text-primary hover:underline font-medium">
                  https://requestetax.bplus.co.th
                </a>{" "}
                ("บริการ")
              </p>
              <p className="text-sm text-muted-foreground mt-4 max-w-2xl mx-auto">
                การเข้าถึงหรือใช้งานบริการนี้ถือว่าท่านได้อ่าน ทำความเข้าใจ และยอมรับข้อกำหนดและเงื่อนไขทั้งหมดในเอกสารฉบับนี้ หากท่านไม่ยอมรับข้อกำหนดใด ๆ โปรดหยุดใช้งานบริการทันที
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Terms Sections */}
        <div className="space-y-6">
          {/* Section 1: คำจำกัดความ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                1. คำจำกัดความ (Definitions)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>"ผู้ให้บริการ"</strong> หมายถึง ผู้พัฒนาและผู้ดูแลระบบ https://requestetax.bplus.co.th</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>"ผู้ใช้บริการ"</strong> หมายถึง บุคคลหรือองค์กรที่เข้าถึงหรือใช้บริการ</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>"ข้อมูลผู้ใช้"</strong> หมายถึง ข้อมูลที่ผู้ใช้กรอก อัปโหลด หรือส่งผ่านระบบ</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span><strong>"เอกสารภาษี"</strong> หมายถึง e Tax Invoice, e Receipt, XML, PDF หรือข้อมูลอื่นที่เกี่ยวข้องกับการออกเอกสารภาษีอิเล็กทรอนิกส์</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 2: ขอบเขตการให้บริการ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Scale className="h-4 w-4 text-primary" />
                </div>
                2. ขอบเขตการให้บริการ (Scope of Service)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                บริการนี้จัดทำขึ้นเพื่ออำนวยความสะดวกในการกรอกข้อมูลภาษี สร้างเอกสารภาษีอิเล็กทรอนิกส์ และจัดเตรียมข้อมูลในรูปแบบที่สอดคล้องกับข้อกำหนดของกรมสรรพากร
              </p>
              <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                <p className="text-sm text-destructive font-medium">
                  บริการนี้ <strong>ไม่ใช่</strong>บริการตรวจสอบความถูกต้องของข้อมูลภาษี และ <strong>ไม่ใช่</strong>บริการให้คำปรึกษาทางภาษี
                </p>
              </div>
              <p className="text-sm text-muted-foreground">
                ผู้ใช้บริการต้องตรวจสอบข้อมูลทั้งหมดก่อนยืนยันการส่งหรือดาวน์โหลดเอกสาร
              </p>
            </CardContent>
          </Card>

          {/* Section 3: การยอมรับเงื่อนไข */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Shield className="h-4 w-4 text-primary" />
                </div>
                3. การยอมรับเงื่อนไข (Acceptance of Terms)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                การใช้งานบริการนี้ถือว่าผู้ใช้บริการยอมรับข้อกำหนดทั้งหมด
              </p>
              <p className="text-sm text-muted-foreground">
                หากไม่ยอมรับ ผู้ใช้บริการต้องหยุดใช้งานทันที
              </p>
            </CardContent>
          </Card>

          {/* Section 4: สิทธิในทรัพย์สินทางปัญญา */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <FileText className="h-4 w-4 text-primary" />
                </div>
                4. สิทธิในทรัพย์สินทางปัญญา (Intellectual Property Rights)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-3 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ระบบ เว็บไซต์ โค้ด โปรแกรม รูปแบบเอกสาร เทมเพลต UI/UX และเนื้อหาทั้งหมดเป็นทรัพย์สินของผู้ให้บริการ</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ผู้ใช้บริการมีสิทธิ์ใช้งานเพื่อวัตถุประสงค์ส่วนบุคคลหรือภายในองค์กรเท่านั้น</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ห้ามคัดลอก ดัดแปลง เผยแพร่ ทำซ้ำ หรือใช้เพื่อการค้าโดยไม่ได้รับอนุญาตเป็นลายลักษณ์อักษร</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 5: ความถูกต้องของข้อมูล */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <AlertTriangle className="h-4 w-4 text-primary" />
                </div>
                5. ความถูกต้องของข้อมูล (User Responsibility)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                ผู้ใช้บริการต้องรับผิดชอบต่อข้อมูลที่กรอกหรือส่งเข้าระบบทั้งหมด รวมถึง:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ชื่อ–นามสกุล</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>เลขประจำตัวผู้เสียภาษี</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ที่อยู่</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>รายการสินค้า/บริการ</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ข้อมูลภาษีอื่น ๆ</span>
                </li>
              </ul>
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
                <p className="text-sm text-amber-700 dark:text-amber-400">
                  หากข้อมูลผิดพลาด ไม่ครบถ้วน หรือไม่ถูกต้อง อาจทำให้เอกสารภาษีล่าช้า หรือไม่สามารถออกได้
                </p>
              </div>
              <p className="text-sm text-muted-foreground font-medium">
                ผู้ให้บริการ <strong>ไม่รับผิดชอบ</strong>ต่อความผิดพลาดที่เกิดจากข้อมูลที่ผู้ใช้กรอกเอง
              </p>
            </CardContent>
          </Card>

          {/* Section 6: ระยะเวลาการยื่นคำขอ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Clock className="h-4 w-4 text-primary" />
                </div>
                6. ระยะเวลาการยื่นคำขอเอกสารภาษี (Submission Window)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                ผู้ใช้บริการต้องยื่นคำขอออกเอกสารภาษีภายในระยะเวลาที่ระบบกำหนด เช่น:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ภายใน 7 วัน หลังการทำรายการ</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>หรือภายในเวลาที่ผู้ให้บริการประกาศไว้ในระบบ</span>
                </li>
              </ul>
              <p className="text-sm text-muted-foreground font-medium">
                หากยื่นล่าช้า ผู้ให้บริการมีสิทธิ์ปฏิเสธการออกเอกสารภาษี
              </p>
            </CardContent>
          </Card>

          {/* Section 7: การแก้ไขข้อมูลผิด */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Edit className="h-4 w-4 text-primary" />
                </div>
                7. การแก้ไขข้อมูลผิด (Correction of Errors)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                หากผู้ใช้บริการกรอกข้อมูลผิดและต้องการแก้ไข:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ต้องยื่นคำขอใหม่ภายในระยะเวลาที่กำหนด</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ผู้ให้บริการมีสิทธิ์พิจารณาอนุมัติหรือปฏิเสธ</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ผู้ให้บริการอาจเรียกเก็บค่าธรรมเนียมในการออกเอกสารใหม่</span>
                </li>
              </ul>
              <p className="text-sm text-muted-foreground font-medium">
                หากเกินกำหนดเวลา ผู้ให้บริการมีสิทธิ์ปฏิเสธการออกเอกสารใหม่ทุกกรณี
              </p>
            </CardContent>
          </Card>

          {/* Section 8: การปฏิเสธการออกเอกสาร */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <XCircle className="h-4 w-4 text-primary" />
                </div>
                8. การปฏิเสธการออกเอกสารภาษี (Rejection Conditions)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                ผู้ให้บริการมีสิทธิ์ปฏิเสธการออกเอกสารภาษีในกรณีต่อไปนี้:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ใบเสร็จหรือข้อมูลอ้างอิงสูญหาย/ชำรุด</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ข้อมูลไม่สามารถตรวจสอบได้</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>พบความผิดปกติหรือพฤติกรรมที่อาจเข้าข่ายทุจริต</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ผู้ใช้บริการละเมิดเงื่อนไขการใช้งาน</span>
                </li>
              </ul>
              <p className="text-sm text-muted-foreground font-medium">
                ผู้ใช้บริการไม่สามารถเรียกร้องค่าเสียหายใด ๆ จากการปฏิเสธดังกล่าว
              </p>
            </CardContent>
          </Card>

          {/* Section 9: การเชื่อมโยงไปยังบุคคลที่สาม */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Link2 className="h-4 w-4 text-primary" />
                </div>
                9. การเชื่อมโยงไปยังเว็บไซต์บุคคลที่สาม (Third Party Links)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                บริการอาจเชื่อมโยงไปยังเว็บไซต์หรือระบบของบุคคลที่สาม
              </p>
              <p className="text-sm text-muted-foreground">
                ผู้ให้บริการ <strong>ไม่รับรอง ไม่รับประกัน และไม่รับผิดชอบ</strong> ต่อเนื้อหา ความถูกต้อง หรือความปลอดภัยของเว็บไซต์เหล่านั้น
              </p>
              <p className="text-sm text-muted-foreground font-medium">
                ผู้ใช้บริการรับความเสี่ยงเองทั้งหมด
              </p>
            </CardContent>
          </Card>

          {/* Section 10: ข้อห้ามการใช้งาน */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Ban className="h-4 w-4 text-primary" />
                </div>
                10. ข้อห้ามการใช้งาน (Prohibited Use)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                ผู้ใช้บริการต้องไม่ใช้บริการเพื่อ:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>กระทำการผิดกฎหมาย</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>ละเมิดทรัพย์สินทางปัญญา</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>ส่งข้อมูลเท็จ หยาบคาย หรือไม่เหมาะสม</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>พยายามเจาะระบบหรือทำลายความปลอดภัย</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-destructive mt-1">•</span>
                  <span>ใช้ระบบเพื่อวัตถุประสงค์ที่ไม่เกี่ยวข้องกับการออกเอกสารภาษี</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 11: การระงับหรือยกเลิกการให้บริการ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Power className="h-4 w-4 text-primary" />
                </div>
                11. การระงับหรือยกเลิกการให้บริการ (Suspension & Termination)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                ผู้ให้บริการมีสิทธิ์ระงับหรือยกเลิกการใช้งานของผู้ใช้บริการทันที หากพบว่า:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ผู้ใช้บริการละเมิดเงื่อนไข</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>มีพฤติกรรมที่อาจก่อให้เกิดความเสียหาย</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>มีการใช้งานผิดวัตถุประสงค์</span>
                </li>
              </ul>
            </CardContent>
          </Card>

          {/* Section 12: การเปลี่ยนแปลงบริการและเงื่อนไข */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <RefreshCw className="h-4 w-4 text-primary" />
                </div>
                12. การเปลี่ยนแปลงบริการและเงื่อนไข (Modification of Terms)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                ผู้ให้บริการมีสิทธิ์แก้ไข เปลี่ยนแปลง หรือยกเลิกเงื่อนไขได้ทุกเมื่อ
              </p>
              <p className="text-sm text-muted-foreground">
                การใช้งานต่อหลังมีการเปลี่ยนแปลงถือว่าผู้ใช้บริการยอมรับเงื่อนไขใหม่แล้ว
              </p>
            </CardContent>
          </Card>

          {/* Section 13: การจำกัดความรับผิด */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <AlertOctagon className="h-4 w-4 text-primary" />
                </div>
                13. การจำกัดความรับผิด (Limitation of Liability)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                ผู้ให้บริการ <strong>ไม่รับผิดชอบ</strong> ต่อความเสียหายใด ๆ ที่เกิดจาก:
              </p>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ข้อมูลที่ผู้ใช้กรอกผิด</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ความล่าช้าในการประมวลผล</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>ระบบของกรมสรรพากรหรือบุคคลที่สาม</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>เหตุสุดวิสัย เช่น ระบบล่ม ไฟดับ ภัยพิบัติ</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary mt-1">•</span>
                  <span>การใช้งานผิดวิธีของผู้ใช้บริการ</span>
                </li>
              </ul>
              <div className="bg-muted/50 border rounded-lg p-4">
                <p className="text-sm text-muted-foreground">
                  บริการนี้ให้ <strong>"ตามสภาพ (as-is)"</strong> โดยไม่มีการรับประกันใด ๆ
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Section 14: การคุ้มครองข้อมูลส่วนบุคคล */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Lock className="h-4 w-4 text-primary" />
                </div>
                14. การคุ้มครองข้อมูลส่วนบุคคล (Privacy & PDPA)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                การเก็บ ใช้ และเปิดเผยข้อมูลส่วนบุคคลเป็นไปตาม Privacy Policy ของบริการ
              </p>
              <p className="text-sm text-muted-foreground">
                ผู้ใช้บริการสามารถอ่านรายละเอียดได้ที่:{" "}
                <a 
                  href="/privacy-notice" 
                  className="text-primary hover:underline font-medium"
                  onClick={(e) => {
                    e.preventDefault();
                    navigate("/privacy-notice");
                  }}
                >
                  Privacy Notice
                </a>
              </p>
            </CardContent>
          </Card>

          {/* Section 15: กฎหมายที่ใช้บังคับ */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Gavel className="h-4 w-4 text-primary" />
                </div>
                15. กฎหมายที่ใช้บังคับ (Governing Law)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-sm text-muted-foreground">
                ข้อกำหนดนี้อยู่ภายใต้กฎหมายไทย
              </p>
              <p className="text-sm text-muted-foreground">
                ข้อพิพาทใด ๆ ให้อยู่ในอำนาจศาลไทย
              </p>
            </CardContent>
          </Card>

          {/* Section 16: ช่องทางติดต่อ */}
          <Card className="border-primary/20">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-lg">
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <Mail className="h-4 w-4 text-primary" />
                </div>
                16. ช่องทางติดต่อ (Contact Information)
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                หากมีคำถามเกี่ยวกับเงื่อนไขการให้บริการ กรุณาติดต่อ:
              </p>
              <div className="bg-primary/5 rounded-lg p-4 space-y-3">
                <p className="text-sm font-medium">
                  ทีมผู้ดูแลระบบ https://requestetax.bplus.co.th
                </p>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Mail className="h-4 w-4 text-primary" />
                  <a href="mailto:requestetax@bplus.co.th" className="hover:text-primary hover:underline">
                    requestetax@bplus.co.th
                  </a>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Phone className="h-4 w-4 text-primary" />
                  <a href="tel:+6628808800" className="hover:text-primary hover:underline">
                    +66-2880-8800
                  </a>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <Button
            variant="outline"
            onClick={() => navigate(-1)}
            className="hover:bg-muted"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            ย้อนกลับ
          </Button>
        </div>
      </div>
    </div>
  );
};

export default TermsOfService;
