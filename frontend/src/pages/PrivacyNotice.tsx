import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Shield, Lock, Eye, Clock, UserCheck, Server, FileText, Globe, Baby, RefreshCw, Phone } from "lucide-react";
import { useNavigate } from "react-router-dom";

export default function PrivacyNotice() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/30 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(-1)}
          className="mb-6 hover:bg-primary/10"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          ย้อนกลับ
        </Button>

        <Card className="shadow-lg border-primary/20">
          <CardHeader className="bg-gradient-to-r from-primary/10 to-primary/5 border-b">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-primary/10 rounded-full">
                <Shield className="w-8 h-8 text-primary" />
              </div>
              <div>
                <CardTitle className="text-2xl md:text-3xl">Privacy Policy</CardTitle>
                <p className="text-muted-foreground mt-1">นโยบายความเป็นส่วนตัว</p>
              </div>
            </div>
          </CardHeader>
          
          <CardContent className="p-6 md:p-8 space-y-8">
            {/* Company Info */}
            <div className="bg-muted/50 p-4 rounded-lg border">
              <p className="font-semibold text-lg">สำหรับบริการ e Tax Invoice</p>
              <p className="text-muted-foreground">โดย บริษัท บิซิเนส แอนด์ เทคโนโลยี่ จำกัด (Business and Technology Co., Ltd.)</p>
              <p className="text-sm text-muted-foreground mt-2">อัปเดตล่าสุด: 7 มกราคม 2569</p>
            </div>

            <p className="text-foreground leading-relaxed">
              บริษัท บิซิเนส แอนด์ เทคโนโลยี่ จำกัด ("บริษัท", "เรา") ให้ความสำคัญกับความเป็นส่วนตัวและความปลอดภัยของข้อมูลส่วนบุคคลของผู้ใช้บริการทุกท่าน 
              นโยบายฉบับนี้อธิบายถึงวิธีการที่บริษัทเก็บ ใช้ เปิดเผย เก็บรักษา และปกป้องข้อมูลส่วนบุคคลที่เกี่ยวข้องกับการออกใบกำกับภาษีอิเล็กทรอนิกส์ (e Tax Invoice) 
              และใบรับอิเล็กทรอนิกส์ (e Receipt) เพื่อให้เป็นไปตามกฎหมายคุ้มครองข้อมูลส่วนบุคคล (PDPA) และข้อกำหนดของกรมสรรพากร
            </p>

            <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
              <p className="text-primary font-medium">
                การใช้บริการของคุณถือว่าคุณยอมรับนโยบายฉบับนี้แล้ว
              </p>
            </div>

            {/* Section 1 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Eye className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">1. ประเภทข้อมูลที่เราเก็บรวบรวม (Data We Collect)</h2>
              </div>
              
              <p className="text-muted-foreground mb-4">บริษัทเก็บข้อมูลที่จำเป็นต่อการให้บริการ e Tax Invoice ดังนี้:</p>
              
              <div className="grid md:grid-cols-2 gap-4">
                <div className="bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-primary mb-3">1.1 ข้อมูลผู้ประกอบการ (Merchant Information)</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ชื่อบริษัท / ชื่อผู้ประกอบการ
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      เลขประจำตัวผู้เสียภาษี
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ที่อยู่ตามทะเบียนภาษี
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ข้อมูลผู้มีอำนาจลงนาม
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ข้อมูลการตั้งค่าระบบ e Tax Invoice
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ข้อมูลลายเซ็นดิจิทัล (Digital Certificate / CA)
                    </li>
                  </ul>
                </div>

                <div className="bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-primary mb-3">1.2 ข้อมูลผู้ซื้อ/ผู้รับบริการ (Customer Information)</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ชื่อ–นามสกุล / ชื่อบริษัท
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      เลขประจำตัวผู้เสียภาษี
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ที่อยู่สำหรับออกใบกำกับภาษี
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      อีเมลหรือช่องทางรับเอกสาร
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ข้อมูลการชำระเงิน (ถ้ามี)
                    </li>
                  </ul>
                </div>

                <div className="bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-primary mb-3">1.3 ข้อมูลเอกสารภาษี (Tax Document Data)</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      รายการสินค้า/บริการ
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      มูลค่าก่อนภาษี
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ภาษีมูลค่าเพิ่ม
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      เลขที่เอกสาร
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ลายเซ็นดิจิทัล
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ไฟล์ XML, PDF/A 3, JSON ตามมาตรฐานกรมสรรพากร
                    </li>
                  </ul>
                </div>

                <div className="bg-muted/30 p-4 rounded-lg border">
                  <h3 className="font-semibold text-primary mb-3">1.4 ข้อมูลระบบและความปลอดภัย</h3>
                  <ul className="space-y-2 text-sm">
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      IP Address
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      Device, Browser, OS
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      Log การใช้งาน
                    </li>
                    <li className="flex items-center gap-2">
                      <span className="w-1.5 h-1.5 bg-primary rounded-full"></span>
                      ข้อมูลการยืนยันตัวตน (Authentication Logs)
                    </li>
                  </ul>
                </div>
              </div>
            </section>

            {/* Section 2 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <UserCheck className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">2. วัตถุประสงค์ในการประมวลผลข้อมูล (Purpose of Processing)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border">
                <p className="mb-3">บริษัทใช้ข้อมูลเพื่อ:</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ออก e Tax Invoice ตามมาตรฐานกรมสรรพากร</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>สร้างไฟล์ XML / PDF สำหรับส่งระบบ e Tax</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ส่งเอกสารให้ผู้ซื้อผ่านอีเมลหรือช่องทางที่กำหนด</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>เก็บรักษาเอกสารภาษีตามกฎหมาย</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ตรวจสอบความถูกต้องและป้องกันการปลอมแปลงเอกสาร</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ให้บริการหลังการขายและสนับสนุนลูกค้า</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ปฏิบัติตามกฎหมายภาษีและคำสั่งของหน่วยงานรัฐ</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>พัฒนาคุณภาพและประสิทธิภาพของระบบ</span>
                  </li>
                </ul>
                <p className="text-primary font-medium pt-3 border-t mt-3">
                  บริษัท ไม่ขายข้อมูลส่วนบุคคล ให้บุคคลที่สาม
                </p>
              </div>
            </section>

            {/* Section 3 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Server className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">3. การเปิดเผยข้อมูลให้บุคคลที่สาม (Data Sharing)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border space-y-3">
                <p>บริษัทอาจเปิดเผยข้อมูลให้:</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>กรมสรรพากร เพื่อส่งเอกสารภาษีตามข้อกำหนด</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ผู้ให้บริการคลาวด์ ที่ใช้จัดเก็บเอกสาร</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ผู้ให้บริการลายเซ็นดิจิทัล (CA Providers)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ผู้ให้บริการระบบความปลอดภัยและโครงสร้างพื้นฐาน</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ผู้ให้บริการชำระเงิน (ถ้ามี)</span>
                  </li>
                </ul>
                <p className="text-muted-foreground pt-2 border-t text-sm">
                  ทุกบุคคลที่สามจะถูกจำกัดการใช้ข้อมูลเฉพาะตามวัตถุประสงค์ที่จำเป็นเท่านั้น
                </p>
              </div>
            </section>

            {/* Section 4 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Globe className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">4. การโอนข้อมูลไปต่างประเทศ (Cross Border Transfer)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border">
                <p className="text-sm leading-relaxed">
                  หากระบบโฮสต์หรือผู้ให้บริการคลาวด์ตั้งอยู่ในต่างประเทศ ข้อมูลอาจถูกประมวลผลนอกประเทศไทย
                </p>
                <p className="text-sm leading-relaxed mt-2">
                  บริษัทจะใช้มาตรการคุ้มครองตามมาตรฐาน PDPA และข้อกำหนดกรมสรรพากร
                </p>
              </div>
            </section>

            {/* Section 5 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">5. ระยะเวลาการเก็บรักษาข้อมูล (Retention)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border">
                <p className="mb-2">บริษัทจะเก็บข้อมูลเอกสารภาษีอย่างน้อย <strong>5–10 ปี</strong> ตามที่กฎหมายกำหนด</p>
                <p className="text-sm text-muted-foreground">
                  เมื่อหมดความจำเป็น ข้อมูลจะถูกลบหรือทำให้ไม่สามารถระบุตัวตนได้
                </p>
              </div>
            </section>

            {/* Section 6 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Lock className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">6. ความปลอดภัยของข้อมูล (Data Security)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border">
                <p className="mb-3">บริษัทใช้มาตรการรักษาความปลอดภัย เช่น:</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>การเข้ารหัสข้อมูล (Encryption in transit & at rest)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>การใช้ลายเซ็นดิจิทัลตามมาตรฐานกรมสรรพากร</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>การจำกัดสิทธิ์เข้าถึงตามบทบาท (RBAC)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>การตรวจสอบ Log และระบบป้องกันการเข้าถึงโดยไม่ได้รับอนุญาต</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ระบบสำรองข้อมูลและแผนกู้คืนระบบ (Disaster Recovery)</span>
                  </li>
                </ul>
              </div>
            </section>

            {/* Section 7 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <UserCheck className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">7. สิทธิของเจ้าของข้อมูล (Your Rights)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border space-y-3">
                <p>คุณสามารถ:</p>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ขอเข้าถึงข้อมูล</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ขอแก้ไขข้อมูล</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ขอให้ลบข้อมูล (ยกเว้นข้อมูลที่กฎหมายกำหนดให้ต้องเก็บ)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ขอระงับการประมวลผล</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ถอนความยินยอม</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="w-1.5 h-1.5 bg-primary rounded-full mt-2"></span>
                    <span>ขอรับสำเนาข้อมูลในรูปแบบอิเล็กทรอนิกส์</span>
                  </li>
                </ul>
                <p className="text-muted-foreground pt-2 border-t text-sm">
                  สามารถติดต่อบริษัทเพื่อใช้สิทธิได้ตามช่องทางด้านล่าง
                </p>
              </div>
            </section>

            {/* Section 8 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Baby className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">8. ผู้เยาว์ (Children's Privacy)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border">
                <p className="text-sm leading-relaxed">
                  บริการนี้ไม่เหมาะสำหรับผู้ที่มีอายุต่ำกว่า 18 ปี
                </p>
                <p className="text-sm leading-relaxed mt-2">
                  หากพบว่ามีการเก็บข้อมูลโดยไม่ได้ตั้งใจ บริษัทจะลบข้อมูลทันที
                </p>
              </div>
            </section>

            {/* Section 9 */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <RefreshCw className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">9. การเปลี่ยนแปลงนโยบาย (Policy Updates)</h2>
              </div>
              <div className="bg-muted/30 p-4 rounded-lg border">
                <p className="text-sm leading-relaxed">
                  บริษัทอาจปรับปรุงนโยบายนี้เป็นครั้งคราว
                </p>
                <p className="text-sm leading-relaxed mt-2">
                  เมื่อมีการเปลี่ยนแปลงสำคัญ บริษัทจะแจ้งให้ทราบผ่านหน้าเว็บไซต์หรือช่องทางที่เหมาะสม
                </p>
              </div>
            </section>

            {/* Section 10 - Contact */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <div className="p-2 bg-primary/10 rounded-lg">
                  <Phone className="w-5 h-5 text-primary" />
                </div>
                <h2 className="text-xl font-bold">10. ช่องทางติดต่อ (Contact Information)</h2>
              </div>
              <div className="bg-gradient-to-r from-primary/10 to-primary/5 p-4 rounded-lg border border-primary/20">
                <p className="font-semibold text-lg">บริษัท บิซิเนส แอนด์ เทคโนโลยี่ จำกัด</p>
                <p className="text-muted-foreground">Business and Technology Co., Ltd.</p>
                <div className="mt-4 space-y-2">
                  <p className="flex items-center gap-2">
                    <span className="font-medium">อีเมล:</span>
                    <a href="mailto:requestetax@bplus.co.th" className="text-primary hover:underline">
                      requestetax@bplus.co.th
                    </a>
                  </p>
                  <p className="flex items-center gap-2">
                    <span className="font-medium">โทร:</span>
                    <a href="tel:+66-2880-8800" className="text-primary hover:underline">
                      +66-2880-8800
                    </a>
                  </p>
                </div>
              </div>
            </section>

          </CardContent>
        </Card>
      </div>
    </div>
  );
}
