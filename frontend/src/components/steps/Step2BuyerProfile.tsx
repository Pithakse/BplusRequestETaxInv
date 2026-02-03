import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BuyerData, EntityType } from "@/types/invoice";
import { validateCitizenId, validateTaxId, validatePhone, validateZipCode, validateEmail } from "@/lib/validation";
import { AlertCircle, Search, FileCheck } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ShortInvoiceData } from "@/types/invoice";
import { buyerService } from "@/services/buyer.service";
import { companyRegistryService } from "@/services/company-registry.service";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { useLanguage } from "@/contexts/LanguageContext";
import { 
  getAllProvinces, 
  getDistrictsByProvince, 
  getSubDistrictsByDistrict,
  getPostalCode,
  type Province,
  type District,
  type SubDistrict
} from "@/data/thailand-address-helper";

interface Step2Props {
  onNext: (data: BuyerData) => void;
  onBack: () => void;
  initialData?: BuyerData;
  shortInvoiceData?: ShortInvoiceData;
  isFromQr?: boolean;
}

export const Step2BuyerProfile = ({ onNext, onBack, initialData, shortInvoiceData, isFromQr = false }: Step2Props) => {
  const { t } = useLanguage();
  const [entityType, setEntityType] = useState<EntityType>(initialData?.entityType || "company");
  const [isSearching, setIsSearching] = useState(false);
  const [searchKey, setSearchKey] = useState("");
  const [searchResults, setSearchResults] = useState<BuyerData[]>([]);
  const [showResultsDialog, setShowResultsDialog] = useState(false);
  const [isDbdSearching, setIsDbdSearching] = useState(false);
  const [dbdTaxId, setDbdTaxId] = useState("");
  const [dbdBranchNo, setDbdBranchNo] = useState("00000");
  
  // Address cascading states
  const [allProvinces] = useState<Province[]>(() => getAllProvinces());
  const [selectedProvince, setSelectedProvince] = useState<string>(initialData?.province || "");
  const [selectedDistrict, setSelectedDistrict] = useState<string>(initialData?.district || "");
  const [availableDistricts, setAvailableDistricts] = useState<District[]>([]);
  const [availableSubDistricts, setAvailableSubDistricts] = useState<SubDistrict[]>([]);

  const {
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
    setError,
  } = useForm<any>({
    defaultValues: initialData || { 
      entityType,
      branchNumber: '00000',
      branchName: 'สำนักงานใหญ่'
    },
  });

  const handleSearch = async () => {
    if (!searchKey.trim()) {
      toast.error(t('validation.required'));
      return;
    }

    setIsSearching(true);
    
    try {
      // ค้นหาจากฐานข้อมูล buyer_profiles (รองรับทั้งเลขผู้เสียภาษีและเบอร์โทร)
      const buyers = await buyerService.searchBuyer(searchKey, entityType, shortInvoiceData?.posTaxId || '');
      
      if (buyers && buyers.length > 0) {
        if (buyers.length === 1) {
          // พบข้อมูล 1 รายการ - เติมข้อมูลลงฟอร์มทันที
          const buyer = buyers[0];
          fillFormWithBuyerData(buyer);
          toast.success(t('toast.searchFound'));
        } else {
          // พบข้อมูลมากกว่า 1 รายการ - แสดงให้เลือก
          setSearchResults(buyers);
          setShowResultsDialog(true);
        }
        return;
      }
      
      // ไม่พบข้อมูลทั้งในระบบ
      toast.info(t('toast.searchNotFound'));
    } catch (error) {
      toast.error(t('toast.searchError'));
    } finally {
      setIsSearching(false);
    }
  };

  const fillFormWithBuyerData = (buyer: BuyerData) => {
    // เติมข้อมูลลงฟอร์ม
    Object.keys(buyer).forEach((key) => {
      setValue(key, buyer[key as keyof BuyerData]);
    });
    
    // Update cascading dropdowns
    if (buyer.province) {
      setSelectedProvince(buyer.province);
      const districts = getDistrictsByProvince(buyer.province);
      setAvailableDistricts(districts);
      
      if (buyer.district) {
        setSelectedDistrict(buyer.district);
        const subDistricts = getSubDistrictsByDistrict(buyer.district, buyer.province);
        setAvailableSubDistricts(subDistricts);
      }
    }
  };

  const handleSelectBuyer = (buyer: BuyerData) => {
    fillFormWithBuyerData(buyer);
    setShowResultsDialog(false);
    toast.success(t('toast.searchFound'));
  };

  const handleDbdSearch = async () => {
    if (!dbdTaxId.trim() || (dbdTaxId.length !== 12 && dbdTaxId.length !== 13)) {
      toast.error('กรุณากรอกเลขผู้เสียภาษี 13 หลัก');
      return;
    }

    if (!dbdBranchNo.trim() || dbdBranchNo.length !== 5 || !/^\d{5}$/.test(dbdBranchNo)) {
      toast.error('กรุณากรอกเลขสาขา 5 หลัก');
      return;
    }

    setIsDbdSearching(true);
    
    try {
      const isHeadOffice = dbdBranchNo === '00000' || dbdBranchNo === '0';
      
      // Show appropriate loading message based on which API will be used
      if (isHeadOffice) {
        toast.info('กำลังค้นหาข้อมูล...', {
          description: 'กำลังตรวจสอบจากกรมพัฒนาธุรกิจการค้า (DBD)',
          duration: 3000,
        });
      } else {
        toast.info('กำลังค้นหาข้อมูล...', {
          description: 'กำลังตรวจสอบจากกรมสรรพากร (RD)',
          duration: 3000,
        });
      }
      
      const companyInfo = await companyRegistryService.searchCompanyByBranch(dbdTaxId, dbdBranchNo);
      
      if (companyInfo && companyInfo.companyName && companyInfo.companyName.trim() !== '') {
        // Update cascading dropdowns FIRST
        const districts = getDistrictsByProvince(companyInfo.province);
        setAvailableDistricts(districts);
        setSelectedProvince(companyInfo.province);
        
        const subDistricts = getSubDistrictsByDistrict(companyInfo.district, companyInfo.province);
        setAvailableSubDistricts(subDistricts);
        setSelectedDistrict(companyInfo.district);
        
        // Then set form values
        setValue('companyTaxId', companyInfo.companyTaxId);
        setValue('companyName', companyInfo.companyName);
        setValue('addressLine', companyInfo.addressLine);
        setValue('province', companyInfo.province);
        setValue('district', companyInfo.district);
        setValue('subDistrict', companyInfo.subDistrict);
        setValue('branchNumber', companyInfo.branchNumber);
        setValue('branchName', companyInfo.branchName);
        
        // Lookup รหัสไปรษณีย์จาก thailand-geography
        const postalCode = getPostalCode(companyInfo.subDistrict, companyInfo.district, companyInfo.province);
        if (postalCode) {
          setValue('zipCode', postalCode);
        }
        
        // Show success message with API source
        if (isHeadOffice) {
          toast.success('พบข้อมูลจากกรมพัฒนาธุรกิจการค้า');
        } else {
          toast.success('พบข้อมูลจากกรมสรรพากร');
        }
      } else {
        // Not found
        if (isHeadOffice) {
          toast.info('ไม่พบข้อมูลจากกรมพัฒนาธุรกิจการค้า กรุณากรอกข้อมูลด้วยตนเอง');
        } else {
          toast.info('ไม่พบข้อมูลจากกรมสรรพากร กรุณากรอกข้อมูลด้วยตนเอง');
        }
      }
    } catch (error) {
      
      // Show user-friendly error message about temporary API unavailability
      toast.error('ระบบตรวจสอบข้อมูลนิติบุคคลไม่พร้อมใช้งานชั่วคราว', {
        description: 'กรุณาลองใหม่อีกครั้งในภายหลัง หรือกรอกข้อมูลที่อยู่ด้วยตนเอง',
        duration: 7000,
      });
    } finally {
      setIsDbdSearching(false);
    }
  };

  // Handle province selection
  const handleProvinceChange = (province: string) => {
    setSelectedProvince(province);
    setSelectedDistrict("");
    setValue("province", province);
    setValue("district", "");
    setValue("subDistrict", "");
    setValue("zipCode", "");
    
    const districts = getDistrictsByProvince(province);
    setAvailableDistricts(districts);
    setAvailableSubDistricts([]);
  };

  // Handle district selection
  const handleDistrictChange = (district: string) => {
    setSelectedDistrict(district);
    setValue("district", district);
    setValue("subDistrict", "");
    setValue("zipCode", "");
    
    const subDistricts = getSubDistrictsByDistrict(district, selectedProvince);
    setAvailableSubDistricts(subDistricts);
  };

  // Handle sub-district selection
  const handleSubDistrictChange = (subDistrict: string) => {
    setValue("subDistrict", subDistrict);
    
    const subDistrictData = availableSubDistricts.find(sd => sd.nameTh === subDistrict);
    if (subDistrictData) {
      setValue("zipCode", subDistrictData.postalCode);
    }
  };

  // Initialize cascading dropdowns if initialData exists
  useEffect(() => {
    if (initialData?.province) {
      const districts = getDistrictsByProvince(initialData.province);
      setAvailableDistricts(districts);
      
      if (initialData.district) {
        const subDistricts = getSubDistrictsByDistrict(initialData.district, initialData.province);
        setAvailableSubDistricts(subDistricts);
      }
    }
  }, [initialData]);

  const onSubmit = (data: any) => {
    const buyerData = { ...data, entityType };

    // ===== ปัญหาที่ 4: Validate ที่อยู่ (บังคับทุก entity type) =====
    if (!buyerData.province || buyerData.province.trim() === '') {
      toast.error("กรุณาเลือกจังหวัด");
      return;
    }

    if (!buyerData.district || buyerData.district.trim() === '') {
      toast.error("กรุณาเลือกอำเภอ/เขต");
      return;
    }

    if (!buyerData.subDistrict || buyerData.subDistrict.trim() === '') {
      toast.error("กรุณาเลือกตำบล/แขวง");
      return;
    }

    // Validate based on entity type
    if (entityType === "individual") {
      if (!validateCitizenId(buyerData.citizenId)) {
        setError("citizenId", { type: "manual", message: t('validation.citizenId') });
        return;
      }
    } else {
      if (!validateTaxId(buyerData.companyTaxId)) {
        setError("companyTaxId", { type: "manual", message: t('validation.taxId') });
        return;
      }
      
      // Validate branch number
      if (buyerData.branchNumber && !/^\d{5}$/.test(buyerData.branchNumber)) {
        setError("branchNumber", { type: "manual", message: t('validation.branchNumber') });
        return;
      }
    }

    if (!validatePhone(buyerData.phone)) {
      setError("phone", { type: "manual", message: t('validation.phone') });
      return;
    }

    if (!validateZipCode(buyerData.zipCode)) {
      setError("zipCode", { type: "manual", message: t('validation.zipCode') });
      return;
    }

    // Email is now required
    if (!buyerData.email) {
      setError("email", { type: "manual", message: t('validation.required') });
      return;
    }

    if (!validateEmail(buyerData.email)) {
      setError("email", { type: "manual", message: t('validation.email') });
      return;
    }

    onNext(buyerData as BuyerData);
  };

  return (
    <Card className="max-w-2xl mx-auto">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-2xl">{t('step2.title')}</CardTitle>
            <CardDescription>{t('step2.description')}</CardDescription>
          </div>
          <LanguageSwitcher />
        </div>
      </CardHeader>
      <CardContent>
        {/* Show QR Code info if loaded from QR */}
        {shortInvoiceData && (
          <Alert className="mb-6 border-primary bg-primary/5">
            <FileCheck className="h-5 w-5 text-primary" />
            <AlertTitle className="text-base font-semibold">{t('step2.qrData')}</AlertTitle>
            <AlertDescription className="mt-2 space-y-1">
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-muted-foreground">{t('step1.shortInvoiceNo')}:</span>
                  <p className="font-medium">{shortInvoiceData.shortInvoiceNo}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('step1.invoiceDate')}:</span>
                  <p className="font-medium">{new Date(shortInvoiceData.invoiceDate).toLocaleDateString('th-TH', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('step1.amount')}:</span>
                  <p className="font-medium">{shortInvoiceData.amount.toLocaleString('th-TH', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })} บาท</p>
                </div>
                <div>
                  <span className="text-muted-foreground">{t('step1.posTaxId')}:</span>
                  <p className="font-medium">{shortInvoiceData.posTaxId}</p>
                </div>
              </div>
              {!isFromQr && (
                <Button 
                  type="button"
                  variant="link" 
                  onClick={onBack} 
                  className="h-auto p-0 mt-2 text-primary"
                >
                  {t('step2.back')}
                </Button>
              )}
            </AlertDescription>
          </Alert>
        )}
        <Tabs value={entityType} onValueChange={(v) => setEntityType(v as EntityType)} className="mb-6">
          <TabsList className="grid w-full grid-cols-2 h-12">
            <TabsTrigger value="individual" className="text-base">{t('step2.individual')}</TabsTrigger>
            <TabsTrigger value="company" className="text-base">{t('step2.company')}</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Search Section 1: From buyer_profiles (Company only - PDPA compliance) */}
        {entityType === "company" && (
          <div className="mb-4 p-4 bg-muted rounded-lg">
            <Label className="text-sm font-semibold mb-2 block">
              ค้นหาจากข้อมูลที่บันทึกไว้ (เลขผู้เสียภาษี หรือ เบอร์โทรศัพท์)
            </Label>
            <div className="flex gap-2">
              <Input
                placeholder="เลขผู้เสียภาษี 13 หลัก หรือ เบอร์โทรศัพท์ 10 หลัก"
                value={searchKey}
                onChange={(e) => setSearchKey(e.target.value)}
                className="h-11 font-mono text-base tracking-wider"
                maxLength={13}
              />
              <Button onClick={handleSearch} disabled={isSearching} variant="secondary" className="h-11 whitespace-nowrap">
                <Search className="w-4 h-4 mr-2" />
                {isSearching ? t('step2.searching') : "ค้นหา"}
              </Button>
            </div>
          </div>
        )}

        {/* Search Section 2: From Revenue Department (Company only - Tax ID + Branch Number) */}
        {entityType === "company" && (
          <div className="mb-6 p-4 bg-muted rounded-lg border-2 border-primary/20">
            <Label className="text-sm font-semibold mb-2 block text-primary">
              ค้นหาจากกรมสรรพากร (เลขผู้เสียภาษี + เลขสาขา)
            </Label>
            <div className="space-y-2">
              <div className="flex gap-2">
                <Input
                  placeholder="เลขผู้เสียภาษี 13 หลัก"
                  value={dbdTaxId}
                  onChange={(e) => setDbdTaxId(e.target.value)}
                  className="h-11 font-mono text-base tracking-wider flex-1"
                  maxLength={15}
                />
                <Input
                  placeholder="สาขา 5 หลัก"
                  value={dbdBranchNo}
                  onChange={(e) => setDbdBranchNo(e.target.value)}
                  className="h-11 font-mono text-base tracking-wider w-24"
                  maxLength={5}
                />
              </div>
              <Button onClick={handleDbdSearch} disabled={isDbdSearching} variant="default" className="h-11 w-full">
                <Search className="w-4 h-4 mr-2" />
                {isDbdSearching 
                  ? "กำลังค้นหา..." 
                  : (dbdBranchNo === '00000' || dbdBranchNo === '0' 
                      ? "ค้นหาจาก DBD" 
                      : "ค้นหาจาก RD")
                }
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {dbdBranchNo === '00000' || dbdBranchNo === '0'
                ? "* สำนักงานใหญ่: ค้นหาจากกรมพัฒนาธุรกิจการค้า (DBD)"
                : "* สาขา: ค้นหาจากกรมสรรพากร (RD)"
              }
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          {entityType === "individual" ? (
            <>
              <div className="space-y-2">
                <Label htmlFor="fullName">{t('step2.fullName')} *</Label>
                <Input
                  id="fullName"
                  {...register("fullName", { required: t('validation.required') })}
                  placeholder={t('placeholder.fullName')}
                  className="h-11"
                />
                {errors.fullName && typeof errors.fullName.message === 'string' && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.fullName.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="citizenId">{t('step2.citizenId')} *</Label>
                <Input
                  id="citizenId"
                  {...register("citizenId", { required: t('validation.required') })}
                  placeholder={t('placeholder.citizenId')}
                  maxLength={13}
                  className="h-11 font-mono text-base tracking-wider"
                />
                {errors.citizenId && typeof errors.citizenId.message === 'string' && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.citizenId.message}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="space-y-2">
                <Label htmlFor="companyType">{t('step2.companyType')} *</Label>
                <Select onValueChange={(value) => setValue("companyType", value)} defaultValue={watch("companyType")}>
                  <SelectTrigger className="h-11">
                    <SelectValue placeholder={t('step2.companyType')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="shop">ร้านค้า / Shop</SelectItem>
                    <SelectItem value="limited">ห้างหุ้นส่วนจำกัด / Limited Partnership</SelectItem>
                    <SelectItem value="company">บริษัทจำกัด / Company Limited</SelectItem>
                    <SelectItem value="public_company">บริษัทมหาชน / Public Company Limited</SelectItem>
                  </SelectContent>
                </Select>
                {errors.companyType && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {t('validation.required')}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyName">{t('step2.companyName')} *</Label>
                <Input
                  id="companyName"
                  {...register("companyName", { required: t('validation.required') })}
                  placeholder={t('placeholder.companyName')}
                  className="h-11"
                />
                {errors.companyName && typeof errors.companyName.message === 'string' && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.companyName.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="companyTaxId">{t('step2.companyTaxId')} *</Label>
                <Input
                  id="companyTaxId"
                  {...register("companyTaxId", { required: t('validation.required') })}
                  placeholder={t('placeholder.companyTaxId')}
                  maxLength={13}
                  className="h-11 font-mono text-base tracking-wider"
                />
                {errors.companyTaxId && typeof errors.companyTaxId.message === 'string' && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.companyTaxId.message}
                  </p>
                )}
              </div>

              {/* Branch fields */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="branchNumber">{t('step2.branchNumber')} *</Label>
                  <Input
                    id="branchNumber"
                    {...register("branchNumber", { required: t('validation.required') })}
                    placeholder={t('placeholder.branchNumber')}
                    maxLength={5}
                    defaultValue="00000"
                    className="h-11 font-mono text-base"
                  />
                  {errors.branchNumber && typeof errors.branchNumber.message === 'string' && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.branchNumber.message}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="branchName">{t('step2.branchName')} *</Label>
                  <Input
                    id="branchName"
                    {...register("branchName", { required: t('validation.required') })}
                    placeholder={t('placeholder.branchName')}
                    defaultValue="สำนักงานใหญ่"
                    className="h-11"
                  />
                  {errors.branchName && typeof errors.branchName.message === 'string' && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.branchName.message}
                    </p>
                  )}
                </div>
              </div>
            </>
          )}

          {/* Address section */}
          <div className="pt-4 border-t">
            <h3 className="text-lg font-semibold mb-4">{t('step2.address')}</h3>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="addressLine">{t('step2.addressLine')} *</Label>
                <Input
                  id="addressLine"
                  {...register("addressLine", { required: t('validation.required') })}
                  placeholder={t('step2.addressLine')}
                  className="h-11"
                />
                {errors.addressLine && typeof errors.addressLine.message === 'string' && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.addressLine.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="villageNo">{t('step2.villageNo')}</Label>
                  <Input id="villageNo" {...register("villageNo")} placeholder="1" className="h-11" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="road">{t('step2.road')}</Label>
                  <Input id="road" {...register("road")} placeholder={t('step2.road')} className="h-11" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="province">{t('step2.province')} *</Label>
                  <Select
                    value={selectedProvince || ""}
                    onValueChange={handleProvinceChange}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder={t('step2.province')} />
                    </SelectTrigger>
                    <SelectContent>
                      {allProvinces.map((province) => (
                        <SelectItem key={province.code} value={province.nameTh}>
                          {province.nameTh}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.province && typeof errors.province.message === 'string' && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.province.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="district">{t('step2.district')} *</Label>
                  <Select
                    key={`district-${selectedProvince}-${availableDistricts.length}`}
                    value={selectedDistrict || ""}
                    onValueChange={handleDistrictChange}
                    disabled={!selectedProvince}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder={t('step2.district')} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableDistricts.map((district) => (
                        <SelectItem key={district.code} value={district.nameTh}>
                          {district.nameTh}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.district && typeof errors.district.message === 'string' && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.district.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="subDistrict">{t('step2.subDistrict')} *</Label>
                  <Select
                    key={`subDistrict-${selectedDistrict}-${availableSubDistricts.length}`}
                    value={watch("subDistrict") || ""}
                    onValueChange={handleSubDistrictChange}
                    disabled={!selectedDistrict}
                  >
                    <SelectTrigger className="h-11">
                      <SelectValue placeholder={t('step2.subDistrict')} />
                    </SelectTrigger>
                    <SelectContent>
                      {availableSubDistricts.map((subDistrict) => (
                        <SelectItem key={subDistrict.code} value={subDistrict.nameTh}>
                          {subDistrict.nameTh}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {errors.subDistrict && typeof errors.subDistrict.message === 'string' && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.subDistrict.message}
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="zipCode">{t('step2.zipCode')} *</Label>
                  <Input
                    id="zipCode"
                    {...register("zipCode", { required: t('validation.required') })}
                    placeholder="10110"
                    maxLength={5}
                    className="h-11 font-mono text-base"
                  />
                  {errors.zipCode && typeof errors.zipCode.message === 'string' && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      {errors.zipCode.message}
                    </p>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Contact section */}
          <div className="pt-4 border-t">
            <h3 className="text-lg font-semibold mb-4">{t('step2.contact')}</h3>
            
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="phone">{t('step2.phone')} *</Label>
                <Input
                  id="phone"
                  {...register("phone", { required: t('validation.required') })}
                  placeholder="0812345678"
                  maxLength={10}
                  className="h-11 font-mono text-base"
                />
                {errors.phone && typeof errors.phone.message === 'string' && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.phone.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{t('step2.email')} *</Label>
                <Input
                  id="email"
                  type="email"
                  {...register("email", { required: t('validation.required') })}
                  placeholder={t('placeholder.email')}
                  className="h-11"
                />
                {errors.email && typeof errors.email.message === 'string' && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <AlertCircle className="w-4 h-4" />
                    {errors.email.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-4 pt-6">
            {!isFromQr && (
              <Button type="button" variant="outline" onClick={onBack} className="flex-1 h-12">
                {t('step2.back')}
              </Button>
            )}
            <Button type="submit" className={`${isFromQr ? 'w-full' : 'flex-1'} h-12`}>
              {t('step2.continue')}
            </Button>
          </div>
        </form>
      </CardContent>

      {/* Dialog for multiple search results */}
      <Dialog open={showResultsDialog} onOpenChange={setShowResultsDialog}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>พบข้อมูลหลายรายการ</DialogTitle>
            <DialogDescription>
              กรุณาเลือกข้อมูลที่ต้องการใช้
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {searchResults.map((buyer, index) => (
              <Card 
                key={index}
                className="cursor-pointer hover:bg-accent transition-colors"
                onClick={() => handleSelectBuyer(buyer)}
              >
                <CardContent className="p-4">
                  {buyer.entityType === 'company' ? (
                    <div className="space-y-2">
                      <div className="font-semibold text-lg">{buyer.companyName}</div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div>เลขผู้เสียภาษี: {buyer.companyTaxId}</div>
                        <div>สาขา: {buyer.branchName} ({buyer.branchNumber})</div>
                        <div>ที่อยู่: {buyer.addressLine} ต.{buyer.subDistrict} อ.{buyer.district} จ.{buyer.province} {buyer.zipCode}</div>
                        <div>โทร: {buyer.phone}</div>
                        <div>อีเมล: {buyer.email}</div>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <div className="font-semibold text-lg">{buyer.fullName}</div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div>เลขบัตรประชาชน: {buyer.citizenId}</div>
                        <div>ที่อยู่: {buyer.addressLine} ต.{buyer.subDistrict} อ.{buyer.district} จ.{buyer.province} {buyer.zipCode}</div>
                        <div>โทร: {buyer.phone}</div>
                        <div>อีเมล: {buyer.email}</div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
};
